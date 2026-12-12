/**
 * אתר הרעיונות: הבוט מצפין את כל הרעיונות ומעלה אותם לריפו ציבורי קטן עם GitHub Pages.
 * רק מי שיש לו את הקישור המלא (עם המפתח אחרי ה-#) יכול לקרוא. המפתח לא נשלח לשרת אף פעם.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { asc, eq } from "drizzle-orm";
import { config } from "../config.js";
import { db, schema } from "../db/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function siteConfigured(): boolean {
  return !!(config.SITE_REPO && config.SITE_TOKEN && config.IDEAS_KEY);
}

export function siteUrl(): string | undefined {
  if (!config.SITE_REPO || !config.IDEAS_KEY) return undefined;
  const [owner, repo] = config.SITE_REPO.split("/");
  return `https://${owner}.github.io/${repo}/#k=${config.IDEAS_KEY}`;
}

/** הצפנה AES-256-GCM, בפורמט ש-WebCrypto בדפדפן יודע לפתוח (התג בסוף). */
export function encrypt(json: unknown, keyB64url: string): { iv: string; ct: string } {
  const key = Buffer.from(keyB64url, "base64url");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(json), "utf8"), c.final(), c.getAuthTag()]);
  return { iv: iv.toString("base64"), ct: ct.toString("base64") };
}

/** פענוח של מה שהדפדפן הצפין (WebCrypto AES-GCM, התג ב-16 הבתים האחרונים). */
export function decrypt(enc: { iv: string; ct: string }, keyB64url: string): unknown {
  const key = Buffer.from(keyB64url, "base64url");
  const buf = Buffer.from(enc.ct, "base64");
  const d = createDecipheriv("aes-256-gcm", key, Buffer.from(enc.iv, "base64"));
  d.setAuthTag(buf.subarray(buf.length - 16));
  const plain = Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]);
  return JSON.parse(plain.toString("utf8"));
}

/** הנושא ב-ntfy שאליו האתר שולח שינויים – נגזר מהמפתח, כך שרק מי שיש לו את הקישור יודע אותו. */
export function inboxTopic(keyB64url: string): string {
  return `ideas-${createHash("sha256").update(`inbox:${keyB64url}`).digest("hex").slice(0, 32)}`;
}

export function newKey(): string {
  return randomBytes(32).toString("base64url");
}

async function gh(token: string, method: string, url: string, body?: unknown) {
  const res = await fetch(`https://api.github.com${url}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "self-agent",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
}

/** מעלה (או מעדכן) קובץ אחד בריפו של האתר. */
export async function putFile(token: string, repo: string, filePath: string, content: string, message: string) {
  const existing = await gh(token, "GET", `/repos/${repo}/contents/${filePath}`);
  const sha = existing.status === 200 ? (existing.data.sha as string) : undefined;
  const r = await gh(token, "PUT", `/repos/${repo}/contents/${filePath}`, {
    message,
    content: Buffer.from(content, "utf8").toString("base64"),
    sha,
  });
  if (r.status >= 300) throw new Error(`GitHub ${r.status}: ${String(r.data.message ?? "")}`);
}

export async function enablePages(token: string, repo: string) {
  const r = await gh(token, "POST", `/repos/${repo}/pages`, { source: { branch: "main", path: "/" } });
  if (r.status >= 300 && r.status !== 409) throw new Error(`GitHub Pages ${r.status}: ${String(r.data.message ?? "")}`);
}

export async function currentLogin(token: string): Promise<string> {
  const r = await gh(token, "GET", "/user");
  if (r.status !== 200) throw new Error(`הטוקן לא עובד (GitHub ${r.status})`);
  return r.data.login as string;
}

export function viewerHtml(): string {
  return readFileSync(path.join(root, "site", "index.html"), "utf8");
}

/** כל התיקיות והרעיונות, לפי הסדר. */
export async function snapshot() {
  const folders = await db.select().from(schema.ideaFolders).orderBy(asc(schema.ideaFolders.sort), asc(schema.ideaFolders.id));
  const items = await db.select().from(schema.ideas).orderBy(asc(schema.ideas.id));
  return {
    updatedAt: new Date().toISOString(),
    folders: folders.map((f) => ({
      name: f.name,
      emoji: f.name === "עופרי" ? "❤️" : f.emoji,
      items: items
        .filter((i) => i.folder === f.name)
        .reverse()
        .map((i) => ({ id: i.id, text: i.text, done: i.done, createdAt: i.createdAt })),
    })),
  };
}

let timer: NodeJS.Timeout | undefined;
let publishing = Promise.resolve();

/** מעדכן את האתר (מחכה 3 שניות כדי לאחד כמה שינויים לעדכון אחד). */
export function schedulePublish(): void {
  if (!siteConfigured()) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    publishing = publishing
      .then(async () => {
        const data = encrypt(await snapshot(), config.IDEAS_KEY!);
        await putFile(config.SITE_TOKEN!, config.SITE_REPO!, "data.json", JSON.stringify(data), "update ideas");
      })
      .catch((err) => console.error("עדכון אתר הרעיונות נכשל:", err instanceof Error ? err.message : err));
  }, 3000);
}

/** מעלה את העמוד עצמו (index.html) – בהתקנה, ואחרי עדכון עיצוב. */
export async function publishViewer(): Promise<void> {
  if (!siteConfigured()) return;
  await putFile(config.SITE_TOKEN!, config.SITE_REPO!, "index.html", viewerHtml(), "update viewer");
}

const DEFAULT_FOLDERS = [
  { name: "עופרי", emoji: "❤️", sort: 1 },
  { name: "רעיונות", emoji: "💡", sort: 2 },
  { name: "בית ספר", emoji: "📚", sort: 3 },
  { name: "צופים", emoji: "⚜️", sort: 4 },
];

/** בהפעלה הראשונה – יוצר את ארבע התיקיות. */
export async function ensureDefaultFolders(): Promise<void> {
  const existing = await db.select().from(schema.ideaFolders);
  if (!existing.length) await db.insert(schema.ideaFolders).values(DEFAULT_FOLDERS).onConflictDoNothing();
  // עופרי – תמיד לב אדום
  await db.update(schema.ideaFolders).set({ emoji: "❤️" }).where(eq(schema.ideaFolders.name, "עופרי"));
}
