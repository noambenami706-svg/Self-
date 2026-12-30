import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  text("created_at").notNull().default(sql`(datetime('now'))`);

/** עובדות כלליות עליי ("אני בכיתה י'", "כושר קרבי בימי ב'"). */
export const facts = sqliteTable("facts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

/** המערכת הקבועה. dayOfWeek: 0=ראשון ... 6=שבת. */
export const timetable = sqliteTable("timetable", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source", { enum: ["mashov", "shahaf"] }).notNull(),
  dayOfWeek: integer("day_of_week").notNull(),
  lesson: integer("lesson").notNull(),
  startTime: text("start_time"), // HH:MM
  endTime: text("end_time"),
  subject: text("subject").notNull(),
  /** קוד הקבוצה במשו"ב, למשל 15488 – לזיהוי השיעורים שלי מתוך המערכת של כל הכיתה בשחף. */
  code: text("code"),
  teacher: text("teacher"),
  room: text("room"),
  /** האם צריך נעלי ספורט בשיעור הזה. */
  isSports: integer("is_sports", { mode: "boolean" }).notNull().default(false),
});

/** ביטולים, החלפות ומבחנים לתאריך מסוים. */
export const timetableChanges = sqliteTable(
  "timetable_changes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    source: text("source", { enum: ["mashov", "shahaf"] }).notNull(),
    date: text("date").notNull(), // YYYY-MM-DD
    lesson: integer("lesson").notNull(),
    kind: text("kind", { enum: ["canceled", "substitute", "room_change", "exam", "other"] }).notNull(),
    subject: text("subject"),
    details: text("details"),
    fetchedAt: createdAt(),
  },
  (t) => [uniqueIndex("timetable_changes_uniq").on(t.source, t.date, t.lesson, t.kind)],
);

/** ציונים ממשו"ב. externalId מונע כפילויות ומאפשר לזהות ציון חדש. */
export const grades = sqliteTable("grades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  externalId: text("external_id").notNull().unique(),
  subject: text("subject").notNull(),
  grade: real("grade"),
  gradeText: text("grade_text"),
  kind: text("kind"), // מבחן / בוחן / עבודה
  title: text("title"),
  date: text("date"),
  notified: integer("notified", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** התנהגויות ממשו"ב: חיסור, איחור, הערה, שבח. */
export const behavior = sqliteTable("behavior", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  externalId: text("external_id").notNull().unique(),
  date: text("date").notNull(),
  lesson: integer("lesson"),
  subject: text("subject"),
  teacher: text("teacher"),
  kind: text("kind").notNull(),
  justified: integer("justified", { mode: "boolean" }),
  notified: integer("notified", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** תוכנית אימונים. day: "A"/"B" או יום בשבוע, לפי התוכנית שתישלח. */
export const workoutPlan = sqliteTable("workout_plan", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  day: text("day").notNull(),
  order: integer("order").notNull(),
  exercise: text("exercise").notNull(),
  sets: integer("sets"),
  reps: text("reps"), // "12" או "8-10" או "30 שניות"
  restSeconds: integer("rest_seconds"),
  notes: text("notes"),
});

/** תוכנית תזונה. */
export const nutritionPlan = sqliteTable("nutrition_plan", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  day: text("day"), // null = כל יום
  meal: text("meal").notNull(), // בוקר / ביניים / צהריים ...
  time: text("time"), // HH:MM
  description: text("description").notNull(),
});

/** הודעות גולמיות מהקבוצות המורשות בלבד. נמחקות אחרי 30 יום. */
export const groupMessages = sqliteTable("group_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  waMessageId: text("wa_message_id").notNull().unique(),
  groupId: text("group_id").notNull(),
  groupName: text("group_name"),
  sender: text("sender"),
  text: text("text").notNull(),
  sentAt: text("sent_at").notNull(),
  parsed: integer("parsed", { mode: "boolean" }).notNull().default(false),
});

/** מה שחולץ מהקבוצות: אירוע, תשלום, ציוד, הזמנה. */
export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["event", "payment", "gear", "order", "other"] }).notNull(),
  title: text("title").notNull(),
  details: text("details"),
  startsAt: text("starts_at"),
  endsAt: text("ends_at"),
  dueDate: text("due_date"),
  amount: real("amount"),
  link: text("link"),
  status: text("status", { enum: ["open", "done", "dismissed"] }).notNull().default("open"),
  sourceMessageId: integer("source_message_id").references(() => groupMessages.id),
  calendarEventId: text("calendar_event_id"),
  dedupeKey: text("dedupe_key").unique(),
  createdAt: createdAt(),
});

/** תזכורות מתוזמנות. */
export const reminders = sqliteTable("reminders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  remindAt: text("remind_at").notNull(),
  text: text("text").notNull(),
  itemId: integer("item_id").references(() => items.id),
  sent: integer("sent", { mode: "boolean" }).notNull().default(false),
});

/** היסטוריית השיחה איתי (לקונטקסט של הסוכן). */
export const conversation = sqliteTable("conversation", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(), // JSON של בלוקי התוכן
  createdAt: createdAt(),
});

/** מעקב משקל. */
export const weightLog = sqliteTable("weight_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(), // YYYY-MM-DD
  kg: real("kg").notNull(),
  note: text("note"),
  createdAt: createdAt(),
});

/** החזקות בתיקי ההשקעות (בלי שום סיסמה – רק מה שנועם מסר או צילם). */
export const holdings = sqliteTable("holdings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  portfolio: text("portfolio").notNull(), // למשל "לאומי טרייד"
  name: text("name").notNull(),
  /** סימול ב-Yahoo למשיכת מחיר אוטומטית (AAPL, VOO, TEVA.TA). ריק = אין מחיר אוטומטי. */
  ticker: text("ticker"),
  securityNumber: text("security_number"),
  quantity: real("quantity").notNull(),
  /** מחיר קנייה ממוצע ליחידה, במטבע של הנייר. */
  avgCost: real("avg_cost"),
  currency: text("currency").notNull().default("ILS"), // ILS / USD
  /** המחיר האחרון הידוע (מהבורסה או מצילום המסך) ליחידה. */
  lastPrice: real("last_price"),
  lastPriceAt: text("last_price_at"),
  lastPriceSource: text("last_price_source"), // market / screenshot
});

/** תיקיות לרעיונות (עופרי, רעיונות, בית ספר, צופים...). */
export const ideaFolders = sqliteTable("idea_folders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  emoji: text("emoji").notNull().default("📁"),
  sort: integer("sort").notNull().default(0),
});

/** רעיונות ודברים לזכור, כל אחד בתיקייה. */
export const ideas = sqliteTable("ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  folder: text("folder").notNull(),
  text: text("text").notNull(),
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** נתוני בריאות יומיים מהאייפון (גרמין → בריאות → קיצור דרך → הבוט). */
export const healthLog = sqliteTable("health_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(), // YYYY-MM-DD (היום שבו נשלח)
  sleepHours: real("sleep_hours"),
  steps: integer("steps"),
  restingHr: integer("resting_hr"),
  hrv: real("hrv"),
  raw: text("raw"),
  createdAt: createdAt(),
});
