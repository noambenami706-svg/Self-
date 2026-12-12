/**
 * התראות אמיתיות לטלפון דרך ntfy (אפליקציה חינמית).
 * הבוט שולח מהחשבון שלך בווטסאפ, ולכן ווטסאפ לא מצלצל. כאן ההתראה מגיעה כבאנר רגיל.
 * הנושא (topic) הוא שם סודי ואקראי – מי שיודע אותו יכול לקרוא את ההתראות, אז לא משתפים אותו.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "../config.js";

let topic = config.NTFY_TOPIC;

/** מחזיר את הנושא, ויוצר אחד אקראי (ושומר ב-.env) אם עוד אין. */
export function ensureNtfyTopic(): { topic: string; created: boolean } {
  if (topic) return { topic, created: false };
  topic = `noam-bot-${randomBytes(9).toString("hex")}`;
  const path = ".env";
  const text = existsSync(path) ? readFileSync(path, "utf8").replace(/^﻿/, "") : "";
  writeFileSync(path, /^NTFY_TOPIC=.*$/m.test(text) ? text.replace(/^NTFY_TOPIC=.*$/m, `NTFY_TOPIC=${topic}`) : `${text.replace(/\n?$/, "\n")}NTFY_TOPIC=${topic}\n`, "utf8");
  return { topic, created: true };
}

/** מוריד סימוני ווטסאפ (*מודגש*, _נטוי_, ~מחוק~) כדי שההתראה תיראה נקייה. */
function plain(text: string): string {
  return text.replace(/[*_~]([^*_~\n]+)[*_~]/g, "$1").replace(/```/g, "");
}

/** שולח התראה לטלפון. כותרת = השורה הראשונה, גוף = השאר. לא זורק שגיאה. */
export async function push(text: string, opts: { priority?: 1 | 2 | 3 | 4 | 5 } = {}): Promise<void> {
  if (!topic) return;
  const clean = plain(text).trim();
  const [first = "", ...rest] = clean.split("\n");
  const body = rest.join("\n").replace(/^[━─-]{3,}\n?/gm, "").trim() || first;
  try {
    const res = await fetch(`https://ntfy.sh/${topic}`, {
      method: "POST",
      headers: {
        // כותרות HTTP חייבות להיות ASCII – מקודדים לפי RFC 2047
        Title: `=?UTF-8?B?${Buffer.from(first.slice(0, 120)).toString("base64")}?=`,
        Priority: String(opts.priority ?? 3),
      },
      body,
    });
    if (!res.ok) console.error(`ntfy: ${res.status} ${(await res.text()).slice(0, 120)}`);
  } catch (err) {
    console.error("ntfy: שליחת התראה נכשלה –", err instanceof Error ? err.message : err);
  }
}
