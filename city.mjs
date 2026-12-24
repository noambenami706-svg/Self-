#!/usr/bin/env node
// שקל סיטי: שרת מקומי + כלי שורת פקודה. בלי תלויות, Node 18 ומעלה.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.CITY_ROOT || HERE;
const NO_GIT = !!process.env.CITY_NO_GIT;
const at = (...p) => path.join(ROOT, ...p);
const now = () => new Date().toISOString();
const uid = p => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const STALE_MS = 50 * 60e3; // משמרת שנתקעה משחררת את התור לפני המשמרת הבאה
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());

export const AGENTS = ['ceo', 'scout', 'builder', 'marketer', 'cfo'];
const TASK_STATUS = ['todo', 'doing', 'review', 'blocked', 'done', 'killed'];
const VIDEO_STATUS = ['idea', 'script', 'ready', 'uploaded', 'killed'];
const KINDS = ['talk', 'thought', 'handoff', 'update'];

class Stop extends Error {}
const stop = m => { throw new Stop(m); };

// ---------- קבצים ----------
const readJson = f => {
  try { return JSON.parse(fs.readFileSync(at('state', f), 'utf8')); }
  catch (e) { stop(`לא הצלחתי לקרוא את state/${f}: ${e.message}`); }
};
const writeJson = (f, v) => {
  const p = at('state', f), tmp = p + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2) + '\n');
  fs.renameSync(tmp, p);
};
const readLines = f => {
  if (!fs.existsSync(at('state', f))) return [];
  const seen = new Set();
  return fs.readFileSync(at('state', f), 'utf8').split('\n').filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { stop(`state/${f} שורה ${i + 1} אינה JSON תקין`); }
  }).filter(r => !seen.has(r.id) && seen.add(r.id)).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
};
const appendLines = (f, rows) => rows.length &&
  fs.appendFileSync(at('state', f), rows.map(r => JSON.stringify(r) + '\n').join(''));

const TEXT = /\.(md|txt|csv|html|json|js|css|py)$/i;
function listOutputs(dir = at('outputs'), out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { listOutputs(p, out); continue; }
    if (!e.isFile()) continue;
    const size = fs.statSync(p).size;
    const text = TEXT.test(e.name) && size < 200_000 ? fs.readFileSync(p, 'utf8') : null;
    const title = text && (/^#\s+(.+)$/m.exec(/\.md$/.test(e.name) ? text : '')?.[1] || /<title>([^<]+)/.exec(text)?.[1]);
    out.push({ path: path.relative(ROOT, p).split(path.sep).join('/'), title: title || e.name, size, text });
  }
  return out;
}

export const readState = () => ({
  city: readJson('city.json'), turn: readJson('turn.json'), agents: readJson('agents.json'),
  tasks: readJson('tasks.json'), inbox: readJson('inbox.json'), videos: readJson('videos.json'),
  feed: readLines('feed.jsonl').slice(-400), owners: readLines('owners.jsonl'), outputs: listOutputs(),
});

// ---------- פעולות של השותפים (הודעה, תשובה, כסף אמיתי) ----------
export function cleanAction(a, state) {
  const type = a?.type, text = String(a?.text ?? '').trim();
  if (!['answer', 'message', 'money'].includes(type)) stop('סוג פעולה לא מוכר');
  if (!text) stop('חסר טקסט');
  if (text.length > 4000) stop('הטקסט ארוך מדי (עד 4000 תווים)');
  const by = String(a.by ?? '').trim();
  if (!by || by.length > 30) stop('חסר שם');
  const okId = /^[\w-]{4,60}$/.test(a.id || '');
  const okAt = !Number.isNaN(Date.parse(a.at || ''));
  const r = { id: okId ? a.id : uid('o'), at: okAt ? new Date(a.at).toISOString() : now(), by, type };
  if (type === 'answer') {
    if (!state.inbox.some(q => q.id === a.ref)) stop('השאלה לא נמצאה');
    r.ref = a.ref;
  }
  if (type === 'message') {
    if (a.to !== 'all' && !AGENTS.includes(a.to)) stop('אין סוכן כזה');
    r.to = a.to;
  }
  if (type === 'money') {
    const n = Math.round(Number(a.amount) * 100) / 100;
    if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 1e8) stop('סכום לא תקין');
    r.amount = n;
  }
  r.text = text;
  return r;
}
function addActions(list) {
  const state = readState(), have = new Set(state.owners.map(o => o.id));
  const rows = list.map(a => cleanAction(a, state)).filter(r => !have.has(r.id) && have.add(r.id));
  appendLines('owners.jsonl', rows);
  return rows;
}
const waiting = s => { // פעולות שאף סוכן עוד לא הגיב אליהן
  const done = new Set(s.feed.map(f => f.re).filter(Boolean));
  return s.owners.filter(o => !done.has(o.id));
};

// ---------- עדכון של הסוכנים ----------
export function apply(patch) {
  const s = readState(), errs = [], day = s.city.day;
  if (!s.turn.by) stop('אין תור פתוח. הריצו קודם: node city.mjs start');
  const known = ['feed', 'agents', 'tasks', 'inbox', 'videos', 'city'];
  for (const k of Object.keys(patch)) if (!known.includes(k)) errs.push(`מפתח לא מוכר: ${k}`);
  const who = (id, w) => { if (AGENTS.includes(id)) return true; errs.push(`${w}: אין סוכן "${id}"`); return false; };
  const need = (v, w) => { if (typeof v !== 'string' || !v.trim()) errs.push(`${w}: חסר טקסט`); };
  const base = Date.now();
  const feed = (patch.feed || []).map((m, i) => {
    who(m.from, `feed[${i}].from`); need(m.text, `feed[${i}].text`);
    const to = m.to || 'all', kind = m.kind || 'talk';
    if (!['all', 'owners', ...AGENTS].includes(to)) errs.push(`feed[${i}].to: יעד לא מוכר "${to}"`);
    if (!KINDS.includes(kind)) errs.push(`feed[${i}].kind: אחד מ-${KINDS.join('/')}`);
    if (m.re && !s.owners.some(o => o.id === m.re)) errs.push(`feed[${i}].re: אין פעולת שותף ${m.re}`);
    return { id: uid('f'), at: new Date(base + i).toISOString(), day, from: m.from, to, kind, ...(m.re && { re: m.re }), text: m.text };
  });
  for (const [id, a] of Object.entries(patch.agents || {})) {
    if (!who(id, 'agents')) continue;
    for (const k of Object.keys(a)) if (!['status', 'doing', 'thought'].includes(k)) errs.push(`agents.${id}: שדה לא מוכר ${k}`);
    Object.assign(s.agents[id] || {}, a, { updated: now() });
  }
  let n = Math.max(0, ...s.tasks.map(t => +t.id.slice(2) || 0));
  for (const [i, t] of (patch.tasks || []).entries()) {
    const old = t.id && s.tasks.find(x => x.id === t.id);
    if (t.id && !old) { errs.push(`tasks[${i}]: אין משימה ${t.id}`); continue; }
    const m = old || { id: `T-${++n}`, status: 'todo', created: day };
    Object.assign(m, t, { id: m.id, updated: day });
    who(m.owner, `tasks[${i}].owner`); need(m.title, `tasks[${i}].title`);
    if (!TASK_STATUS.includes(m.status)) errs.push(`tasks[${i}].status: אחד מ-${TASK_STATUS.join('/')}`);
    for (const o of m.outputs || []) if (!fs.existsSync(at(o))) errs.push(`tasks[${i}].outputs: הקובץ ${o} לא קיים`);
    if (!old) s.tasks.push(m);
  }
  let q = Math.max(0, ...s.inbox.map(t => +t.id.slice(2) || 0));
  for (const [i, t] of (patch.inbox || []).entries()) {
    if (t.id) { // סגירת שאלה קיימת
      const old = s.inbox.find(x => x.id === t.id);
      if (!old) { errs.push(`inbox[${i}]: אין שאלה ${t.id}`); continue; }
      if (t.status && !['open', 'closed'].includes(t.status)) errs.push(`inbox[${i}].status: open/closed`);
      Object.assign(old, t); continue;
    }
    who(t.from, `inbox[${i}].from`); need(t.question, `inbox[${i}].question`);
    s.inbox.push({ id: `Q-${++q}`, at: now(), day, from: t.from, question: t.question, why: t.why || '', options: t.options || [], recommend: t.recommend || '', status: 'open' });
  }
  let v = Math.max(0, ...s.videos.map(t => +t.id.slice(2) || 0));
  for (const [i, t] of (patch.videos || []).entries()) {
    const old = t.id && s.videos.find(x => x.id === t.id);
    if (t.id && !old) { errs.push(`videos[${i}]: אין סרטון ${t.id}`); continue; }
    const m = old || { id: `V-${++v}`, status: 'idea', created: day };
    Object.assign(m, t, { id: m.id, updated: now() });
    need(m.title, `videos[${i}].title`);
    if (!VIDEO_STATUS.includes(m.status)) errs.push(`videos[${i}].status: אחד מ-${VIDEO_STATUS.join('/')}`);
    if (m.file && !(/^outputs\/[\w./-]+\.mp4$/.test(m.file) && !m.file.includes('..') && fs.existsSync(at(m.file)))) errs.push(`videos[${i}].file: צריך mp4 קיים בתוך outputs/`);
    if (m.status === 'ready' && !m.file) errs.push(`videos[${i}]: סרטון מוכן חייב file`);
    if (m.youtube && !/^[\w-]{11}$/.test(m.youtube)) errs.push(`videos[${i}].youtube: מזהה סרטון לא תקין`);
    if (m.status === 'uploaded' && !m.youtube) errs.push(`videos[${i}]: סרטון שהועלה חייב youtube`);
    if (m.asset && !/^\/_blob\/[\w-]+$/.test(m.asset)) errs.push(`videos[${i}].asset: צריך להתחיל ב-/_blob/`);
    if (!old) s.videos.push(m);
  }
  for (const k of Object.keys(patch.city || {})) if (!['focus', 'goal', 'channel'].includes(k)) errs.push(`city.${k}: מותר לעדכן רק focus/goal/channel`);
  if (errs.length) stop('לא נשמר כלום. לתיקון:\n- ' + errs.join('\n- '));
  if (patch.city) writeJson('city.json', { ...s.city, ...patch.city });
  if (patch.agents) writeJson('agents.json', s.agents);
  if (patch.tasks) writeJson('tasks.json', s.tasks);
  if (patch.inbox) writeJson('inbox.json', s.inbox);
  if (patch.videos) writeJson('videos.json', s.videos);
  appendLines('feed.jsonl', feed);
  return `נשמר: ${feed.length} הודעות, ${(patch.tasks || []).length} משימות, ${(patch.inbox || []).length} שאלות, ${(patch.videos || []).length} סרטונים`;
}

// ---------- Git ----------
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim();
const tryGit = (...a) => { try { return { ok: true, out: git(...a) }; } catch (e) { return { ok: false, out: (e.stderr || e.message).trim() }; } };
const hasRemote = () => !NO_GIT && tryGit('remote', 'get-url', 'origin').ok;
function commit(msg, ...paths) {
  if (NO_GIT) return false;
  const p = paths.filter(x => fs.existsSync(at(x)));
  if (!p.length) return false;
  git('add', '--', ...p);
  const changed = git('diff', '--cached', '--name-only', '-z', '--', ...p).split('\0').filter(Boolean);
  if (!changed.length) return false;
  git('commit', '-q', '-m', msg, '--', ...changed);
  return true;
}
function pull() {
  if (!hasRemote()) return;
  const b = git('branch', '--show-current');
  if (!b) stop('Git לא נמצא על ענף (detached HEAD). עברו לענף העבודה ונסו שוב');
  const remote = tryGit('ls-remote', '--exit-code', '--heads', 'origin', b);
  if (!remote.ok) { if (remote.out && !/^Command failed/.test(remote.out)) stop('אין גישה ל-GitHub:\n' + remote.out); return; }
  const r = tryGit('pull', '-q', '--rebase', '--autostash', 'origin', b);
  if (!r.ok) { tryGit('rebase', '--abort'); stop('המשיכה מ-GitHub נכשלה, כנראה התנגשות. בקשו מקלוד לפתור אותה:\n' + r.out); }
}
const push = () => hasRemote() ? tryGit('push', '-q', '-u', 'origin', 'HEAD') : { ok: true };
function sync() {
  commit('עיר: תשובות והודעות של השותפים', 'state/owners.jsonl');
  pull();
  const r = push();
  if (!r.ok) stop('השליחה ל-GitHub נכשלה:\n' + r.out);
  return hasRemote() ? 'מסונכרן עם GitHub' : 'נשמר מקומית (אין חיבור ל-GitHub)';
}

function me(by) {
  const id = by || (fs.existsSync(at('.city-me')) && fs.readFileSync(at('.city-me'), 'utf8').trim());
  const { owners } = readJson('city.json');
  if (!owners.some(o => o.id === id)) stop(`מי מפעיל את העיר? הריצו פעם אחת: node city.mjs me ${owners.map(o => o.id).join(' | ')}`);
  return id;
}
function start(by, talk) {
  by = me(by);
  sync();
  const turn = readJson('turn.json'), city = readJson('city.json');
  if (turn.by && Date.now() - Date.parse(turn.at) < STALE_MS) {
    if (turn.by !== by) stop(`התור תפוס: ${city.owners.find(o => o.id === turn.by)?.name} מריץ סבב מאז ${turn.at}. נסו אחר כך.`);
    return `ממשיכים את התור הפתוח שלך, יום ${city.day}`;
  }
  const date = today(), day = city.day + (talk || city.date === date ? 0 : 1);
  writeJson('turn.json', { by, at: now(), kind: talk ? 'talk' : 'shift' });
  writeJson('city.json', { ...city, day, ...(!talk && { date }) });
  if (commit(`עיר: ${by} פתח ${talk ? 'שיחה' : 'משמרת, יום ' + day}`, 'state/turn.json', 'state/city.json')) {
    const r = push();
    if (!r.ok) { // השותף הקדים אותנו: מחזירים את המצב לקדמותו
      git('reset', '-q', '--soft', 'HEAD~1');
      writeJson('turn.json', turn); writeJson('city.json', city);
      git('reset', '-q', '--', 'state/turn.json', 'state/city.json');
      stop('לא הצלחתי לתפוס את התור (ייתכן שהשותף הקדים). נסו שוב:\n' + r.out);
    }
  }
  return `התור שלך. יום ${day}, המשמרת נפתחה.`;
}
function finish() {
  const turn = readJson('turn.json'), city = readJson('city.json');
  if (!turn.by) stop('אין תור פתוח');
  readState();
  writeJson('city.json', { ...city, lastRun: { by: turn.by, at: now() } });
  writeJson('turn.json', { by: null, at: null, kind: null });
  commit(`עיר: סיום משמרת, יום ${city.day}`, 'state', 'outputs');
  pull();
  const r = push(), left = waiting(readState()).length;
  return (r.ok ? `המשמרת נשמרה${hasRemote() ? ' ונשלח ל-GitHub' : ''}.` : `נשמר מקומית, אבל השליחה נכשלה (הריצו npm run sync):\n${r.out}`)
    + (left ? `\nשימו לב: ${left} פעולות של שותפים עדיין בלי תגובה (feed.re).` : '');
}

function status() {
  const s = readState(), w = waiting(s);
  const name = id => s.city.owners.find(o => o.id === id)?.name || id;
  const answered = new Set(s.owners.filter(o => o.type === 'answer').map(o => o.ref));
  const money = s.owners.filter(o => o.type === 'money').reduce((t, o) => t + o.amount, 0);
  const L = [`# ${s.city.name}, יום ${s.city.day}`, `מטרה: ${s.city.goal}`, `מיקוד: ${s.city.focus}`, `מאזן אמיתי: ${money} ₪`,
    `תור: ${s.turn.by ? name(s.turn.by) + ' מ-' + s.turn.at : 'פנוי'}`, '', '## מהשותפים, עוד בלי תגובה (לענות עם re)'];
  for (const o of w) L.push(`- ${o.id} | ${name(o.by)} | ${o.type === 'answer' ? 'תשובה ל-' + o.ref : o.type === 'money' ? `כסף ${o.amount} ₪` : 'הודעה ל-' + o.to}: ${o.text}`);
  if (!w.length) L.push('- אין');
  L.push('', '## שאלות פתוחות');
  for (const q of s.inbox.filter(q => q.status === 'open')) L.push(`- ${q.id} (${q.from})${answered.has(q.id) ? ' [נענתה]' : ' [ממתינה]'}: ${q.question}`);
  L.push('', '## סרטונים');
  for (const v of s.videos.filter(v => v.status !== 'killed')) L.push(`- ${v.id} [${v.status}] ${v.title}${v.file ? ' | ' + v.file : ''}${v.file && !v.asset ? ' | עוד לא הועלה לארטיפקט' : ''}`);
  L.push('', '## משימות חיות');
  for (const t of s.tasks.filter(t => !['done', 'killed'].includes(t.status))) L.push(`- ${t.id} [${t.status}] ${t.owner}: ${t.title}${t.next ? ' | הבא: ' + t.next : ''}`);
  L.push('', '## הודעות אחרונות');
  for (const f of s.feed.slice(-15)) L.push(`- יום ${f.day} ${f.from}→${f.to}: ${f.text}`);
  L.push('', '## תוצרים', ...s.outputs.map(o => `- ${o.path}: ${o.title}`));
  return L.join('\n');
}

function snapshot() { // גרסה לפרסום כארטיפקט: dist/index.html + dist/state.json
  fs.mkdirSync(at('dist'), { recursive: true });
  fs.copyFileSync(path.join(HERE, 'city/index.html'), at('dist/index.html'));
  fs.writeFileSync(at('dist/state.json'), JSON.stringify(readState(), null, 1));
  return `מוכן לפרסום: ${at('dist/index.html')} ו-${at('dist/state.json')}`;
}
function exportDb() { // מצב העיר כמסמך אחד לארטיפקט (city/state)
  const { outputs, ...s } = readState();
  s.feed = s.feed.slice(-50); s.owners = s.owners.slice(-100);
  s.tasks = s.tasks.filter(t => !['done', 'killed'].includes(t.status)); s.videos = s.videos.filter(v => v.status !== 'killed');
  s.inbox = s.inbox.filter(q => q.status === 'open'); s.pushed = now();
  fs.mkdirSync(at('dist'), { recursive: true });
  fs.writeFileSync(at('dist/db-state.json'), JSON.stringify(s));
  return at('dist/db-state.json');
}
function importActions(file) { // פעולות שנשמרו בארטיפקט: מערך, {docs:[…]} או שורה לכל מסמך
  const raw = fs.readFileSync(file, 'utf8').trim();
  let v; try { v = JSON.parse(raw); } catch { v = raw.split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }); }
  const list = (Array.isArray(v) ? v : v.docs || v.documents || [v]).map(d => d.data || d).filter(d => d.type);
  let ok = 0; const bad = [];
  for (const a of list) try { ok += addActions([a]).length; } catch (e) { if (!(e instanceof Stop)) throw e; bad.push(`${a.id}: ${e.message}`); }
  return `נקלטו ${ok} פעולות חדשות מתוך ${list.length}` + (bad.length ? '\nנדחו:\n' + bad.join('\n') : '');
}

// ---------- שרת מקומי ----------
const stamp = () => {
  let s = '';
  const walk = d => { if (fs.existsSync(d)) for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (!p.endsWith('.tmp')) try { const t = fs.statSync(p); s += p + t.mtimeMs + t.size; } catch {}
  } };
  walk(at('state')); walk(at('outputs'));
  return s;
};
export function serve(port = +(process.env.PORT || 4747)) {
  const clients = new Set();
  let last = stamp();
  const timer = setInterval(() => {
    if (!clients.size) return;
    const s = stamp();
    if (s !== last) { last = s; for (const c of clients) c.write('data: change\n\n'); }
  }, 1000);
  const server = http.createServer(async (req, res) => {
    const send = (code, body, type = 'application/json; charset=utf-8') => {
      res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    try {
      // רק הדפדפן במחשב הזה, ורק מהדף של העיר עצמו
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(403, { error: 'מקומי בלבד' });
      const url = new URL(req.url, 'http://localhost').pathname;
      if (req.method === 'GET') {
        if (url === '/') return send(200, fs.readFileSync(path.join(HERE, 'city/index.html')), 'text/html; charset=utf-8');
        if (url === '/api/state') return send(200, readState());
        if (url === '/api/events') {
          res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
          res.write('retry: 2000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
        }
        if (/^\/outputs\/[\w./-]+\.mp4$/.test(url) && !url.includes('..') && fs.existsSync(at(url))) {
          const size = fs.statSync(at(url)).size, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
          const from = m ? +m[1] : 0, to = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
          if (from > to) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
          res.writeHead(m ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': to - from + 1, ...(m && { 'content-range': `bytes ${from}-${to}/${size}` }) });
          return fs.createReadStream(at(url), { start: from, end: to }).pipe(res);
        }
        return send(404, { error: 'לא נמצא' });
      }
      if (req.method !== 'POST') return send(405, { error: 'לא נתמך' });
      if (req.headers.origin !== `http://${req.headers.host}` || !/^application\/json/.test(req.headers['content-type'] || '')) return send(403, { error: 'מקור לא מורשה' });
      let body = '';
      for await (const c of req) { body += c; if (body.length > 50_000) return send(413, { error: 'גדול מדי' }); }
      if (url === '/api/action') return send(200, { ok: true, saved: addActions([JSON.parse(body)]) });
      if (url === '/api/sync') return send(200, { ok: true, message: sync() });
      return send(404, { error: 'לא נמצא' });
    } catch (e) {
      send(e instanceof Stop || e instanceof SyntaxError ? 400 : 500, { error: e.message });
    }
  });
  server.on('close', () => clearInterval(timer));
  server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `פורט ${port} תפוס. נסו: PORT=4848 npm start` : e.message); process.exit(1); });
  server.listen(port, '127.0.0.1', () => console.log(`העיר פתוחה: http://localhost:${server.address().port}\nלעצירה: Ctrl+C`));
  return server;
}

function runShift() { // יום עבודה בלי חלון פתוח. ההרשאות מוגדרות ב-.claude/settings.json
  const win = process.platform === 'win32';
  const c = spawn('claude', ['-p', '/shift', '--permission-mode', 'acceptEdits'], { cwd: ROOT, stdio: 'inherit', shell: win });
  c.on('error', () => { console.error('לא מצאתי את הפקודה claude. התקינו את Claude Code ונסו שוב.'); process.exit(1); });
  c.on('exit', code => process.exit(code ?? 1));
}

const HELP = `שקל סיטי
  npm start                      פותח את העיר בדפדפן (localhost:4747)
  npm run shift                  מריץ משמרת אחת עם Claude Code
  npm run sync                   שולח ומושך תשובות דרך GitHub
  node city.mjs me p1|p2         מי אני במחשב הזה (פעם אחת)
  node city.mjs status           תמונת מצב לסוכנים
  node city.mjs start [--by p1] [--talk]   תופס את התור ופותח יום
  node city.mjs apply <file>     שומר עדכון של הסוכנים (JSON)
  node city.mjs finish           בודק, שומר, שולח ומשחרר את התור
  node city.mjs export           מצב העיר כמסמך לארטיפקט
  node city.mjs snapshot         מכין את dist/ לפרסום כארטיפקט
  node city.mjs import <file>    קולט תשובות שנכתבו בארטיפקט`;

function main([cmd, ...a]) {
  const opt = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1]; };
  switch (cmd) {
    case 'serve': serve(); return;
    case 'shift': runShift(); return;
    case 'me': { const id = me(a[0]); fs.writeFileSync(at('.city-me'), id + '\n'); return `במחשב הזה אתם ${id}`; }
    case 'status': return status();
    case 'start': return start(opt('by'), a.includes('--talk'));
    case 'apply': return apply(JSON.parse(fs.readFileSync(a[0] && a[0] !== '-' ? a[0] : 0, 'utf8')));
    case 'finish': return finish();
    case 'sync': return sync();
    case 'export': return exportDb();
    case 'snapshot': return snapshot();
    case 'import': return importActions(a[0]);
    default: return HELP;
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { const out = main(process.argv.slice(2)); if (out) console.log(out); }
  catch (e) { console.error(e instanceof Stop || e instanceof SyntaxError ? e.message : e); process.exit(1); }
}
