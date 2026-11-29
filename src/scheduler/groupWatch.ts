/**
 * קורא לבד את ההודעות החדשות בקבוצות המורשות (כל כמה דקות, במנה אחת),
 * מוצא מה חשוב (תשלום, אירוע, מבחן, ציוד, שינוי שעה, הגשה), ומתריע לנועם.
 * אירועים עם תאריך נכנסים ליומן "בוט", ותשלומים/הגשות מקבלים תזכורת.
 */
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, asc, eq, inArray, lt } from "drizzle-orm";
import { z } from "zod";
import { config } from "../config.js";
import { db, schema } from "../db/index.js";
import { getClaude, PARSER_MODEL } from "../llm/claude.js";
import { createBotEvent, googleConfigured } from "../connectors/google/calendar.js";

type Send = (text: string) => Promise<void>;

const ItemSchema = z.object({
  kind: z.enum(["event", "payment", "gear", "order", "exam", "homework", "submission", "change", "other"]),
  group: z.string().describe("שם הקבוצה"),
  summary: z.string().describe("משפט אחד קצר בעברית עם מה שחשוב: מה, מתי, כמה"),
  date: z.string().nullable().describe("YYYY-MM-DD של האירוע/המועד, או null"),
  time: z.string().nullable().describe("HH:MM או null"),
  due_date: z.string().nullable().describe("YYYY-MM-DD של מועד אחרון לתשלום/הגשה/הזמנה, או null"),
  amount: z.number().nullable().describe("סכום בשקלים או null"),
  add_to_calendar: z.boolean().describe("true לאירוע/מבחן/פעולה עם תאריך שנועם צריך להגיע אליו"),
  dedupe_key: z.string().describe("מזהה קצר וקבוע לאותו דבר, למשל 'צופים-תשלום-חולצות-2026-12'"),
});
const ResultSchema = z.object({ items: z.array(ItemSchema) });
type Item = z.infer<typeof ItemSchema>;

const EMOJI: Record<Item["kind"], string> = {
  event: "📅", payment: "💸", gear: "🎒", order: "👕", exam: "📝", homework: "📚", submission: "📤", change: "🔄", other: "📌",
};

function todayIsrael(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: config.TIMEZONE });
}

async function extract(messages: { groupName: string | null; sender: string | null; text: string; sentAt: string }[]): Promise<Item[]> {
  const lines = messages
    .map((m) => {
      const t = new Date(m.sentAt).toLocaleString("he-IL", { timeZone: config.TIMEZONE, dateStyle: "short", timeStyle: "short" });
      return `[${t}] (${m.groupName ?? "?"}) ${m.sender ?? ""}: ${m.text.slice(0, 1500)}`;
    })
    .join("\n");
  const res = await getClaude().messages.parse({
    model: PARSER_MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(ResultSchema) },
    messages: [
      {
        role: "user",
        content:
          `היום ${todayIsrael()} (${new Date().toLocaleDateString("he-IL", { timeZone: config.TIMEZONE, weekday: "long" })}). ` +
          `אלה הודעות חדשות מקבוצות הווטסאפ של נועם (תלמיד י', מדריך בצופים, מתאמן בכושר קרבי). ` +
          `החזר רק דברים שנועם באמת צריך לדעת או לעשות: תשלום, אירוע/פעולה/אימון עם מועד, מבחן, שיעורי בית, הגשה, ציוד להביא, הזמנה (חולצות וכו'), ביטול או שינוי שעה. ` +
          `התעלם מצ'יטצ'אט, בדיחות, "מי בא?", תודות ואימוג'ים. אם אין כלום חשוב – החזר רשימה ריקה. ` +
          `תאריכים יחסיים ("מחר", "ביום חמישי") – המר לתאריך מלא.\n\n${lines}`,
      },
    ],
  });
  return res.parsed_output?.items ?? [];
}

/** מעבד את כל ההודעות שעוד לא נקראו. */
export async function processGroupMessagesOnce(send: Send): Promise<void> {
  const pending = await db
    .select()
    .from(schema.groupMessages)
    .where(eq(schema.groupMessages.parsed, false))
    .orderBy(asc(schema.groupMessages.sentAt))
    .limit(150);
  if (!pending.length) return;

  const items = await extract(pending);
  await db.update(schema.groupMessages).set({ parsed: true }).where(inArray(schema.groupMessages.id, pending.map((m) => m.id)));

  const lines: string[] = [];
  const today = todayIsrael();
  for (const it of items) {
    // דברים שכבר עברו – לא מתריעים
    const last = it.due_date ?? it.date;
    if (last && last < today) continue;
    // כבר התרענו על זה?
    const exists = await db.select({ id: schema.items.id }).from(schema.items).where(eq(schema.items.dedupeKey, it.dedupe_key));
    if (exists.length) continue;

    const startsAt = it.date ? (it.time ? `${it.date}T${it.time}:00+02:00` : it.date) : null;
    const extras: string[] = [];

    let calendarEventId: string | null = null;
    if (it.add_to_calendar && startsAt && googleConfigured()) {
      try {
        const r = await createBotEvent({ title: it.summary.slice(0, 80), start: startsAt, description: `מהקבוצה: ${it.group}`, dedupeKey: it.dedupe_key });
        calendarEventId = r.id;
        extras.push(r.created ? "נוסף ליומן" : "כבר ביומן");
      } catch (err) {
        console.error("הוספה ליומן נכשלה:", err);
      }
    }

    const [row] = await db
      .insert(schema.items)
      .values({
        kind: ["event", "payment", "gear", "order"].includes(it.kind) ? (it.kind as "event" | "payment" | "gear" | "order") : "other",
        title: it.summary,
        details: it.group,
        startsAt,
        dueDate: it.due_date,
        amount: it.amount,
        calendarEventId,
        dedupeKey: it.dedupe_key,
      })
      .onConflictDoNothing()
      .returning();
    if (!row) continue;

    // תזכורת: ערב לפני המועד האחרון (או לפני האירוע) ב-20:00
    const remindDay = it.due_date ?? (it.kind !== "event" ? it.date : null);
    if (remindDay) {
      const at = new Date(Date.parse(`${remindDay}T20:00:00+02:00`) - 86_400_000);
      if (at.getTime() > Date.now()) {
        await db.insert(schema.reminders).values({ remindAt: at.toISOString(), text: `${EMOJI[it.kind]} ${it.summary}`, itemId: row.id });
        extras.push("תזכורת ערב לפני");
      }
    }

    lines.push(`${EMOJI[it.kind]} *${it.group}:* ${it.summary}${extras.length ? ` _(${extras.join(", ")})_` : ""}`);
  }

  if (lines.length) await send(lines.join("\n"));
}

let started = false;

/** בודק הודעות חדשות כל 5 דקות (07:00–23:00). */
export function startGroupWatch(send: Send): void {
  if (started || !config.ANTHROPIC_API_KEY) return;
  started = true;
  const tick = async () => {
    const hour = Number(new Date().toLocaleString("en-US", { timeZone: config.TIMEZONE, hour: "numeric", hour12: false }));
    if (hour < 7 || hour >= 23) return; // בלילה מצטבר, ונשלח בבוקר
    try {
      await processGroupMessagesOnce(send);
    } catch (err) {
      console.error("קריאת קבוצות נכשלה:", err instanceof Error ? err.message : err);
    }
  };
  // בהפעלה הראשונה: הודעות ישנות מיממה – מסמנים כנקראו בלי להתריע
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  void db
    .update(schema.groupMessages)
    .set({ parsed: true })
    .where(and(eq(schema.groupMessages.parsed, false), lt(schema.groupMessages.sentAt, dayAgo)))
    .then(() => tick());
  setInterval(() => void tick(), 5 * 60 * 1000);
  console.log("📢 קורא את הקבוצות כל 5 דקות ומתריע על דברים חשובים");
}
