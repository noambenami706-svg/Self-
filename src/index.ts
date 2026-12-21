import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { count } from "drizzle-orm";
import { runAgent } from "./agent/agent.js";
import { config } from "./config.js";
import { DATA_DIR, DB_PATH, db, migrateDb, schema } from "./db/index.js";
import { startWhatsApp, type WhatsApp } from "./whatsapp/client.js";
import { classify } from "./whatsapp/filter.js";
import { allowedGroups, resolveAllowedGroups } from "./whatsapp/groups.js";
import { extractAttachment } from "./whatsapp/media.js";
import { mashovConfigured } from "./connectors/school/mashovService.js";
import { googleConfigured } from "./connectors/google/calendar.js";
import { stravaConfigured } from "./connectors/strava/strava.js";
import { startMashovWatch } from "./scheduler/mashovWatch.js";
import { sendBriefingNow, sendWeeklyNow, startDailyScheduler } from "./scheduler/daily.js";
import { startGroupWatch } from "./scheduler/groupWatch.js";
import { ensureNtfyTopic, push } from "./notify/ntfy.js";
import { UPDATE_FLAG, startAutoUpdate, triggerSelfUpdate } from "./scheduler/autoUpdate.js";
import { ensureDefaultFolders, publishViewer, schedulePublish, siteConfigured } from "./site/publish.js";
import { pagesManual, setupSite } from "./site/setup.js";
import { startInboxWatch } from "./site/inbox.js";
import { healthPostUrl, startHealthWatch } from "./connectors/health/health.js";
import { startLifeOsSync } from "./connectors/lifeos/sync.js";

function status(ok: boolean, label: string, hint?: string) {
  console.log(`${ok ? "✅" : "⬜"} ${label}${!ok && hint ? `  ← ${hint}` : ""}`);
}

// מונע הרצה כפולה: שני בוטים עם אותו חשבון ווטסאפ "גונבים" את החיבור אחד מהשני
const PID_FILE = path.join(DATA_DIR, "bot.pid");
if (existsSync(PID_FILE)) {
  const other = Number(readFileSync(PID_FILE, "utf8"));
  let alive = false;
  try {
    if (other && other !== process.pid) {
      process.kill(other, 0);
      alive = true;
    }
  } catch {
    alive = false;
  }
  if (alive) {
    console.log("⚠️ הבוט כבר רץ (כנראה ברקע). אין צורך להפעיל אותו שוב. לבדיקה: npm run bot-status");
    process.exit(0);
  }
}
writeFileSync(PID_FILE, String(process.pid));
process.on("exit", () => {
  try {
    if (readFileSync(PID_FILE, "utf8") === String(process.pid)) unlinkSync(PID_FILE);
  } catch {
    /* כבר נמחק */
  }
});
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => process.exit(0));

console.log("🤖 הסוכן האישי\n");

await migrateDb();
const [facts] = await db.select({ n: count() }).from(schema.facts);
status(true, `מסד נתונים: ${DB_PATH} (${facts?.n ?? 0} עובדות שמורות)`);
status(!!config.ANTHROPIC_API_KEY, "Claude API", "הוסף ANTHROPIC_API_KEY ל-.env והרץ npm run check-claude");
const groupCount = config.WHATSAPP_GROUP_IDS.length + config.WHATSAPP_GROUP_NAMES.length;
status(groupCount > 0, `קבוצות ווטסאפ (${groupCount})`, "npm run list-groups");
status(mashovConfigured(), "משו\"ב", "npm run set-mashov");
status(!!config.SHAHAF_USERNAME, "שחף", "צריך פרטי כניסה מבית הספר");
status(googleConfigured(), "יומן גוגל", "npm run google-auth");
status(stravaConfigured(), "סטראבה", "npm run strava-auth");
console.log(`\nתדריך בוקר: ${config.MORNING_BRIEFING_TIME} · קידומת: ${config.BOT_PREFIX}\n`);

function friendlyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "❌ מפתח ה-API לא תקין. בדוק אותו בקובץ .env";
  if (err instanceof Anthropic.PermissionDeniedError) return "❌ אין קרדיט בחשבון Claude (Billing ב-console.anthropic.com)";
  if (err instanceof Anthropic.RateLimitError) return "⏳ יותר מדי בקשות, נסה שוב בעוד דקה";
  if (err instanceof Anthropic.APIConnectionError) return "📡 אין חיבור ל-Claude כרגע, נסה שוב";
  return "❌ משהו השתבש. נסה שוב, ואם זה חוזר תסתכל בחלון של הבוט במחשב.";
}

/** החיבור הפעיל לווטסאפ (מתעדכן אחרי התחברות מחדש), להודעות יזומות. */
let currentWa: WhatsApp | undefined;

const startedAt = Math.floor(Date.now() / 1000) - 60;

// אתר הרעיונות: תיקיות ברירת מחדל, ועדכון העמוד והנתונים בהפעלה (אחרי עדכון עיצוב למשל)
await ensureDefaultFolders();
startHealthWatch();
startLifeOsSync();
if (siteConfigured()) {
  startInboxWatch();
  void publishViewer()
    .then(() => schedulePublish())
    .catch((err) => console.error("אתר הרעיונות:", err instanceof Error ? err.message : err));
}

// עדכון אוטומטי – מתחיל מיד, גם אם ווטסאפ עוד לא התחבר (בדיוק כשצריך תיקון)
startAutoUpdate(async (text) => {
  await Promise.allSettled([currentWa ? currentWa.sendToMe(text) : Promise.resolve(), push(text)]);
});

await startWhatsApp({
  async onMessage(msg, wa) {
    // לא לטפל בהודעות ישנות שמגיעות בסנכרון אחרי התחברות
    if (Number(msg.messageTimestamp ?? 0) < startedAt) return;

    const incoming = classify(msg, wa);

    if (incoming.kind === "group") {
      await db
        .insert(schema.groupMessages)
        .values({
          waMessageId: msg.key.id ?? `${incoming.groupId}:${msg.messageTimestamp}`,
          groupId: incoming.groupId,
          groupName: incoming.groupName,
          sender: msg.pushName ?? null,
          text: incoming.text,
          sentAt: new Date(Number(msg.messageTimestamp) * 1000).toISOString(),
        })
        .onConflictDoNothing();
      console.log(`📥 נשמרה הודעה מקבוצה (${incoming.text.slice(0, 40)}...)`);
      return;
    }

    if (incoming.kind === "command") {
      console.log(`💬 ${incoming.text.replace(/(github_pat_|ghp_)\S+/g, "[טוקן מוסתר]")}`);
      if (!config.ANTHROPIC_API_KEY) {
        await wa.sendTo(incoming.chatJid, "✅ הבוט מחובר ושומע אותך. Claude יחובר אחרי שיתווסף מפתח API.");
        return;
      }
      try {
        // "תדריך" – שולח את תדריך הבוקר עכשיו
        if (/^(תדריך|תדריך בוקר)$/.test(incoming.text.trim())) {
          await wa.sock.sendPresenceUpdate("composing", incoming.chatJid);
          await sendBriefingNow((t) => wa.sendTo(incoming.chatJid, t));
          return;
        }
        // "עדכון" – הבוט מוריד את הגרסה החדשה ומפעיל את עצמו מחדש (רק ב-Windows עם ריצה ברקע)
        if (/^עדכון$/.test(incoming.text.trim())) {
          if (process.platform !== "win32") {
            await wa.sendTo(incoming.chatJid, "❌ עדכון מרחוק עובד רק במחשב Windows.");
            return;
          }
          await wa.sendTo(incoming.chatJid, "🔄 מתעדכן... אחזור בעוד דקה-שתיים. אם לא חזרתי, צריך להריץ במחשב: npm run update");
          triggerSelfUpdate();
          return;
        }
        // "הגדרת אתר <טוקן>" – מקים את אתר הרעיונות מהטלפון. ההודעה עם הטוקן נמחקת מיד.
        // גם מפתח שנשלח לבד (בלי "הגדרת אתר") – מטופל ונמחק, ולא נשלח ל-Claude
        const siteCmd =
          incoming.text.trim().match(/^הגדרת אתר\s+(\S+)(?:\s+(\S+))?$/) ??
          incoming.text.trim().match(/^((?:github_pat_|ghp_)[A-Za-z0-9_]{20,})$/);
        if (siteCmd) {
          await wa.sock.sendMessage(incoming.chatJid, { delete: incoming.msg.key }).catch(() => {});
          await wa.sendTo(incoming.chatJid, "⏳ מקים את אתר הרעיונות... (מחקתי את ההודעה עם הטוקן)");
          try {
            const url = await setupSite(siteCmd[1]!, siteCmd[2] ?? "ideas");
            startInboxWatch();
            const manual = pagesManual
              ? `\n⚠️ צריך עוד שלב אחד: ב-GitHub ← הריפו ideas ← Settings ← Pages ← Branch: main ← Save.\n`
              : "";
            await wa.sendTo(incoming.chatJid, `✅ *אתר הרעיונות מוכן!*\n━━━━━━━━━━${manual}\nבפעם הראשונה לוקח לגיטהאב עד 2 דקות.\nשמור את הקישור (או הוסף למסך הבית):\n${url}`);
          } catch (err) {
            await wa.sendTo(
              incoming.chatJid,
              `❌ לא הצלחתי: ${err instanceof Error ? err.message : String(err)}\nבדוק שהריפו ideas ציבורי ושלטוקן יש Contents + Pages (Read and write).`,
            );
          }
          return;
        }
        // "הגדרת בריאות" – שולח את הכתובת לקיצור הדרך באייפון
        if (/^הגדרת בריאות$/.test(incoming.text.trim())) {
          const url = healthPostUrl();
          startHealthWatch();
          await wa.sendTo(incoming.chatJid, `❤️‍🩹 *כתובת לקיצור הדרך*\n━━━━━━━━━━\nלחיצה ארוכה ← העתקה, ותדביק בשלב של "קבלת התוכן של כתובת URL":`);
          await wa.sendTo(incoming.chatJid, url);
          return;
        }
        if (/^סיכום( שבועי)?$/.test(incoming.text.trim())) {
          await wa.sock.sendPresenceUpdate("composing", incoming.chatJid);
          await sendWeeklyNow((t) => wa.sendTo(incoming.chatJid, t));
          return;
        }
        const attachment = await extractAttachment(incoming.msg);
        if (attachment && "error" in attachment) {
          await wa.sendTo(incoming.chatJid, attachment.error);
          return;
        }
        await wa.sock.sendPresenceUpdate("composing", incoming.chatJid);
        const reply = await runAgent(incoming.text, attachment);
        await wa.sendTo(incoming.chatJid, reply);
      } catch (err) {
        console.error("שגיאה בסוכן:", err);
        await wa.sendTo(incoming.chatJid, friendlyError(err));
      }
    }
  },
  async onReady(wa) {
    const { missing } = await resolveAllowedGroups(wa);
    console.log(`👥 הבוט קורא ${allowedGroups.size} קבוצות. לרשימה: notepad data\\active-groups.txt`);
    if (missing.length) console.log(`⚠️ ${missing.length} שמות קבוצות לא נמצאו (ראה ברשימה)`);
    currentWa = wa;
    // הודעות יזומות (תדריך, תזכורות, התראות): גם לווטסאפ וגם כהתראה לטלפון
    const sendToMe = async (text: string) => {
      // גם אם ווטסאפ לא זמין – ההתראה לטלפון עדיין נשלחת
      await Promise.allSettled([currentWa ? currentWa.sendToMe(text) : Promise.resolve(), push(text)]);
    };
    const ntfy = ensureNtfyTopic();
    if (ntfy.created) {
      await wa.sendToMe(
        `🔔 *התראות לטלפון*\n━━━━━━━━━━\n` +
          `1. מורידים מה-App Store את האפליקציה *ntfy*\n` +
          `2. לוחצים *+* ומקלידים את הנושא:\n\n${ntfy.topic}\n\n` +
          `3. לוחצים *Subscribe* ומאשרים התראות\n━━━━━━━━━━\n` +
          `🤫 לא לשתף את הנושא – מי שיודע אותו רואה את ההתראות`,
      );
      await push("🔔 ההתראות עובדות!\nמעכשיו תדריך הבוקר, תזכורות והתראות מהקבוצות יגיעו גם לכאן.");
    }
    if (existsSync(UPDATE_FLAG)) {
      unlinkSync(UPDATE_FLAG);
      await wa.sendToMe("✅ התעדכנתי וחזרתי לפעול.");
    }
    startMashovWatch(sendToMe);
    startDailyScheduler(sendToMe);
    startGroupWatch(sendToMe);
    if (wa.botGroupId) console.log(`🤖 קבוצת הבוט נמצאה. כתוב שם כל הודעה.`);
    else console.log(`כתוב בווטסאפ בצ'אט "הודעה לעצמי": ${config.BOT_PREFIX} שלום`);
  },
});
