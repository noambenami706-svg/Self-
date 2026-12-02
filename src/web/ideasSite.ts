/**
 * אתר קטן ונקי שמציג את הרעיונות לפי תיקיות. רץ על המחשב (פורט 3000),
 * ונפתח מכל מכשיר שמחובר לאותו ווייפיי, בכתובת סודית.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { asc, desc } from "drizzle-orm";
import { db, schema } from "../db/index.js";

const PORT = 3000;
let token = process.env.IDEAS_TOKEN ?? "";

function ensureToken(): string {
  if (token) return token;
  token = randomBytes(6).toString("hex");
  const path = ".env";
  const text = existsSync(path) ? readFileSync(path, "utf8").replace(/^﻿/, "") : "";
  writeFileSync(path, `${text.replace(/\n?$/, "\n")}IDEAS_TOKEN=${token}\n`, "utf8");
  return token;
}

function localIp(): string {
  for (const list of Object.values(networkInterfaces())) {
    for (const n of list ?? []) {
      if (n.family === "IPv4" && !n.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(n.address)) return n.address;
    }
  }
  return "localhost";
}

/** הכתובת של האתר (לשליחה בווטסאפ). */
export function ideasSiteUrl(): string {
  return `http://${localIp()}:${PORT}/${ensureToken()}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FOLDER_EMOJI: [RegExp, string][] = [
  [/עופרי|חברה|אהבה/, "💛"],
  [/צופים|פעולה|צוות/, "⚜️"],
  [/אימון|כושר|ריצה/, "💪"],
  [/מתנ/, "🎁"],
  [/מטר|יעד/, "🎯"],
  [/כסף|השקע|מני/, "📈"],
  [/בית ספר|לימוד/, "📚"],
  [/טיול|נסיע/, "🧭"],
  [/רעיונ/, "💡"],
];
const folderEmoji = (f: string) => FOLDER_EMOJI.find(([re]) => re.test(f))?.[1] ?? "📁";

async function page(): Promise<string> {
  const rows = await db.select().from(schema.ideas).orderBy(asc(schema.ideas.folder), desc(schema.ideas.id));
  const folders = new Map<string, typeof rows>();
  for (const r of rows) (folders.get(r.folder) ?? folders.set(r.folder, []).get(r.folder)!).push(r);
  const date = (s: string) => new Date(`${s.replace(" ", "T")}Z`).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric" });

  const cards = [...folders]
    .map(([folder, items]) => {
      const open = items.filter((i) => !i.done);
      const done = items.filter((i) => i.done);
      const li = (i: (typeof items)[number]) =>
        `<li class="${i.done ? "done" : ""}"><span class="t">${esc(i.text)}</span><span class="d">${date(i.createdAt)}</span></li>`;
      return `<details class="card" open><summary><span class="e">${folderEmoji(folder)}</span><span class="f">${esc(folder)}</span><span class="n">${open.length}</span></summary>
        <ul>${open.map(li).join("")}${done.map(li).join("")}</ul></details>`;
    })
    .join("");

  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>הרעיונות שלי</title>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#f7f6f2;--card:#fff;--ink:#1d1f1c;--muted:#7a7f78;--line:#ebe8e0;--accent:#2f6f5e}
@media (prefers-color-scheme:dark){:root{--bg:#141614;--card:#1d201d;--ink:#ecefe9;--muted:#98a096;--line:#2b2f2b;--accent:#7fc4ad}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Heebo,system-ui,sans-serif}
main{max-width:640px;margin:0 auto;padding:28px 16px 60px}
h1{font-size:28px;font-weight:800;margin:0 0 4px}.sub{color:var(--muted);margin:0 0 22px;font-size:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;margin-bottom:12px;overflow:hidden}
summary{list-style:none;display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;font-weight:700;font-size:17px}
summary::-webkit-details-marker{display:none}.e{font-size:22px}.f{flex:1}
.n{background:var(--bg);color:var(--accent);border-radius:20px;padding:2px 10px;font-size:13px}
ul{list-style:none;margin:0;padding:0 16px 10px}li{display:flex;gap:10px;align-items:baseline;padding:10px 0;border-top:1px solid var(--line)}
.t{flex:1;line-height:1.5}.d{color:var(--muted);font-size:12px;white-space:nowrap}
li.done .t{text-decoration:line-through;color:var(--muted)}
.empty{text-align:center;color:var(--muted);padding:60px 0}
</style></head><body><main>
<h1>💡 הרעיונות שלי</h1><p class="sub">${rows.filter((r) => !r.done).length} רעיונות · ${folders.size} תיקיות · מתעדכן מהבוט</p>
${cards || '<p class="empty">עוד אין רעיונות. כתוב לבוט: "רעיון: ..."</p>'}
</main></body></html>`;
}

let started = false;

export function startIdeasSite(): void {
  if (started) return;
  started = true;
  const t = ensureToken();
  createServer(async (req, res) => {
    if (req.url?.split("?")[0] !== `/${t}`) {
      res.writeHead(404).end();
      return;
    }
    try {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(await page());
    } catch (err) {
      res.writeHead(500).end(String(err));
    }
  })
    .listen(PORT, "0.0.0.0", () => console.log(`💡 אתר הרעיונות: ${ideasSiteUrl()}`))
    .on("error", (err) => console.error("אתר הרעיונות לא עלה:", err.message));
}
