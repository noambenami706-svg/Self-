/**
 * שינויים מאתר הרעיונות: הדפדפן מצפין כל שינוי (הוספה, עריכה, מחיקה, סימון) ושולח אותו
 * לנושא סודי ב-ntfy שנגזר ממפתח האתר. הבוט בודק כל 20 שניות, מפענח, מחיל ומעדכן את האתר.
 * אין שום סיסמה או מפתח של GitHub בדפדפן.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { config } from "../config.js";
import { DATA_DIR, db, schema } from "../db/index.js";
import { decrypt, inboxTopic, schedulePublish } from "./publish.js";

const STATE_FILE = path.join(DATA_DIR, "ideas-inbox.json");

const Op = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), folder: z.string().min(1).max(80), text: z.string().min(1).max(1000) }),
  z.object({
    op: z.literal("edit"),
    id: z.number().int(),
    text: z.string().min(1).max(1000).optional(),
    folder: z.string().min(1).max(80).optional(),
  }),
  z.object({ op: z.literal("done"), id: z.number().int(), done: z.boolean() }),
  z.object({ op: z.literal("delete"), id: z.number().int() }),
  z.object({ op: z.literal("addFolder"), name: z.string().min(1).max(80), emoji: z.string().max(16).optional() }),
]);
type Op = z.infer<typeof Op>;

async function ensureFolder(name: string, emoji?: string) {
  await db
    .insert(schema.ideaFolders)
    .values({ name, emoji: name === "עופרי" ? "❤️" : emoji || "📁", sort: 100 })
    .onConflictDoNothing();
}

async function apply(op: Op) {
  switch (op.op) {
    case "add":
      await ensureFolder(op.folder);
      await db.insert(schema.ideas).values({ folder: op.folder, text: op.text.trim() });
      break;
    case "edit": {
      const set: Partial<typeof schema.ideas.$inferInsert> = {};
      if (op.text) set.text = op.text.trim();
      if (op.folder) {
        await ensureFolder(op.folder);
        set.folder = op.folder;
      }
      if (Object.keys(set).length) await db.update(schema.ideas).set(set).where(eq(schema.ideas.id, op.id));
      break;
    }
    case "done":
      await db.update(schema.ideas).set({ done: op.done }).where(eq(schema.ideas.id, op.id));
      break;
    case "delete":
      await db.delete(schema.ideas).where(eq(schema.ideas.id, op.id));
      break;
    case "addFolder":
      await ensureFolder(op.name.trim(), op.emoji);
      break;
  }
}

interface State {
  seen: string[]; // מזהי הודעות ntfy שכבר טופלו
}

function loadState(): State {
  try {
    return existsSync(STATE_FILE) ? (JSON.parse(readFileSync(STATE_FILE, "utf8")) as State) : { seen: [] };
  } catch {
    return { seen: [] };
  }
}

/** מושך שינויים חדשים מ-ntfy (עד 12 שעות אחורה) ומחיל אותם. מחזיר כמה הוחלו. */
export async function processInboxOnce(): Promise<number> {
  if (!config.IDEAS_KEY) return 0;
  const topic = inboxTopic(config.IDEAS_KEY);
  const res = await fetch(`https://ntfy.sh/${topic}/json?poll=1&since=12h`);
  if (!res.ok) throw new Error(`ntfy ${res.status}`);
  const lines = (await res.text()).split("\n").filter(Boolean);

  const state = loadState();
  const seen = new Set(state.seen);
  let applied = 0;
  for (const line of lines) {
    let msg: { id?: string; event?: string; message?: string };
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.event !== "message" || !msg.id || seen.has(msg.id)) continue;
    seen.add(msg.id);
    try {
      const op = Op.parse(decrypt(JSON.parse(msg.message ?? "") as { iv: string; ct: string }, config.IDEAS_KEY));
      await apply(op);
      applied++;
    } catch (err) {
      // הודעה שלא הוצפנה במפתח שלנו או לא תקינה – מתעלמים
      console.error("שינוי מהאתר נדחה:", err instanceof Error ? err.message : err);
    }
  }
  // שומרים רק את ה-500 האחרונים (ntfy שומר הודעות 12 שעות)
  writeFileSync(STATE_FILE, JSON.stringify({ seen: [...seen].slice(-500) }));
  if (applied) schedulePublish();
  return applied;
}

let started = false;

export function startInboxWatch(): void {
  if (started || !config.IDEAS_KEY) return;
  started = true;
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const n = await processInboxOnce();
      if (n) console.log(`💡 הוחלו ${n} שינויים מאתר הרעיונות`);
    } catch (err) {
      console.error("בדיקת שינויים מהאתר נכשלה:", err instanceof Error ? err.message : err);
    } finally {
      busy = false;
    }
  };
  setInterval(() => void tick(), 20_000);
  void tick();
}
