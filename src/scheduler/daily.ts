import { and, eq, lte } from "drizzle-orm";
import { config } from "../config.js";
import { db, schema } from "../db/index.js";
import { runAgent } from "../agent/agent.js";
import { eveningPortfolioMessage } from "../connectors/market/portfolio.js";

type Send = (text: string) => Promise<void>;

function israelNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: config.TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}`, weekday: get("weekday") };
}

const BRIEFING_PROMPT = `[משימה אוטומטית – תדריך בוקר] כתוב לנועם תדריך בוקר קצר להיום. לפני שאתה כותב, תבדוק עם הכלים:
1. מערכת השעות של היום (get_timetable) – רק בימים א'-ה'. ציין אם צריך נעלי ספורט, ותבדוק בקבוצה "מגמת חינוך גופני" ובקבוצות בית הספר (get_group_messages, 2 ימים אחורה) אם יש ביטולים או שינויים.
2. היומן של היום (calendar_list_events).
3. צופים: פעולה בשלישי/שישי; הגשת פעולה – ביום ראשון (לשלישי) וביום רביעי (לשישי). בדוק עדכונים ב"עדכוני שכבג" ובקבוצת הצוות.
4. אימון היום לפי תוכנית האימונים (אם התוכנית התחילה). אם סטראבה מחוברת – שורה קצרה על האימון של אתמול מול התוכנית.
5. מזג אוויר (get_weather): שורה אחת – טמפרטורה וגשם, ואם יש גשם או חום בזמן הפעולה/האימון/הריצה של היום, המלצה (מעיל, מים).
6. ביום שישי בלבד: זמני שבת (get_shabbat_times) – הדלקת נרות והבדלה, ואם הפעולה נגמרת קרוב להדלקה, להגיד.
7א. שינה (get_health, יום אחד): כמה ישן הלילה ודופק במנוחה. אם ישן פחות מ-6 שעות ויש אימון היום – משפט קצר להקל.
7. אוטובוס לרחובות (bus_arrivals עם from_time "07:45" ו-to_time "08:10") – בימי לימודים: כל האוטובוסים שמגיעים לתחנה בין 07:45 ל-08:10, קו + שעה.
8. תזכורות ותשלומים פתוחים (list_reminders).
כתוב בדיוק במבנה הזה (נושא בלי כלום – משמיטים את השורה; בלי הקדמות ובלי סיכום):
🌅 *בוקר טוב נועם!*
_<יום בשבוע> · <תאריך>_
━━━━━━━━━━
📚 *בית ספר:* <שעות> · <ביטולים/שינויים, או "בלי שינויים">
🚌 *אוטובוס לרחובות (07:45–08:10):* <כל האוטובוסים בחלון: קו + שעה>
👟 *נעלי ספורט:* <כן/לא + למה>
📅 *היום:* <אירועים מהיומן בשעות>
⚜️ *צופים:* <פעולה/ישיבה אם יש>
💪 *אימון:* <מה ומתי>
😴 *שינה:* <שעות שינה · דופק במנוחה, אם יש נתונים>
🌦️ *מזג אוויר:* <טמפ' + גשם + המלצה קצרה>
🕯️ *שבת:* <רק בשישי: הדלקת נרות · הבדלה · פרשה>
━━━━━━━━━━
⏰ <דברים לעשות היום: הגשה, תשלום, להביא משהו>`;

const WEEKLY_PROMPT = `[משימה אוטומטית – סיכום שבועי, מוצאי שבת] כתוב לנועם סיכום שבועי. לפני שאתה כותב, תבדוק עם הכלים:
מה היה השבוע שעבר: ריצות ואימונים בסטראבה מול תוכנית האימונים (strava_recent_activities, 7 ימים), שקילות (get_weight_history), ציונים חדשים (mashov_get grades).
מה מחכה בשבוע הבא (ראשון–שישי): היומן (calendar_list_events, 7 ימים מחר), מערכת שעות וימים עם נעלי ספורט (get_timetable), מבחנים/תשלומים/אירועים מהקבוצות (get_group_messages, 7 ימים אחורה), צופים (פעולות שלישי ושישי, הגשות ראשון ורביעי), אימונים לפי התוכנית, תזכורות פתוחות (list_reminders).
כתוב בדיוק במבנה הזה (שורה בלי מידע – משמיטים; בלי הקדמות):
📊 *סיכום שבועי*
_<טווח תאריכים של השבוע הבא>_
━━━━━━━━━━
🔙 *השבוע שעבר*
🏃 *ריצות:* <כמה ק"מ / כמה אימונים, מול התוכנית>
⚖️ *משקל:* <שינוי, אם יש שקילות>
📈 *תיק השקעות:* <שווי ושינוי, אם יש תיק שמור (portfolio_value)>
📝 *ציונים:* <ציונים חדשים, אם יש>
━━━━━━━━━━
🔜 *השבוע הבא*
<שורה לכל יום שיש בו משהו מיוחד: אימוג'י + *יום:* + מה (מבחן, אירוע, צופים, אימון, נעלי ספורט)>
━━━━━━━━━━
⏰ <דברים לעשות/להכין השבוע: תשלומים, הגשות, ציוד>`;

let lastBriefingDate = "";
let lastWeeklyDate = "";
let lastPortfolioDate = "";
let started = false;

/** תדריך בוקר + שליחת תזכורות שהגיע זמנן. בודק כל 30 שניות. */
export function startDailyScheduler(send: Send): void {
  if (started) return;
  started = true;

  const tick = async () => {
    // תזכורות
    const due = await db
      .select()
      .from(schema.reminders)
      .where(and(eq(schema.reminders.sent, false), lte(schema.reminders.remindAt, new Date().toISOString())));
    for (const r of due) {
      try {
        await send(`⏰ ${r.text}`);
        await db.update(schema.reminders).set({ sent: true }).where(eq(schema.reminders.id, r.id));
      } catch (err) {
        console.error("תזכורת נכשלה:", err);
      }
    }

    // סיכום שבועי – מוצאי שבת
    const now = israelNow();
    if (now.weekday === "Sat" && now.time >= config.WEEKLY_SUMMARY_TIME && lastWeeklyDate !== now.date) {
      lastWeeklyDate = now.date;
      if (config.ANTHROPIC_API_KEY) {
        try {
          console.log("📊 שולח סיכום שבועי...");
          await send(await runAgent(WEEKLY_PROMPT, undefined, { savedAs: "[סיכום שבועי אוטומטי]", strong: true }));
        } catch (err) {
          console.error("סיכום שבועי נכשל:", err);
        }
      }
    }

    // סיכום תיק יומי – ב'–ו' (ימי מסחר בוול סטריט), בלי Claude
    if (["Mon", "Tue", "Wed", "Thu", "Fri"].includes(now.weekday) && now.time >= config.PORTFOLIO_SUMMARY_TIME && lastPortfolioDate !== now.date) {
      lastPortfolioDate = now.date;
      try {
        const msg = await eveningPortfolioMessage();
        if (msg) await send(msg);
      } catch (err) {
        console.error("סיכום תיק נכשל:", err);
      }
    }

    // תדריך בוקר
    if (now.time >= config.MORNING_BRIEFING_TIME && now.time < "12:00" && lastBriefingDate !== now.date) {
      lastBriefingDate = now.date;
      if (!config.ANTHROPIC_API_KEY) return;
      try {
        console.log("🌅 שולח תדריך בוקר...");
        await send(await runAgent(BRIEFING_PROMPT, undefined, { savedAs: "[תדריך בוקר אוטומטי]", strong: true }));
      } catch (err) {
        console.error("תדריך בוקר נכשל:", err);
      }
    }
  };

  // אם הבוט עלה אחרי שעת התדריך/הסיכום – לא שולחים היום (רק בפעם הבאה)
  const now = israelNow();
  if (now.time >= config.MORNING_BRIEFING_TIME) lastBriefingDate = now.date;
  if (now.weekday === "Sat" && now.time >= config.WEEKLY_SUMMARY_TIME) lastWeeklyDate = now.date;
  if (now.time >= config.PORTFOLIO_SUMMARY_TIME) lastPortfolioDate = now.date;

  setInterval(() => void tick().catch((e) => console.error(e)), 30_000);
  void tick().catch((e) => console.error(e));
  console.log(`🌅 תדריך בוקר כל יום ב-${config.MORNING_BRIEFING_TIME} · 📊 סיכום שבועי במוצ"ש ב-${config.WEEKLY_SUMMARY_TIME} · ⏰ תזכורות פעילות`);
}

/** שולח תדריך עכשיו (לבדיקה, או כשנועם מבקש). */
export async function sendBriefingNow(send: Send): Promise<void> {
  await send(await runAgent(BRIEFING_PROMPT, undefined, { savedAs: "[תדריך בוקר לפי בקשה]", strong: true }));
}

/** שולח סיכום שבועי עכשיו (כשנועם מבקש). */
export async function sendWeeklyNow(send: Send): Promise<void> {
  await send(await runAgent(WEEKLY_PROMPT, undefined, { savedAs: "[סיכום שבועי לפי בקשה]", strong: true }));
}
