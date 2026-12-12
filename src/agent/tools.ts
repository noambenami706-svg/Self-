import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { and, asc, desc, eq, gte, like, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db/index.js";
import { addAllowedGroupByName, allowedGroups } from "../whatsapp/groups.js";
import { MASHOV_ENDPOINTS } from "../connectors/school/mashov.js";
import { activityDetails, recentActivities, stravaConfigured } from "../connectors/strava/strava.js";
import { forecast } from "../connectors/weather/weather.js";
import { healthHistory } from "../connectors/health/health.js";
import { shabbatTimes } from "../connectors/shabbat/shabbat.js";
import { computePortfolios } from "../connectors/market/portfolio.js";
import { arrivalsText } from "../connectors/bus/bus.js";
import { schedulePublish, siteUrl } from "../site/publish.js";
import { config } from "../config.js";
import { createBotEvent, deleteBotEvent, googleConfigured, listEvents } from "../connectors/google/calendar.js";
import { getMashov, mashovConfigured, trimForModel } from "../connectors/school/mashovService.js";

const json = (v: unknown) => JSON.stringify(v, null, 1);

// ---------- זיכרון ----------

const getFacts = betaZodTool({
  name: "get_facts",
  description: "מחזיר את כל העובדות השמורות על נועם (מפתח → ערך).",
  inputSchema: z.object({}),
  run: async () => {
    const rows = await db.select().from(schema.facts).orderBy(asc(schema.facts.key));
    return rows.length ? json(Object.fromEntries(rows.map((r) => [r.key, r.value]))) : "אין עובדות שמורות עדיין.";
  },
});

const rememberFact = betaZodTool({
  name: "remember_fact",
  description: "שומר או מעדכן עובדה על נועם. מפתח קצר בעברית (למשל 'כיתה', 'אימון_נוכחי'), ערך חופשי.",
  inputSchema: z.object({ key: z.string().min(1), value: z.string().min(1) }),
  run: async ({ key, value }) => {
    await db
      .insert(schema.facts)
      .values({ key, value })
      .onConflictDoUpdate({ target: schema.facts.key, set: { value, updatedAt: sql`(datetime('now'))` } });
    return `נשמר: ${key}`;
  },
});

const forgetFact = betaZodTool({
  name: "forget_fact",
  description: "מוחק עובדה לפי מפתח.",
  inputSchema: z.object({ key: z.string().min(1) }),
  run: async ({ key }) => {
    const res = await db.delete(schema.facts).where(eq(schema.facts.key, key));
    return res.rowsAffected ? `נמחק: ${key}` : `לא נמצא מפתח: ${key}`;
  },
});

// ---------- קבוצות ----------

const listGroups = betaZodTool({
  name: "list_groups",
  description: "רשימת קבוצות הווטסאפ שנועם אישר לבוט לקרוא.",
  inputSchema: z.object({}),
  run: async () => json([...allowedGroups.values()]),
});

const addGroup = betaZodTool({
  name: "add_group",
  description: "מוסיף קבוצת ווטסאפ לרשימת הקבוצות שהבוט קורא ומתריע עליהן, לפי השם שלה (מספיק חלק מהשם, בלי אימוג'ים).",
  inputSchema: z.object({ name: z.string().min(2) }),
  run: async ({ name }) => {
    try {
      const found = await addAllowedGroupByName(name);
      return found ? `נוספה הקבוצה "${found}". מעכשיו הבוט קורא אותה.` : `לא מצאתי קבוצה בשם "${name}".`;
    } catch (err) {
      return `שגיאה: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

const getGroupMessages = betaZodTool({
  name: "get_group_messages",
  description:
    "הודעות אחרונות מהקבוצות המורשות, מהחדשה לישנה. אפשר לסנן לפי חלק משם הקבוצה ולפי מילה בטקסט. " +
    "הבוט שומר רק הודעות שהגיעו מאז שהוא רץ.",
  inputSchema: z.object({
    group: z.string().optional().describe("חלק משם הקבוצה, למשל 'צופים' או 'ספרות'"),
    query: z.string().optional().describe("מילה שחייבת להופיע בהודעה"),
    days: z.number().int().min(1).max(30).optional().describe("כמה ימים אחורה (ברירת מחדל 7)"),
  }),
  run: async ({ group, query, days }) => {
    const since = new Date(Date.now() - (days ?? 7) * 86_400_000).toISOString();
    const conds = [gte(schema.groupMessages.sentAt, since)];
    if (group) conds.push(like(schema.groupMessages.groupName, `%${group}%`));
    if (query) conds.push(like(schema.groupMessages.text, `%${query}%`));
    const rows = await db
      .select()
      .from(schema.groupMessages)
      .where(and(...conds))
      .orderBy(desc(schema.groupMessages.sentAt))
      .limit(40);
    if (!rows.length) return "אין הודעות שמורות שמתאימות לחיפוש.";
    return rows
      .map((r) => {
        const t = new Date(r.sentAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });
        return `[${t}] ${r.groupName ?? ""} | ${r.sender ?? ""}: ${r.text.length > 400 ? `${r.text.slice(0, 400)}…` : r.text}`;
      })
      .join("\n");
  },
});

// ---------- אימונים ----------

const exerciseSchema = z.object({
  exercise: z.string(),
  sets: z.number().int().optional(),
  reps: z.string().optional().describe("למשל '12', '8-10', '30 שניות'"),
  rest_seconds: z.number().int().optional(),
  notes: z.string().optional(),
});

const getWorkoutPlan = betaZodTool({
  name: "get_workout_plan",
  description: "מחזיר את תוכנית האימונים (כל הימים, או יום אחד).",
  inputSchema: z.object({ day: z.string().optional().describe("שם היום כמו שנשמר, למשל 'שלישי' או 'A'") }),
  run: async ({ day }) => {
    const rows = await db
      .select()
      .from(schema.workoutPlan)
      .where(day ? eq(schema.workoutPlan.day, day) : undefined)
      .orderBy(asc(schema.workoutPlan.day), asc(schema.workoutPlan.order));
    if (!rows.length) return day ? `אין אימון שמור ליום '${day}'.` : "אין תוכנית אימונים שמורה עדיין.";
    const byDay: Record<string, unknown[]> = {};
    for (const r of rows) {
      (byDay[r.day] ??= []).push({ exercise: r.exercise, sets: r.sets, reps: r.reps, rest_seconds: r.restSeconds, notes: r.notes });
    }
    return json(byDay);
  },
});

const setWorkoutDay = betaZodTool({
  name: "set_workout_day",
  description: "מחליף את כל התרגילים של יום אימון אחד (לפי הסדר). משמש גם לשמירת תוכנית חדשה וגם לשינויים.",
  inputSchema: z.object({ day: z.string().min(1), exercises: z.array(exerciseSchema).min(1) }),
  run: async ({ day, exercises }) => {
    await db.transaction(async (tx) => {
      await tx.delete(schema.workoutPlan).where(eq(schema.workoutPlan.day, day));
      await tx.insert(schema.workoutPlan).values(
        exercises.map((e, i) => ({
          day,
          order: i + 1,
          exercise: e.exercise,
          sets: e.sets ?? null,
          reps: e.reps ?? null,
          restSeconds: e.rest_seconds ?? null,
          notes: e.notes ?? null,
        })),
      );
    });
    return `נשמרו ${exercises.length} תרגילים ליום '${day}'.`;
  },
});

const deleteWorkoutDay = betaZodTool({
  name: "delete_workout_day",
  description: "מוחק יום אימון שלם.",
  inputSchema: z.object({ day: z.string().min(1) }),
  run: async ({ day }) => {
    const res = await db.delete(schema.workoutPlan).where(eq(schema.workoutPlan.day, day));
    return res.rowsAffected ? `נמחק יום '${day}'.` : `לא נמצא יום '${day}'.`;
  },
});

// ---------- תזונה ----------

const mealSchema = z.object({
  day: z.string().optional().describe("ריק = כל יום"),
  meal: z.string().describe("בוקר / ביניים / צהריים / ערב ..."),
  time: z.string().optional().describe("HH:MM"),
  description: z.string(),
});

const getNutritionPlan = betaZodTool({
  name: "get_nutrition_plan",
  description: "מחזיר את תוכנית התזונה השמורה.",
  inputSchema: z.object({}),
  run: async () => {
    const rows = await db.select().from(schema.nutritionPlan).orderBy(asc(schema.nutritionPlan.time));
    return rows.length ? json(rows.map(({ id: _id, ...r }) => r)) : "אין תוכנית תזונה שמורה עדיין.";
  },
});

const setNutritionPlan = betaZodTool({
  name: "set_nutrition_plan",
  description: "מחליף את כל תוכנית התזונה. לשינוי קטן: קרא קודם את התוכנית ושלח אותה מלאה עם השינוי.",
  inputSchema: z.object({ meals: z.array(mealSchema).min(1) }),
  run: async ({ meals }) => {
    await db.transaction(async (tx) => {
      await tx.delete(schema.nutritionPlan);
      await tx.insert(schema.nutritionPlan).values(
        meals.map((m) => ({ day: m.day ?? null, meal: m.meal, time: m.time ?? null, description: m.description })),
      );
    });
    return `נשמרו ${meals.length} ארוחות.`;
  },
});

// ---------- מערכת שעות ----------

const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"] as const;

const lessonSchema = z.object({
  lesson: z.number().int().min(0).max(12),
  start: z.string().optional().describe("HH:MM"),
  end: z.string().optional().describe("HH:MM"),
  subject: z.string(),
  code: z.string().optional().describe("המספר בסוגריים המרובעים, למשל 15488"),
  teacher: z.string().optional(),
  room: z.string().optional(),
  needs_sports_shoes: z.boolean().describe("true רק לשיעור מעשי של ספורט (לפי הכללים בהנחיות)"),
});

const getTimetable = betaZodTool({
  name: "get_timetable",
  description: "המערכת הקבועה של נועם (בלי ביטולים). יום אחד או כל השבוע.",
  inputSchema: z.object({ day: z.enum(DAYS).optional() }),
  run: async ({ day }) => {
    const rows = await db
      .select()
      .from(schema.timetable)
      .where(day ? eq(schema.timetable.dayOfWeek, DAYS.indexOf(day)) : undefined)
      .orderBy(asc(schema.timetable.dayOfWeek), asc(schema.timetable.lesson));
    if (!rows.length) return "אין מערכת שעות שמורה עדיין.";
    return rows
      .map(
        (r) =>
          `${DAYS[r.dayOfWeek]} ${r.lesson}. ${r.startTime ?? ""}-${r.endTime ?? ""} ${r.subject}` +
          `${r.code ? ` [${r.code}]` : ""}${r.teacher ? ` | ${r.teacher}` : ""}${r.room ? ` | ${r.room}` : ""}` +
          `${r.isSports ? " | 👟 נעלי ספורט" : ""}`,
      )
      .join("\n");
  },
});

const setTimetableDay = betaZodTool({
  name: "set_timetable_day",
  description: "מחליף את המערכת הקבועה של יום אחד (למשל מצילום מסך של משו\"ב).",
  inputSchema: z.object({ day: z.enum(DAYS), lessons: z.array(lessonSchema) }),
  run: async ({ day, lessons }) => {
    const dow = DAYS.indexOf(day);
    await db.transaction(async (tx) => {
      await tx.delete(schema.timetable).where(eq(schema.timetable.dayOfWeek, dow));
      if (lessons.length) {
        await tx.insert(schema.timetable).values(
          lessons.map((l) => ({
            source: "mashov" as const,
            dayOfWeek: dow,
            lesson: l.lesson,
            startTime: l.start ?? null,
            endTime: l.end ?? null,
            subject: l.subject,
            code: l.code ?? null,
            teacher: l.teacher ?? null,
            room: l.room ?? null,
            isSports: l.needs_sports_shoes,
          })),
        );
      }
    });
    return `נשמרו ${lessons.length} שיעורים ליום ${day}.`;
  },
});

// ---------- משו"ב ----------

const mashovGet = betaZodTool({
  name: "mashov_get",
  description:
    'קורא נתונים עדכניים ממשו"ב (JSON גולמי, הפריטים האחרונים). ' +
    "grades = ציונים, behave = התנהגויות (חיסורים, איחורים, הערות), homework = שיעורי בית, " +
    "timetable = מערכת, bells = שעות הצלצולים, groups = הקבוצות/מקצועות שלו, lessonsCount = ספירת שיעורים.",
  inputSchema: z.object({ what: z.enum(MASHOV_ENDPOINTS) }),
  run: async ({ what }) => {
    if (!mashovConfigured()) return 'משו"ב עוד לא מחובר (צריך להריץ במחשב: npm run set-mashov).';
    try {
      return trimForModel(await getMashov().get(what));
    } catch (err) {
      return `שגיאה בקריאה ממשו"ב: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

// ---------- יומן גוגל ----------

const NOT_CONNECTED = "יומן גוגל עוד לא מחובר (צריך להריץ במחשב: npm run google-auth).";
const errText = (err: unknown) => `שגיאה ביומן גוגל: ${err instanceof Error ? err.message : String(err)}`;

const calendarListEvents = betaZodTool({
  name: "calendar_list_events",
  description: "אירועים מיומן גוגל של נועם (כל היומנים המוצגים), מתאריך מסוים לכמה ימים.",
  inputSchema: z.object({
    from: z.string().optional().describe("YYYY-MM-DD, ברירת מחדל היום"),
    days: z.number().int().min(1).max(31).optional().describe("ברירת מחדל 1"),
  }),
  run: async ({ from, days }) => {
    if (!googleConfigured()) return NOT_CONNECTED;
    try {
      const start = from ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
      const fromIso = new Date(`${start}T00:00:00+02:00`).toISOString();
      const toIso = new Date(Date.parse(fromIso) + (days ?? 1) * 86_400_000).toISOString();
      const events = await listEvents(fromIso, toIso);
      if (!events.length) return "אין אירועים בטווח הזה.";
      return events
        .map((e) => {
          const when = e.allDay
            ? `${e.start} (כל היום)`
            : new Date(e.start).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
          return `${when} | ${e.title}${e.location ? ` | ${e.location}` : ""} | יומן: ${e.calendar}${e.fromBot ? ` | id=${e.id}` : ""}`;
        })
        .join("\n");
    } catch (err) {
      return errText(err);
    }
  },
});

const calendarCreateEvent = betaZodTool({
  name: "calendar_create_event",
  description:
    'יוצר אירוע ביומן "בוט" של נועם. לא יוצר כפילות אם כבר נוצר אירוע עם אותו dedupe_key. ' +
    "start: YYYY-MM-DD ליום שלם, או YYYY-MM-DDTHH:MM:00+02:00 (שעון ישראל; בקיץ +03:00).",
  inputSchema: z.object({
    title: z.string(),
    start: z.string(),
    end: z.string().optional(),
    location: z.string().optional(),
    description: z.string().optional(),
    dedupe_key: z.string().describe("מזהה קצר וקבוע לאירוע, למשל 'צופים-פעולה-2026-12-01'"),
  }),
  run: async ({ title, start, end, location, description, dedupe_key }) => {
    if (!googleConfigured()) return NOT_CONNECTED;
    try {
      const r = await createBotEvent({ title, start, end, location, description, dedupeKey: dedupe_key });
      if (r.created) return `נוצר אירוע ביומן (id=${r.id})`;
      return r.duplicateOf ? `לא נוסף: כבר יש ביומן באותו יום "${r.duplicateOf}"` : `האירוע כבר קיים ביומן (id=${r.id})`;
    } catch (err) {
      return errText(err);
    }
  },
});

const calendarDeleteEvent = betaZodTool({
  name: "calendar_delete_event",
  description: 'מוחק אירוע מיומן "בוט" בלבד (לפי id מ-calendar_list_events).',
  inputSchema: z.object({ id: z.string() }),
  run: async ({ id }) => {
    if (!googleConfigured()) return NOT_CONNECTED;
    try {
      await deleteBotEvent(id);
      return "נמחק.";
    } catch (err) {
      return errText(err);
    }
  },
});

// ---------- סטראבה ----------

const stravaRecent = betaZodTool({
  name: "strava_recent_activities",
  description: "הפעילויות של נועם בסטראבה (ריצות, אימונים) מהימים האחרונים: מרחק, זמן, קצב, דופק.",
  inputSchema: z.object({ days: z.number().int().min(1).max(60).optional().describe("ברירת מחדל 7") }),
  run: async ({ days }) => {
    if (!stravaConfigured()) return "סטראבה עוד לא מחוברת (צריך להריץ במחשב: npm run strava-auth).";
    try {
      return await recentActivities(days ?? 7);
    } catch (err) {
      return `שגיאה בסטראבה: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

const stravaDetails = betaZodTool({
  name: "strava_activity_details",
  description: "פרטי פעילות אחת בסטראבה כולל הקפות – מתאים לבדיקת אינטרוולים (id מ-strava_recent_activities).",
  inputSchema: z.object({ id: z.number().int() }),
  run: async ({ id }) => {
    if (!stravaConfigured()) return "סטראבה עוד לא מחוברת.";
    try {
      return await activityDetails(id);
    } catch (err) {
      return `שגיאה בסטראבה: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

// ---------- מזג אוויר ----------

const weather = betaZodTool({
  name: "get_weather",
  description: "תחזית מזג אוויר במזכרת בתיה: סיכום יומי ופירוט כל 3 שעות (טמפרטורה, גשם, רוח, שקיעה).",
  inputSchema: z.object({ days: z.number().int().min(1).max(7).optional().describe("ברירת מחדל 1 (היום)") }),
  run: async ({ days }) => {
    try {
      return await forecast(days ?? 1);
    } catch (err) {
      return `שגיאה במזג האוויר: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

// ---------- זמני שבת ----------

const shabbat = betaZodTool({
  name: "get_shabbat_times",
  description: "זמני השבת הקרובה במזכרת בתיה: הדלקת נרות, הבדלה, פרשת השבוע, וחגים באותו שבוע.",
  inputSchema: z.object({}),
  run: async () => {
    try {
      return await shabbatTimes();
    } catch (err) {
      return `שגיאה בזמני שבת: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

// ---------- תיק השקעות ----------

const holdingSchema = z.object({
  name: z.string(),
  ticker: z
    .string()
    .optional()
    .describe("סימול Yahoo אם ידוע: מניה/תעודה אמריקאית (AAPL, VOO, QQQ) או מניה בת\"א עם .TA (TEVA.TA, LUMI.TA). לקרנות ותעודות סל ישראליות לפי מספר נייר – להשאיר ריק"),
  security_number: z.string().optional(),
  quantity: z.number(),
  avg_cost: z.number().optional().describe("מחיר קנייה ממוצע ליחידה, במטבע הנייר, בשקלים (לא אגורות)"),
  currency: z.enum(["ILS", "USD"]),
  price: z.number().optional().describe("המחיר ליחידה שמופיע בצילום, בשקלים (לא אגורות) או בדולרים"),
});

const portfolioSetHoldings = betaZodTool({
  name: "portfolio_set_holdings",
  description:
    "שומר את כל ההחזקות של תיק השקעות אחד (מחליף את מה שהיה). משמש כשנועם שולח צילום מסך של התיק או מפרט מה יש לו. " +
    "לשמירה של קנייה/מכירה: קרא קודם את התיק (portfolio_value), עדכן את הכמות, ושלח את כל הרשימה.",
  inputSchema: z.object({ portfolio: z.string().describe('שם התיק, למשל "לאומי טרייד"'), holdings: z.array(holdingSchema) }),
  run: async ({ portfolio, holdings }) => {
    const now = new Date().toISOString();
    await db.transaction(async (tx) => {
      await tx.delete(schema.holdings).where(eq(schema.holdings.portfolio, portfolio));
      if (holdings.length) {
        await tx.insert(schema.holdings).values(
          holdings.map((h) => ({
            portfolio,
            name: h.name,
            ticker: h.ticker || null,
            securityNumber: h.security_number ?? null,
            quantity: h.quantity,
            avgCost: h.avg_cost ?? null,
            currency: h.currency,
            lastPrice: h.price ?? null,
            lastPriceAt: h.price != null ? now : null,
            lastPriceSource: h.price != null ? "screenshot" : null,
          })),
        );
      }
    });
    return `נשמרו ${holdings.length} החזקות בתיק "${portfolio}".`;
  },
});

const portfolioValue = betaZodTool({
  name: "portfolio_value",
  description:
    "שווי התיק עכשיו: מושך מחירים עדכניים מהבורסה לניירות עם סימול, ולשאר משתמש במחיר האחרון מצילום המסך (עם התאריך). " +
    "מחזיר לכל נייר: כמות, מחיר, שווי בשקלים, שינוי יומי, רווח/הפסד מול מחיר הקנייה, וסיכום לתיק.",
  inputSchema: z.object({ portfolio: z.string().optional().describe("ריק = כל התיקים") }),
  run: async ({ portfolio }) => {
    const { fx, portfolios } = await computePortfolios(portfolio);
    if (!portfolios.length) return "אין תיקים שמורים. אפשר לשלוח צילום מסך של התיק.";
    const n = (x: number) => Math.round(x).toLocaleString("he-IL");
    const out: string[] = [`שער דולר: ${fx.toFixed(3)}`];
    for (const p of portfolios) {
      const plPct = p.costIls ? (((p.valueIls - p.costIls) / p.costIls) * 100).toFixed(1) : "?";
      out.push(`\nתיק "${p.name}": שווי ₪${n(p.valueIls)} | היום ₪${n(p.dayIls)} | רווח/הפסד ${plPct}%`);
      for (const h of p.holdings) {
        out.push(
          `${h.name}${h.ticker ? ` (${h.ticker})` : ""}: ${h.quantity} יח' × ${h.price ?? "?"} ${h.currency} = ₪${n(h.valueIls)} | היום ${h.dayPct != null ? `${h.dayPct.toFixed(2)}%` : "?"} | מול קנייה ${h.plPct != null ? `${h.plPct.toFixed(1)}%` : "?"} | מחיר: ${h.priceSource}`,
        );
      }
    }
    if (portfolios.length > 1) {
      const v = portfolios.reduce((x, p) => x + p.valueIls, 0);
      const d = portfolios.reduce((x, p) => x + p.dayIls, 0);
      out.unshift(`סה"כ כל התיקים: שווי ₪${n(v)} | היום ₪${n(d)}`);
    }
    return out.join("\n");
  },
});

// ---------- אוטובוסים ----------

const busArrivals = betaZodTool({
  name: "bus_arrivals",
  description:
    "אוטובוסים שמגיעים לתחנה בזמן אמת (בערך שעה קדימה). ברירת מחדל: התחנה של נועם, רק קווים לרחובות. " +
    "אפשר לבקש תחנה אחרת לפי קוד תחנה, עיר יעד אחרת, או קווים מסוימים.",
  inputSchema: z.object({
    stop_code: z.string().optional(),
    to_city: z.string().optional().describe("עיר יעד לסינון; 'הכל' = בלי סינון"),
    lines: z.array(z.string()).optional(),
    from_time: z.string().optional().describe("HH:MM – רק אוטובוסים שמגיעים מהשעה הזו"),
    to_time: z.string().optional().describe("HH:MM – עד השעה הזו"),
  }),
  run: async ({ stop_code, to_city, lines, from_time, to_time }) => {
    const stop = stop_code ?? config.BUS_STOP_CODE;
    if (!stop) return "אין קוד תחנה שמור. צריך להוסיף BUS_STOP_CODE בקובץ .env (או לתת קוד תחנה).";
    try {
      return await arrivalsText(stop, {
        toCity: to_city === "הכל" ? undefined : (to_city ?? config.BUS_TO_CITY),
        lines: lines?.length ? lines : stop_code ? undefined : config.BUS_LINES,
        fromTime: from_time,
        toTime: to_time,
      });
    } catch (err) {
      return `שגיאה בזמני אוטובוסים: ${err instanceof Error ? err.message : String(err)}`;
    }
  },
});

// ---------- רעיונות ----------

async function ensureFolder(name: string, emoji?: string) {
  await db.insert(schema.ideaFolders).values({ name, emoji: name === "עופרי" ? "❤️" : (emoji ?? "📁"), sort: 100 }).onConflictDoNothing();
}

const ideaAdd = betaZodTool({
  name: "idea_add",
  description:
    "שומר רעיון/דבר לזכור בתיקייה ומעדכן את אתר הרעיונות. התיקיות הקבועות: עופרי (החברה שלו – מתנות, דייטים, הפתעות), רעיונות, בית ספר, צופים. " +
    "אם אף אחת לא מתאימה – צור תיקייה חדשה עם שם קצר ואימוג'י.",
  inputSchema: z.object({
    folder: z.string().min(1),
    text: z.string().min(1),
    emoji: z.string().optional().describe("אימוג'י לתיקייה חדשה בלבד"),
  }),
  run: async ({ folder, text, emoji }) => {
    await ensureFolder(folder.trim(), emoji);
    const [row] = await db.insert(schema.ideas).values({ folder: folder.trim(), text: text.trim() }).returning();
    schedulePublish();
    return `נשמר #${row!.id} בתיקייה "${folder}".`;
  },
});

const ideaList = betaZodTool({
  name: "idea_list",
  description: "התיקיות והרעיונות (תיקייה אחת או הכל), עם מספרים, וקישור לאתר הרעיונות.",
  inputSchema: z.object({ folder: z.string().optional() }),
  run: async ({ folder }) => {
    const folders = await db.select().from(schema.ideaFolders).orderBy(asc(schema.ideaFolders.sort), asc(schema.ideaFolders.id));
    const rows = await db.select().from(schema.ideas).orderBy(asc(schema.ideas.id));
    const out = folders
      .filter((f) => !folder || f.name === folder)
      .map((f) => {
        const items = rows.filter((r) => r.folder === f.name);
        return `${f.emoji} ${f.name}:\n${items.length ? items.map((r) => `  #${r.id} ${r.done ? "(בוצע) " : ""}${r.text}`).join("\n") : "  (ריק)"}`;
      });
    const url = siteUrl();
    return `${out.join("\n")}\n\n${url ? `קישור לאתר: ${url}` : "האתר עוד לא הוגדר (npm run site-setup במחשב)."}`;
  },
});

const ideaUpdate = betaZodTool({
  name: "idea_update",
  description: "מעדכן רעיון לפי מספר: להעביר תיקייה, לשנות טקסט, לסמן שבוצע/לא בוצע, או למחוק.",
  inputSchema: z.object({
    id: z.number().int(),
    folder: z.string().optional(),
    text: z.string().optional(),
    done: z.boolean().optional(),
    delete: z.boolean().optional(),
  }),
  run: async ({ id, folder, text, done, delete: del }) => {
    let affected: number;
    if (del) {
      affected = (await db.delete(schema.ideas).where(eq(schema.ideas.id, id))).rowsAffected;
    } else {
      if (folder) await ensureFolder(folder);
      const set: Partial<typeof schema.ideas.$inferInsert> = {};
      if (folder) set.folder = folder;
      if (text) set.text = text;
      if (done !== undefined) set.done = done;
      affected = (await db.update(schema.ideas).set(set).where(eq(schema.ideas.id, id))).rowsAffected;
    }
    if (affected) schedulePublish();
    return affected ? `עודכן #${id}.` : `לא נמצא #${id}.`;
  },
});

const folderManage = betaZodTool({
  name: "idea_folder",
  description: "ניהול תיקיות: יצירה, שינוי שם, שינוי אימוג'י, או מחיקה (מחיקה רק לתיקייה ריקה).",
  inputSchema: z.object({
    action: z.enum(["create", "rename", "emoji", "delete"]),
    name: z.string(),
    new_name: z.string().optional(),
    emoji: z.string().optional(),
  }),
  run: async ({ action, name, new_name, emoji }) => {
    if (action === "create") {
      await ensureFolder(name, emoji);
    } else if (action === "rename" && new_name) {
      await db.update(schema.ideaFolders).set({ name: new_name }).where(eq(schema.ideaFolders.name, name));
      await db.update(schema.ideas).set({ folder: new_name }).where(eq(schema.ideas.folder, name));
    } else if (action === "emoji" && emoji) {
      await db.update(schema.ideaFolders).set({ emoji }).where(eq(schema.ideaFolders.name, name));
    } else if (action === "delete") {
      const inside = await db.select({ id: schema.ideas.id }).from(schema.ideas).where(eq(schema.ideas.folder, name));
      if (inside.length) return `בתיקייה "${name}" יש ${inside.length} רעיונות. קודם להעביר או למחוק אותם.`;
      await db.delete(schema.ideaFolders).where(eq(schema.ideaFolders.name, name));
    } else {
      return "חסר פרט (שם חדש או אימוג'י).";
    }
    schedulePublish();
    return "בוצע.";
  },
});

// ---------- בריאות (גרמין דרך האייפון) ----------

const health = betaZodTool({
  name: "get_health",
  description: "שינה, צעדים, דופק במנוחה ו-HRV מהשעון (גרמין → בריאות באייפון), לפי ימים, מהחדש לישן.",
  inputSchema: z.object({ days: z.number().int().min(1).max(30).optional().describe("ברירת מחדל 7") }),
  run: async ({ days }) => healthHistory(days ?? 7),
});

// ---------- תזכורות ----------

const addReminder = betaZodTool({
  name: "add_reminder",
  description:
    "קובע תזכורת שהבוט ישלח לנועם בווטסאפ בזמן מסוים (תשלום, הגשה, ציוד, אירוע). " +
    "when: YYYY-MM-DDTHH:MM:00+02:00 (שעון ישראל; בקיץ +03:00). אם לא צוינה שעה – 08:00 באותו יום.",
  inputSchema: z.object({ when: z.string(), text: z.string().describe("הטקסט שיישלח, קצר עם אימוג'י") }),
  run: async ({ when, text }) => {
    const t = Date.parse(when);
    if (Number.isNaN(t)) return "זמן לא תקין. צריך פורמט כמו 2026-12-01T08:00:00+02:00";
    if (t < Date.now() - 60_000) return "הזמן הזה כבר עבר.";
    const [row] = await db.insert(schema.reminders).values({ remindAt: new Date(t).toISOString(), text }).returning();
    return `נקבעה תזכורת #${row!.id} ל-${new Date(t).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" })}`;
  },
});

const listReminders = betaZodTool({
  name: "list_reminders",
  description: "התזכורות שעוד לא נשלחו.",
  inputSchema: z.object({}),
  run: async () => {
    const rows = await db.select().from(schema.reminders).where(eq(schema.reminders.sent, false)).orderBy(asc(schema.reminders.remindAt));
    if (!rows.length) return "אין תזכורות פתוחות.";
    return rows
      .map((r) => `#${r.id} ${new Date(r.remindAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" })} – ${r.text}`)
      .join("\n");
  },
});

const cancelReminder = betaZodTool({
  name: "cancel_reminder",
  description: "מבטל תזכורת לפי מספר.",
  inputSchema: z.object({ id: z.number().int() }),
  run: async ({ id }) => {
    const res = await db.delete(schema.reminders).where(eq(schema.reminders.id, id));
    return res.rowsAffected ? `תזכורת #${id} בוטלה.` : `לא נמצאה תזכורת #${id}.`;
  },
});

// ---------- משקל ----------

const logWeight = betaZodTool({
  name: "log_weight",
  description: "רושם שקילה. אם לא ניתן תאריך – היום.",
  inputSchema: z.object({
    kg: z.number().min(30).max(200),
    date: z.string().optional().describe("YYYY-MM-DD"),
    note: z.string().optional(),
  }),
  run: async ({ kg, date, note }) => {
    const d = date ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
    await db.insert(schema.weightLog).values({ date: d, kg, note: note ?? null });
    return `נרשם: ${kg} ק"ג (${d})`;
  },
});

const getWeightHistory = betaZodTool({
  name: "get_weight_history",
  description: "כל השקילות, מהישנה לחדשה.",
  inputSchema: z.object({}),
  run: async () => {
    const rows = await db.select().from(schema.weightLog).orderBy(asc(schema.weightLog.date), asc(schema.weightLog.id));
    return rows.length ? rows.map((r) => `${r.date}: ${r.kg} ק"ג${r.note ? ` (${r.note})` : ""}`).join("\n") : "אין שקילות רשומות.";
  },
});

export const tools = [
  getFacts,
  rememberFact,
  forgetFact,
  listGroups,
  addGroup,
  getGroupMessages,
  getWorkoutPlan,
  setWorkoutDay,
  deleteWorkoutDay,
  getNutritionPlan,
  setNutritionPlan,
  logWeight,
  getWeightHistory,
  getTimetable,
  setTimetableDay,
  mashovGet,
  calendarListEvents,
  calendarCreateEvent,
  calendarDeleteEvent,
  weather,
  health,
  shabbat,
  busArrivals,
  ideaAdd,
  ideaList,
  ideaUpdate,
  folderManage,
  portfolioSetHoldings,
  portfolioValue,
  stravaRecent,
  stravaDetails,
  addReminder,
  listReminders,
  cancelReminder,
];
