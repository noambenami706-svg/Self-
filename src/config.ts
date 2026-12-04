import "dotenv/config";
import { z } from "zod";

const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());

const schema = z.object({
  ANTHROPIC_API_KEY: optionalString,
  TIMEZONE: z.string().default("Asia/Jerusalem"),
  MORNING_BRIEFING_TIME: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "צריך להיות בפורמט HH:MM, למשל 07:15")
    .default("07:15"),
  BOT_PREFIX: z.string().min(1).default("/בוט"),
  /** שעת סיכום התיק היומי (ב'–ו', אחרי סגירת וול סטריט). */
  PORTFOLIO_SUMMARY_TIME: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .default("23:15"),
  /** שעת הסיכום השבועי במוצאי שבת. */
  WEEKLY_SUMMARY_TIME: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .default("20:00"),
  /** קבוצה פרטית (רק אני בה) שכל הודעה בה הולכת לבוט, בלי קידומת. */
  BOT_GROUP_NAME: z.string().default("יודע הכל"),
  WHATSAPP_GROUP_IDS: z
    .string()
    .default("")
    .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),
  /** שמות קבוצות (כמו שהם מופיעים בווטסאפ), מופרדים ב-| . מתעלם מאימוג'ים ומגרשיים. */
  WHATSAPP_GROUP_NAMES: z
    .string()
    .default("")
    .transform((s) => s.split("|").map((x) => x.trim()).filter(Boolean)),
  MASHOV_SCHOOL_ID: optionalString,
  MASHOV_YEAR: z.preprocess(emptyToUndefined, z.coerce.number().int().optional()),
  MASHOV_USERNAME: optionalString,
  MASHOV_PASSWORD: optionalString,
  /** קוד התחנה שלך (5 ספרות, מופיע בשלט התחנה ובמוביט). */
  BUS_STOP_CODE: z.preprocess(emptyToUndefined, z.string().default("33946")),
  /** לאן נוסעים בדרך כלל (עיר יעד לסינון), למשל רחובות. */
  BUS_TO_CITY: z.string().default("רחובות"),
  /** קווים ספציפיים (מופרדים בפסיק). ריק = כל הקווים לעיר היעד. */
  BUS_LINES: z
    .string()
    .default("")
    .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),
  /** אתר הרעיונות: owner/repo של ריפו ה-Pages, טוקן GitHub, ומפתח ההצפנה (npm run site-setup ממלא). */
  SITE_REPO: optionalString,
  SITE_TOKEN: optionalString,
  IDEAS_KEY: optionalString,
  /** נושא סודי ב-ntfy שאליו קיצור הדרך באייפון שולח נתוני בריאות (נוצר אוטומטית). */
  HEALTH_TOPIC: optionalString,
  /** הנושא הסודי של ntfy להתראות בטלפון (נוצר אוטומטית). */
  NTFY_TOPIC: optionalString,
  STRAVA_CLIENT_ID: optionalString,
  STRAVA_CLIENT_SECRET: optionalString,
  SHAHAF_USERNAME: optionalString,
  SHAHAF_PASSWORD: optionalString,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("❌ יש בעיה בקובץ .env:");
  for (const issue of parsed.error.issues) {
    console.error(`  • ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;
