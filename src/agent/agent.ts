import type Anthropic from "@anthropic-ai/sdk";
import { desc } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { CHAT_MODEL, FALLBACK_BETA, PARSER_MODEL, getClaude } from "../llm/claude.js";
import { SYSTEM_PROMPT } from "./systemPrompt.js";
import { tools } from "./tools.js";

type Attachment = Anthropic.Beta.BetaImageBlockParam | Anthropic.Beta.BetaRequestDocumentBlock;

const HISTORY_TURNS = 6;

function nowInIsrael(): string {
  return new Date().toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    weekday: "long",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** ההודעות האחרונות בשיחה (רק הטקסט – בלי קריאות לכלים). */
async function loadHistory(): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const rows = await db
    .select()
    .from(schema.conversation)
    .orderBy(desc(schema.conversation.id))
    .limit(HISTORY_TURNS * 2);
  rows.reverse();
  // השיחה חייבת להתחיל בהודעה של המשתמש
  while (rows[0] && rows[0].role !== "user") rows.shift();
  return rows.map((r) => ({ role: r.role, content: r.content }));
}

async function saveTurn(user: string, assistant: string) {
  await db.insert(schema.conversation).values([
    { role: "user", content: user },
    { role: "assistant", content: assistant },
  ]);
}

/** מקבל הודעה מנועם (ואולי קובץ מצורף), מפעיל את Claude עם הכלים, ומחזיר תשובה. */
export async function runAgent(
  text: string,
  attachment?: Attachment,
  opts: { savedAs?: string; effort?: "low" | "medium"; strong?: boolean } = {},
): Promise<string> {
  // "!" בתחילת ההודעה = להשתמש במודל החזק לשאלה הזו
  const forceStrong = text.trimStart().startsWith("!");
  if (forceStrong) text = text.trimStart().slice(1).trim();
  // קבצים/תמונות, תדריך, או "!" → Sonnet (חזק). כל השאר → Haiku (זול פי ~20).
  const strong = !!attachment || !!opts.strong || forceStrong;
  const history = await loadHistory();
  const userText = `[עכשיו: ${nowInIsrael()}]\n${text || "(בלי טקסט)"}`;
  const content: Anthropic.Beta.BetaContentBlockParam[] = attachment
    ? [attachment, { type: "text", text: userText }]
    : [{ type: "text", text: userText }];

  const finalMessage = await getClaude().beta.messages.toolRunner({
    ...(strong
      ? { model: CHAT_MODEL, betas: [FALLBACK_BETA], fallbacks: "default" as const }
      : { model: PARSER_MODEL }),
    max_tokens: 4096,
    output_config: { effort: opts.effort ?? "low" },
    cache_control: { type: "ephemeral" },
    system: SYSTEM_PROMPT,
    tools,
    messages: [...history, { role: "user", content }],
    max_iterations: 10,
  });

  let reply: string;
  if (finalMessage.stop_reason === "refusal") {
    reply = "לא יכול לעזור עם זה.";
  } else {
    reply =
      finalMessage.content
        .flatMap((b) => (b.type === "text" ? [b.text] : []))
        .join("")
        .trim() || "לא הצלחתי לנסח תשובה, נסה לשאול שוב.";
  }

  const saved = opts.savedAs ? `[עכשיו: ${nowInIsrael()}]\n${opts.savedAs}` : attachment ? `${userText}\n[צורף קובץ]` : userText;
  await saveTurn(saved, reply);
  return reply;
}
