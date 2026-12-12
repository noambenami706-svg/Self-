/**
 * נתוני בריאות מהאייפון: קיצור דרך (Shortcuts) קורא כל בוקר מ"בריאות" (גרמין מסנכרן לשם)
 * ושולח שורה קצרה לנושא סודי ב-ntfy. הבוט מושך משם ושומר. בלי סיסמאות.
 * פורמט ההודעה (גמיש): "שינה=7.3; צעדים=8450; דופק=52; hrv=61" (או באנגלית: sleep/steps/hr/hrv).
 */
import { randomBytes } from "node:crypto";
import { desc, sql } from "drizzle-orm";
import { config } from "../../config.js";
import { db, schema } from "../../db/index.js";
import { setEnvValues } from "../../util/envFile.js";

export function healthTopic(): string {
  if (!config.HEALTH_TOPIC) {
    const t = `health-${randomBytes(12).toString("hex")}`;
    setEnvValues({ HEALTH_TOPIC: t });
    Object.assign(config, { HEALTH_TOPIC: t });
  }
  return config.HEALTH_TOPIC!;
}

export const healthPostUrl = () => `https://ntfy.sh/${healthTopic()}`;

/** decimalComma: בשינה "6,5" = שש וחצי; בצעדים "8,450" = שמונת אלפים. */
const num = (s: string | undefined, decimalComma = false) => {
  if (!s) return undefined;
  const n = Number((decimalComma ? s.replace(",", ".") : s.replace(/,/g, "")).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** מפרק את ההודעה מהקיצור. שינה מתקבלת בשעות, דקות או שניות – ומנורמלת לשעות. */
export function parseHealth(text: string) {
  const pick = (...names: string[]) => {
    for (const n of names) {
      const m = text.match(new RegExp(`${n}\\s*[=:]\\s*([\\d.,]+)`, "i"));
      if (m) return m[1];
    }
    return undefined;
  };
  let sleep = num(pick("שינה", "sleep"), true);
  if (sleep !== undefined) {
    if (sleep > 1440) sleep = sleep / 3600; // שניות
    else if (sleep > 24) sleep = sleep / 60; // דקות
    sleep = Math.round(sleep * 10) / 10;
  }
  const steps = num(pick("צעדים", "steps"));
  const hr = num(pick("דופק", "hr", "rhr", "heart"));
  const hrv = num(pick("hrv"));
  return {
    sleepHours: sleep ?? null,
    steps: steps !== undefined ? Math.round(steps) : null,
    restingHr: hr !== undefined ? Math.round(hr) : null,
    hrv: hrv !== undefined ? Math.round(hrv) : null,
  };
}

/** מושך הודעות מהיממה האחרונה ושומר (ההודעה האחרונה בכל יום גוברת). */
export async function pullHealthOnce(): Promise<number> {
  if (!config.HEALTH_TOPIC) return 0;
  const res = await fetch(`https://ntfy.sh/${config.HEALTH_TOPIC}/json?poll=1&since=26h`);
  if (!res.ok) throw new Error(`ntfy ${res.status}`);
  let saved = 0;
  for (const line of (await res.text()).split("\n").filter(Boolean)) {
    let msg: { event?: string; time?: number; message?: string };
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.event !== "message" || !msg.message || !msg.time) continue;
    const v = parseHealth(msg.message);
    if (v.sleepHours == null && v.steps == null && v.restingHr == null && v.hrv == null) continue;
    const date = new Date(msg.time * 1000).toLocaleDateString("en-CA", { timeZone: config.TIMEZONE });
    await db
      .insert(schema.healthLog)
      .values({ date, ...v, raw: msg.message.slice(0, 300) })
      .onConflictDoUpdate({ target: schema.healthLog.date, set: { ...v, raw: msg.message.slice(0, 300), createdAt: sql`(datetime('now'))` } });
    saved++;
  }
  return saved;
}

export async function healthHistory(days: number): Promise<string> {
  await pullHealthOnce().catch(() => 0);
  const rows = await db.select().from(schema.healthLog).orderBy(desc(schema.healthLog.date)).limit(days);
  if (!rows.length) return "אין עדיין נתוני בריאות. צריך להגדיר את קיצור הדרך באייפון.";
  return rows
    .map(
      (r) =>
        `${r.date}: שינה ${r.sleepHours ?? "?"} שע' | צעדים ${r.steps?.toLocaleString("he-IL") ?? "?"} | דופק במנוחה ${r.restingHr ?? "?"} | HRV ${r.hrv ?? "?"}`,
    )
    .join("\n");
}

let started = false;
export function startHealthWatch(): void {
  if (started || !config.HEALTH_TOPIC) return;
  started = true;
  const tick = () => pullHealthOnce().catch((err) => console.error("בריאות:", err instanceof Error ? err.message : err));
  setInterval(tick, 5 * 60_000);
  void tick();
}
