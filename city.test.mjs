import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url)), CLI = path.join(SRC, 'city.mjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'city-'));
const seed = dir => {
  fs.mkdirSync(path.join(dir, 'state'), { recursive: true }); fs.mkdirSync(path.join(dir, 'outputs'));
  const w = (f, v) => fs.writeFileSync(path.join(dir, 'state', f), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
  w('city.json', { name: 'בדיקה', day: 0, goal: 'x', focus: 'y', owners: [{ id: 'p1', name: 'א' }, { id: 'p2', name: 'ב' }], artifact: null, lastRun: null });
  w('turn.json', { by: null, at: null, kind: null }); w('tasks.json', []); w('inbox.json', []); w('videos.json', []); w('feed.jsonl', ''); w('owners.jsonl', '');
  w('agents.json', Object.fromEntries(['ceo', 'scout', 'builder', 'marketer', 'cfo'].map(k => [k, { name: k }])));
  fs.copyFileSync(path.join(SRC, '.gitattributes'), path.join(dir, '.gitattributes'));
};
const run = (dir, args, { git = false, input } = {}) => {
  const env = { ...process.env, CITY_ROOT: dir, CITY_NO_GIT: git ? '' : '1' };
  const r = spawnSync(process.execPath, [CLI, ...args], { env, input, encoding: 'utf8' });
  return { ok: r.status === 0, out: r.stdout + r.stderr };
};
const json = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, 'state', f), 'utf8'));
const lines = (dir, f) => fs.readFileSync(path.join(dir, 'state', f), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const good = r => (assert.ok(r.ok, r.out), r);

test('יום שלם: פתיחה, עדכון, סיום', () => {
  const d = tmp(); seed(d);
  assert.match(run(d, ['apply', '-'], { input: '{}' }).out, /אין תור פתוח/);
  good(run(d, ['start', '--by', 'p1']));
  good(run(d, ['apply', '-'], { input: JSON.stringify({ feed: [{ from: 'ceo', to: 'scout', text: 'שלום' }], tasks: [{ title: 'א', owner: 'scout' }], inbox: [{ from: 'ceo', question: '?', options: ['כן'] }] }) }));
  good(run(d, ['apply', '-'], { input: JSON.stringify({ tasks: [{ id: 'T-1', status: 'done' }] }) }));
  good(run(d, ['finish']));
  assert.equal(json(d, 'city.json').day, 1); assert.equal(json(d, 'turn.json').by, null);
  assert.equal(json(d, 'tasks.json')[0].status, 'done'); assert.equal(json(d, 'inbox.json')[0].id, 'Q-1');
});

test('עדכון שגוי לא שומר כלום', () => {
  const d = tmp(); seed(d); good(run(d, ['start', '--by', 'p1']));
  const r = run(d, ['apply', '-'], { input: JSON.stringify({ feed: [{ from: 'ceo', text: 'תקין' }, { from: 'bob', text: 'x' }], tasks: [{ title: 'a', owner: 'ceo', status: 'done', outputs: ['outputs/none.md'] }] }) });
  assert.ok(!r.ok); assert.match(r.out, /אין סוכן "bob"/); assert.match(r.out, /לא קיים/);
  assert.equal(lines(d, 'feed.jsonl').length, 0); assert.equal(json(d, 'tasks.json').length, 0);
});

test('קליטה מהארטיפקט: בלי כפילויות, ודוחה פעולות לא תקינות', () => {
  const d = tmp(); seed(d); const f = path.join(d, 'a.json');
  const m = { id: 'o-1234', at: '2026-01-01T00:00:00Z', by: 'p2', type: 'message', to: 'ceo', text: 'היי' };
  fs.writeFileSync(f, JSON.stringify({ docs: [{ id: m.id, data: m }, { data: { ...m, id: 'o-9999', by: '' } }] }));
  assert.match(good(run(d, ['import', f])).out, /נקלטו 1/); assert.match(good(run(d, ['import', f])).out, /נקלטו 0/);
  assert.equal(lines(d, 'owners.jsonl').length, 1);
  assert.match(good(run(d, ['status'])).out, /o-1234/);
});

test('שני שותפים מול אותו מאגר Git', () => {
  const root = tmp(), g = (cwd, ...a) => { const r = spawnSync('git', a, { cwd, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  const bare = path.join(root, 'hub.git'), A = path.join(root, 'a'), B = path.join(root, 'b');
  g(root, 'init', '-q', '--bare', '-b', 'main', bare); g(root, 'clone', '-q', bare, A);
  const id = d => { g(d, 'config', 'user.name', 't'); g(d, 'config', 'user.email', 't@example.com'); g(d, 'config', 'commit.gpgsign', 'false'); };
  id(A); g(A, 'checkout', '-q', '-B', 'main'); seed(A); g(A, 'add', '-A'); g(A, 'commit', '-qm', 'x'); g(A, 'push', '-q', '-u', 'origin', 'main');
  g(root, 'clone', '-q', bare, B); id(B);
  const act = (d, by, n) => { const f = path.join(root, n); fs.writeFileSync(f, JSON.stringify([{ id: 'o-' + n, by, type: 'message', to: 'all', text: n }])); good(run(d, ['import', f], { git: true })); };

  good(run(A, ['start', '--by', 'p1'], { git: true }));
  assert.match(run(B, ['start', '--by', 'p2'], { git: true }).out, /התור תפוס/);
  act(A, 'p1', 'from-a'); act(B, 'p2', 'from-b'); // שניהם כותבים במקביל
  good(run(B, ['sync'], { git: true }));
  good(run(A, ['apply', '-'], { git: true, input: JSON.stringify({ feed: [{ from: 'ceo', text: 'יום 1' }] }) }));
  good(run(A, ['finish'], { git: true }));
  good(run(B, ['start', '--by', 'p2'], { git: true }));
  assert.equal(json(B, 'city.json').day, 1); // אותו יום, משמרת שנייה
  assert.deepEqual(lines(B, 'owners.jsonl').map(o => o.id).sort(), ['o-from-a', 'o-from-b']);
  assert.equal(lines(B, 'feed.jsonl').length, 1);
  assert.match(run(A, ['start', '--by', 'p1'], { git: true }).out, /התור תפוס/);
});

test('השרת: שומר מהדף של העיר בלבד', async () => {
  const d = tmp(); seed(d);
  const p = spawn(process.execPath, [CLI, 'serve'], { env: { ...process.env, CITY_ROOT: d, CITY_NO_GIT: '1', PORT: '0' } });
  try {
    const url = await new Promise((ok, no) => { p.stdout.on('data', c => { const m = /http:\/\/localhost:\d+/.exec(c); if (m) ok(m[0]); }); p.on('exit', no); });
    const post = (body, headers) => fetch(url + '/api/action', { method: 'POST', headers: { 'content-type': 'application/json', origin: url, ...headers }, body: JSON.stringify(body) });
    const msg = { by: 'p1', type: 'message', to: 'cfo', text: 'היי' };
    assert.equal((await post(msg)).status, 200);
    assert.equal((await post(msg, { origin: 'https://evil.example' })).status, 403);
    assert.equal((await post(msg, { 'content-type': 'text/plain' })).status, 403);
    assert.equal((await post({ ...msg, type: 'money', amount: 'abc' })).status, 400);
    assert.equal((await fetch(url + '/state/city.json')).status, 404);
    assert.equal((await (await fetch(url + '/api/state')).json()).owners.length, 1);
  } finally { p.kill(); }
});

test('סרטון מוכן חייב קובץ אמיתי', () => {
  const d = tmp(); seed(d); good(run(d, ['start', '--by', 'p1']));
  assert.match(run(d, ['apply', '-'], { input: JSON.stringify({ videos: [{ title: 'א', status: 'ready' }] }) }).out, /חייב file/);
  fs.writeFileSync(path.join(d, 'outputs', 'a.mp4'), 'x');
  good(run(d, ['apply', '-'], { input: JSON.stringify({ videos: [{ title: 'א', status: 'ready', file: 'outputs/a.mp4' }] }) }));
  const out = good(run(d, ['export'])).out.trim();
  assert.equal(JSON.parse(fs.readFileSync(out, 'utf8')).videos[0].id, 'V-1');
});
