/**
 * גשר ל-Life OS: הבוט כותב ליומן-משנה נפרד ("Life OS data") בחשבון הגוגל של נועם את מה
 * שהעמוד צריך: דברים חשובים מהקבוצות, נתוני בריאות והחזקות. העמוד קורא משם דרך חיבור היומן של Claude.
 * היומן פרטי, והנתונים נשמרים כאירועים בתאריך ישן (1.1.2020) כדי שלא יפריעו ביומן הרגיל.
 * הודעות גולמיות לא נשלחות – רק המשפט שהבוט כבר חילץ.
 */
import { createHash } from "node:crypto";
import type { calendar_v3 } from "@googleapis/calendar";
import { and, desc, eq, gte } from "drizzle-orm";
import { config } from "../../config.js";
import { db, schema } from "../../db/index.js";
import { getApi, googleConfigured } from "../google/calendar.js";
import { computePortfolios } from "../market/portfolio.js";
import { usdIls } from "../market/prices.js";

export const LIFEOS_CALENDAR = "Life OS data";
const DATE = "2020-01-01";
const CHUNK = 7000; // תיאור אירוע מוגבל ל-8192 תווים

const isoDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: config.TIMEZONE });
const utc = (s: string) => (/T/.test(s) ? s : `${s.replace(" ", "T")}Z`);

/** מה שהעמוד מקבל. */
export async function buildSnapshot(now = new Date()) {
  const today = isoDay(now);
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000).toISOString().slice(0, 19).replace("T", " ");
  const items = await db
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.status, "open"), gte(schema.items.createdAt, monthAgo)))
    .orderBy(desc(schema.items.id))
    .limit(60);
  const holdings = await db.select().from(schema.holdings);
  const health = await db.select().from(schema.healthLog).orderBy(desc(schema.healthLog.date)).limit(90);
  const fx = holdings.some((h) => h.currency === "USD") ? await usdIls().catch(() => undefined) : undefined;
  return {
    v: 1,
    msgs: items
      .filter((i) => {
        const last = i.dueDate ?? i.startsAt?.slice(0, 10);
        return !last || last >= today;
      })
      .map((i) => ({ id: i.id, who: i.details ?? "", text: i.title, due: i.dueDate, at: i.startsAt, amount: i.amount, created: utc(i.createdAt) })),
    health: health.map((h) => ({ d: h.date, sleep: h.sleepHours, hrv: h.hrv, rhr: h.restingHr })),
    fx: fx ? Math.round(fx * 1000) / 1000 : null,
    hold: holdings.map((h) => ({ id: h.id, p: h.portfolio, name: h.name, qty: h.quantity, avg: h.avgCost, price: h.lastPrice, cur: h.currency, priced: h.lastPriceAt?.slice(0, 10) ?? null })),
  };
}

/** מחלק ל-base64 בחתיכות. הכותרת: "lifeos <גרסה> <מספר>/<סך הכול>". */
export function toChunks(data: unknown): { rev: string; parts: { summary: string; description: string }[] } {
  const json = JSON.stringify(data);
  const rev = createHash("sha256").update(json).digest("hex").slice(0, 12);
  const b64 = Buffer.from(json, "utf8").toString("base64");
  const n = Math.ceil(b64.length / CHUNK);
  return { rev, parts: Array.from({ length: n }, (_, i) => ({ summary: `lifeos ${rev} ${i + 1}/${n}`, description: b64.slice(i * CHUNK, (i + 1) * CHUNK) })) };
}

let calendarId: string | undefined;
async function ensureCalendar(cal: calendar_v3.Calendar): Promise<string> {
  if (calendarId) return calendarId;
  const list = await cal.calendarList.list({ maxResults: 250, showHidden: true });
  let id = list.data.items?.find((c) => c.summary === LIFEOS_CALENDAR && c.accessRole === "owner")?.id ?? undefined;
  if (!id) {
    const made = await cal.calendars.insert({ requestBody: { summary: LIFEOS_CALENDAR, description: "נתונים מהבוט לעמוד Life OS. לא למחוק.", timeZone: config.TIMEZONE } });
    id = made.data.id!;
  }
  return (calendarId = id);
}

/** כותב רק אם משהו השתנה. מחזיר true אם נכתב. */
export async function writeSnapshot(cal: calendar_v3.Calendar, data: unknown): Promise<boolean> {
  const id = await ensureCalendar(cal);
  const { rev, parts } = toChunks(data);
  const old = (await cal.events.list({ calendarId: id, timeMin: "2019-12-31T00:00:00Z", timeMax: "2020-01-03T00:00:00Z", singleEvents: true, maxResults: 250 })).data.items ?? [];
  const ours = old.filter((e) => e.summary?.startsWith("lifeos "));
  if (ours.length === parts.length && ours.every((e) => e.summary!.split(" ")[1] === rev)) return false;
  for (const [i, p] of parts.entries()) {
    const requestBody = { ...p, start: { date: DATE }, end: { date: "2020-01-02" }, transparency: "transparent", visibility: "private", reminders: { useDefault: false } };
    if (ours[i]?.id) await cal.events.update({ calendarId: id, eventId: ours[i]!.id!, requestBody });
    else await cal.events.insert({ calendarId: id, requestBody });
  }
  for (const e of ours.slice(parts.length)) await cal.events.delete({ calendarId: id, eventId: e.id! });
  return true;
}

let started = false;
/** בודק כל 5 דקות אם יש משהו חדש. מחירי התיק מתרעננים פעם בשעה. */
export function startLifeOsSync(): void {
  if (started || !googleConfigured()) return;
  started = true;
  let busy = false;
  let priced = 0;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      if (Date.now() - priced > 60 * 60_000) {
        priced = Date.now();
        await computePortfolios().catch(() => undefined);
      }
      if (await writeSnapshot(getApi(), await buildSnapshot())) console.log("🏔️ Life OS עודכן");
    } catch (err) {
      calendarId = undefined; // אולי היומן נמחק – נחפש שוב בפעם הבאה
      console.error("עדכון Life OS נכשל:", err instanceof Error ? err.message : err);
    } finally {
      busy = false;
    }
  };
  setInterval(() => void tick(), 5 * 60_000);
  void tick();
}
