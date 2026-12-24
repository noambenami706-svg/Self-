import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const DIR = import.meta.dirname;
test('העלאה: רק מאושר, רק לערוץ הנכון, פעם אחת, ועד אחת ביום', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-')), w = (f, v) => fs.writeFileSync(path.join(d, f), typeof v === 'string' ? v : JSON.stringify(v));
  fs.mkdirSync(d + '/state'); fs.mkdirSync(d + '/outputs'); w('outputs/a.mp4', 'VIDEO');
  const city = { name: 'x', day: 1, goal: '', focus: '', owners: [] };
  w('state/turn.json', { by: 'p1', at: new Date().toISOString() });
  for (const f of ['agents', 'tasks', 'inbox']) w(`state/${f}.json`, f === 'agents' ? {} : []);
  w('state/feed.jsonl', ''); w('state/owners.jsonl', '');
  const V = (id, x = {}) => ({ id, title: 'Moon "x" ' + id, status: 'ready', file: 'outputs/a.mp4', description: 'שורה\nשנייה', approved: true, kids: false, synthetic: false, ...x });
  const calls = [];
  const srv = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c).on('end', () => {
    calls.push({ m: q.method, u: q.url, b, auth: q.headers.authorization });
    const j = (o, h = {}) => { r.writeHead(200, h); r.end(JSON.stringify(o)); };
    if (q.url === '/token') return j({ access_token: 'AT' });
    if (q.url.startsWith('/youtube/v3/channels')) return j({ items: [{ id: 'UC1', snippet: { title: 'ערוץ' }, statistics: { subscriberCount: '3', viewCount: '9' }, contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] });
    if (q.url.startsWith('/youtube/v3/playlistItems')) return j({ items: [] });
    if (q.url.startsWith('/upload/')) return j({}, { location: base + '/put' });
    if (q.url === '/put') return j({ id: 'abcdefghijk', status: { privacyStatus: 'public' } });
    if (q.url.startsWith('/youtube/v3/videos')) return j({ items: [{ id: 'abcdefghijk', statistics: { viewCount: '120', likeCount: '7' } }] });
    if (q.url.startsWith('/v2/reports')) return j({ rows: [['abcdefghijk', 61.4, 2]] });
    r.writeHead(404); r.end('{}');
  }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}`;
  const run = (args, env = {}) => new Promise(ok => { const p = spawn(process.execPath, [path.join(DIR, 'tools/youtube.mjs'), ...args], { env: { ...process.env, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1', CITY_ROOT: d, CITY_YT_TEST: base, YT_REFRESH_TOKEN: 'RT', ...env } }); let o = ''; p.stdout.on('data', c => o += c); p.stderr.on('data', c => o += c); p.on('exit', c => ok({ c, o })); });
  try {
    w('state/city.json', city); w('state/videos.json', [V('V-1', { approved: undefined }), V('V-2'), V('V-3')]);
    assert.match((await run(['upload', 'V-1'])).o, /רות עוד לא אישרה/);
    assert.match((await run(['upload', 'V-2'], { YT_REFRESH_TOKEN: '' })).o, /עוד לא מחובר/);
    assert.match((await run(['upload', 'V-2'])).o, /קודם מאשרים/);
    w('state/city.json', { ...city, channel: 'UC-other' }); assert.match((await run(['upload', 'V-2'])).o, /ערוץ אחר/);
    assert.ok(!calls.some(c => c.m === 'PUT'));
    w('state/city.json', { ...city, channel: 'UC1' });
    const r = await run(['upload', 'V-2']); assert.equal(r.c, 0, r.o); assert.match(r.o, /youtu\.be\/abcdefghijk/);
    const meta = JSON.parse(calls.find(c => c.u.startsWith('/upload/')).b);
    assert.equal(meta.snippet.title, 'Moon "x" V-2'); assert.equal(meta.snippet.description, 'שורה\nשנייה');
    assert.equal(calls.find(c => c.m === 'PUT').b, 'VIDEO'); assert.equal(calls.at(-1).auth, 'Bearer AT');
    assert.match((await run(['upload', 'V-2'])).o, /כבר ביוטיוב/); assert.match((await run(['upload', 'V-3'])).o, /כבר הועלה היום/);
    assert.match((await run(['stats'])).o, /120 צפיות.*61%/);
    assert.equal(JSON.parse(fs.readFileSync(d + '/state/videos.json')).find(v => v.id === 'V-2').views, 120);
  } finally { srv.close(); }
});
