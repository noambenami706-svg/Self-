/**
 * עדכון אוטומטי: כמה פעמים ביום, ובנוסף כשהחיבור לווטסאפ נכשל שוב ושוב,
 * הבוט בודק ב-GitHub אם יש גרסה חדשה. אם יש – מתקין ומפעיל את עצמו מחדש (Windows, ריצה ברקע).
 */
import { execFile, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { config } from "../config.js";
import { DATA_DIR } from "../db/index.js";
import { getReconnectAttempts } from "../whatsapp/client.js";

const run = promisify(execFile);
export const UPDATE_FLAG = path.join(DATA_DIR, "updating.flag");

/** שעות הבדיקה הקבועות (שעון ישראל). */
const CHECK_TIMES = ["10:00", "12:00", "15:00"];

let updating = false;

/** מפעיל את העדכון בתהליך נפרד (העדכון עוצר את הבוט עצמו). */
export function triggerSelfUpdate(): boolean {
  if (process.platform !== "win32" || updating) return false;
  updating = true;
  writeFileSync(UPDATE_FLAG, new Date().toISOString());
  spawn("cmd", ["/c", "npm run update >> data\\update.log 2>&1"], { cwd: process.cwd(), detached: true, stdio: "ignore", windowsHide: true }).unref();
  return true;
}

/** האם יש ב-GitHub גרסה חדשה יותר מזו שרצה? */
async function hasUpdate(): Promise<boolean> {
  await run("git", ["fetch", "--quiet"], { cwd: process.cwd(), timeout: 60_000 });
  const [{ stdout: local }, { stdout: remote }] = await Promise.all([
    run("git", ["rev-parse", "HEAD"], { cwd: process.cwd() }),
    run("git", ["rev-parse", "@{u}"], { cwd: process.cwd() }),
  ]);
  return local.trim() !== remote.trim();
}

async function checkAndUpdate(reason: string, notify: (t: string) => Promise<void>) {
  try {
    if (!(await hasUpdate())) return;
    console.log(`🔄 נמצא עדכון (${reason}) – מתעדכן`);
    await notify(`🔄 מצאתי גרסה חדשה של הבוט ומתעדכן לבד (${reason}). אחזור בעוד דקה-שתיים.`).catch(() => {});
    triggerSelfUpdate();
  } catch (err) {
    console.error("בדיקת עדכון נכשלה:", err instanceof Error ? err.message : err);
  }
}

let started = false;

export function startAutoUpdate(notify: (t: string) => Promise<void>): void {
  if (started || process.platform !== "win32") return;
  started = true;
  const done = new Set<string>();
  let lastFailureCheck = 0;

  setInterval(() => {
    const now = new Date();
    const date = now.toLocaleDateString("en-CA", { timeZone: config.TIMEZONE });
    const time = now.toLocaleTimeString("en-GB", { timeZone: config.TIMEZONE, hour: "2-digit", minute: "2-digit" });

    // בדיקה קבועה
    for (const t of CHECK_TIMES) {
      const key = `${date} ${t}`;
      if (time >= t && !done.has(key)) {
        done.add(key);
        void checkAndUpdate("בדיקה קבועה", notify);
      }
    }

    // ווטסאפ נופל שוב ושוב → אולי כבר יש תיקון (לכל היותר פעם בשעה)
    if (getReconnectAttempts() >= 4 && Date.now() - lastFailureCheck > 60 * 60_000) {
      lastFailureCheck = Date.now();
      void checkAndUpdate("החיבור לווטסאפ נכשל שוב ושוב", notify);
    }
  }, 60_000);

  // שעות שכבר עברו היום – לא בודקים עכשיו
  const today = new Date().toLocaleDateString("en-CA", { timeZone: config.TIMEZONE });
  const nowTime = new Date().toLocaleTimeString("en-GB", { timeZone: config.TIMEZONE, hour: "2-digit", minute: "2-digit" });
  for (const t of CHECK_TIMES) if (nowTime >= t) done.add(`${today} ${t}`);
  console.log(`🔄 עדכון אוטומטי: בודק ב-${CHECK_TIMES.join(", ")}, וגם כשהחיבור לווטסאפ נופל`);
}
