#!/usr/bin/env node
// העלאה ליוטיוב ומעקב צפיות.  node tools/youtube.mjs check | upload V-1 | stats
// מפתח האפליקציה מוזרק לבקשה על ידי הסביבה. אישור הערוץ מגיע מהמשתנה YT_REFRESH_TOKEN ולא נשמר בשום קובץ.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { apply, readState } from '../city.mjs';

const ROOT = process.env.CITY_ROOT || path.join(import.meta.dirname, '..');
const MAX_PER_DAY = 1;
const TEST = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.CITY_YT_TEST || '') ? process.env.CITY_YT_TEST : null;
const host = h => TEST || `https://${h}`;
const die = m => { console.error(m); process.exit(1); };

// curl ולא fetch, כי הוא מכיר את הפרוקסי של הסביבה. הסודות עוברים ב-stdin ולא בשורת הפקודה.
function curl(url, { token, method = 'GET', body, type = 'application/json', file, headers = [] } = {}) {
  const q = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  const c = [`url = ${q(url)}`, `request = ${q(method)}`, 'silent', 'show-error', 'include', 'max-time = 900'];
  if (token) c.push(`header = ${q('Authorization: Bearer ' + token)}`);
  for (const h of headers) c.push(`header = ${q(h)}`);
  if (body !== undefined) c.push(`header = ${q('Content-Type: ' + type)}`, `data-raw = ${q(body)}`);
  if (file) c.push(`header = "Content-Type: video/mp4"`, `header = "Expect:"`, `upload-file = ${q(file)}`);
  const r = spawnSync('curl', ['-K', '-'], { input: c.join('\n'), encoding: 'utf8', maxBuffer: 2e7 });
  if (r.status) die('אין חיבור ליוטיוב: ' + r.stderr.trim());
  let out = r.stdout, head = '';
  while (/^HTTP\//.test(out)) { const i = out.indexOf('\r\n\r\n'); head = out.slice(0, i); out = out.slice(i + 4); }
  let json = {}; try { json = JSON.parse(out || '{}'); } catch {}
  return { code: +/^HTTP\/\S+ (\d+)/.exec(head)?.[1], head, json };
}
const ok = (r, what) => r.code >= 200 && r.code < 300 ? r.json : die(`${what} נכשל (${r.code}): ${r.json.error?.message || r.json.error_description || r.json.error || ''}`);

function login() {
  const t = process.env.YT_REFRESH_TOKEN;
  if (!t) die('יוטיוב עוד לא מחובר (חסר YT_REFRESH_TOKEN). לא מעלים, וממשיכים לייצר.');
  const r = curl(host('oauth2.googleapis.com') + '/token', { method: 'POST', type: 'application/x-www-form-urlencoded', body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(t)}` });
  return ok(r, 'החיבור ליוטיוב').access_token;
}
function channel(token) {
  const c = ok(curl(host('www.googleapis.com') + '/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true', { token }), 'קריאת הערוץ').items?.[0];
  return c || die('בחשבון הזה אין ערוץ יוטיוב. צריך לפתוח אחד ולאשר שוב.');
}
const day = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(d));

function upload(id) {
  const s = readState(), v = s.videos.find(x => x.id === id);
  if (!v) die('אין סרטון ' + id);
  if (!s.turn.by) die('אין משמרת פתוחה. קודם node city.mjs start');
  if (v.youtube) die(`${id} כבר ביוטיוב: ${v.youtube}`);
  if (v.status !== 'ready' || !v.file) die(`${id} עוד לא מוכן`);
  if (!v.description?.trim()) die(`${id}: חסר תיאור`);
  if (v.approved !== true) die(`${id}: רות עוד לא אישרה (approved)`);
  if (typeof v.kids !== 'boolean' || typeof v.synthetic !== 'boolean') die(`${id}: חובה לציין kids ו-synthetic (true/false)`);
  if (v.title.length > 100) die('הכותרת ארוכה מ-100 תווים');
  if (s.videos.filter(x => x.uploadedAt && day(x.uploadedAt) === day(Date.now())).length >= MAX_PER_DAY) die(`כבר הועלה היום. עד ${MAX_PER_DAY} ביום, כדי לא להיראות כמו ייצור המוני.`);
  const token = login(), ch = channel(token);
  if (!s.city.channel) die(`קודם מאשרים שזה הערוץ הנכון: "${ch.snippet.title}" (${ch.id}). רושמים אותו עם apply: {"city":{"channel":"${ch.id}"}}`);
  if (s.city.channel !== ch.id) die(`החיבור הוא לערוץ אחר (${ch.snippet.title}). לא מעלים.`);
  // אם העלאה קודמת הצליחה אבל לא נרשמה, לא מעלים פעמיים
  const list = ok(curl(host('www.googleapis.com') + `/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${ch.contentDetails.relatedPlaylists.uploads}`, { token }), 'קריאת ההעלאות');
  const dup = list.items?.find(i => i.snippet.title === v.title)?.snippet.resourceId.videoId;
  if (dup) { apply({ videos: [{ id, status: 'uploaded', youtube: dup, uploadedAt: new Date().toISOString() }] }); return `${id} כבר היה בערוץ, נרשם: https://youtu.be/${dup}`; }
  const file = path.join(ROOT, v.file), meta = {
    snippet: { title: v.title, description: v.description, tags: v.tags || [], categoryId: '27', defaultLanguage: v.lang || 'en' },
    status: { privacyStatus: 'public', selfDeclaredMadeForKids: v.kids, containsSyntheticMedia: v.synthetic },
  };
  const begin = curl(host('www.googleapis.com') + '/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { token, method: 'POST', body: JSON.stringify(meta), headers: ['X-Upload-Content-Type: video/mp4', `X-Upload-Content-Length: ${fs.statSync(file).size}`] });
  ok(begin, 'פתיחת ההעלאה');
  const to = /^location:\s*(\S+)/im.exec(begin.head)?.[1];
  if (!to || !(TEST ? to.startsWith(TEST) : /^https:\/\/([\w-]+\.)*googleapis\.com\//.test(to))) die('יוטיוב לא החזיר כתובת העלאה תקינה');
  const r = ok(curl(to, { token, method: 'PUT', file }), 'ההעלאה');
  apply({ videos: [{ id, status: 'uploaded', youtube: r.id, uploadedAt: new Date().toISOString() }] });
  return `הועלה: https://youtu.be/${r.id} (מצב: ${r.status?.privacyStatus})` + (r.status?.privacyStatus !== 'public' ? '\nיוטיוב לא פרסם אותו לציבור. לדווח לשותפים.' : '');
}

function stats() {
  const s = readState(), vids = s.videos.filter(v => v.youtube);
  const token = login(), ch = channel(token);
  console.log(`ערוץ ${ch.snippet.title}: ${ch.statistics.subscriberCount} מנויים, ${ch.statistics.viewCount} צפיות`);
  if (!vids.length) return 'עוד אין סרטונים שהועלו.';
  const items = [];
  for (let i = 0; i < vids.length; i += 50) items.push(...ok(curl(host('www.googleapis.com') + `/youtube/v3/videos?part=statistics,status&id=${vids.slice(i, i + 50).map(v => v.youtube).join(',')}`, { token }), 'קריאת הצפיות').items);
  const a = curl(host('youtubeanalytics.googleapis.com') + `/v2/reports?ids=channel==MINE&startDate=2026-01-01&endDate=${day(Date.now())}&metrics=averageViewPercentage,subscribersGained&dimensions=video&sort=-subscribersGained&maxResults=200`, { token });
  const keep = new Map((a.code === 200 && a.json.rows || []).map(([id, pct, subs]) => [id, { watched: Math.round(pct), subs }]));
  const upd = vids.map(v => { const i = items.find(x => x.id === v.youtube); return i && { id: v.id, views: +(i.statistics.viewCount || 0), likes: +(i.statistics.likeCount || 0), comments: +(i.statistics.commentCount || 0), ...keep.get(v.youtube) }; }).filter(Boolean);
  if (s.turn.by) apply({ videos: upd });
  return upd.map(u => `${u.id}: ${u.views} צפיות, ${u.likes} לייקים${u.watched !== undefined ? `, צפו ${u.watched}% מהסרטון, ${u.subs} מנויים חדשים` : ''}`).join('\n') + (a.code === 200 ? '' : '\n(אין גישה לנתוני "כמה מהסרטון צפו")');
}

const [cmd, id] = process.argv.slice(2);
try {
  if (cmd === 'check') { const c = channel(login()); console.log(`מחובר לערוץ "${c.snippet.title}" (${c.id})`); }
  else if (cmd === 'upload') console.log(upload(id));
  else if (cmd === 'stats') console.log(stats());
  else console.log('node tools/youtube.mjs check | upload V-1 | stats');
} catch (e) { die(e.message); }
