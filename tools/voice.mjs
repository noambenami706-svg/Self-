#!/usr/bin/env node
// מקריא תסריט עם ElevenLabs ומחזיר זמן לכל מילה.  node tools/voice.mjs lines.json outDir
// lines.json: [{ "voice":"<id>", "text":"...", "gap":0.1, "pitch":1.32 }]. שורה שכבר הוקלטה ולא השתנתה לא נשלחת שוב, כדי לחסוך קרדיטים.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const [src, dir] = process.argv.slice(2);
if (!src || !dir) { console.error('שימוש: node tools/voice.mjs lines.json outDir'); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
let t = 0; const out = [], files = [];
for (const l of JSON.parse(fs.readFileSync(src, 'utf8'))) {
  const body = JSON.stringify({ text: l.text, model_id: 'eleven_multilingual_v2', seed: 7, voice_settings: { stability: l.stability ?? .4, similarity_boost: .8, style: l.style ?? .35, speed: l.speed ?? 1.1 } });
  const f = path.join(dir, crypto.createHash('sha1').update(l.voice + body).digest('hex').slice(0, 12));
  if (!fs.existsSync(f + '.json')) {
    const r = execFileSync('curl', ['-sS', '-m', '90', '-H', 'xi-api-key: dummy', '-H', 'content-type: application/json', '-d', body, `https://api.elevenlabs.io/v1/text-to-speech/${l.voice}/with-timestamps?output_format=mp3_44100_128`], { encoding: 'utf8', maxBuffer: 5e7 });
    const j = JSON.parse(r); if (!j.audio_base64) { console.error(r.slice(0, 400)); process.exit(1); }
    fs.writeFileSync(f + '.mp3', Buffer.from(j.audio_base64, 'base64')); fs.writeFileSync(f + '.json', JSON.stringify(j.alignment));
  }
  const a = JSON.parse(fs.readFileSync(f + '.json')), C = a.characters, S = a.character_start_times_seconds, E = a.character_end_times_seconds, words = [];
  let w = null; C.forEach((c, i) => { if (/\s/.test(c)) { w = null; return; } if (!w) words.push(w = { w: '', s: S[i], e: E[i] }); w.w += c; w.e = E[i]; });
  const rate = l.pitch ?? l.rate ?? 1, // pitch: מהיר וגבוה יחד, כמו הקריין של הטרנד. rate: מהיר בלי לשנות גובה
    speed = l.pitch ? `aresample=44100,asetrate=${Math.round(44100 * l.pitch)},aresample=44100` : `atempo=${rate}`,
    a0 = Math.max(0, words[0].s - .03), a1 = words.at(-1).e + .06; t += l.gap ?? .08;
  // הפסקות ארוכות בתוך השורה מתקצרות ל-maxGap, כדי שהקצב לא ייפול
  const mg = l.maxGap ?? .17, seg = [[a0, 0]]; for (let i = 1; i < words.length; i++) if (words[i].s - words[i - 1].e > mg + .05) { seg.at(-1)[1] = words[i - 1].e + mg * .7; seg.push([words[i].s - mg * .3, 0]); } seg.at(-1)[1] = a1;
  let acc = 0; for (const g of seg) { g[2] = acc; acc += g[1] - g[0]; } const pos = x => { const g = seg.findLast(g => x >= g[0] - 1e-6) ?? seg[0]; return g[2] + Math.min(x, g[1]) - g[0]; };
  ff('-i', f + '.mp3', '-filter_complex', `[0]aresample=44100,asplit=${seg.length}${seg.map((_, i) => `[i${i}]`).join('')};` + seg.map(([p, q], i) => `[i${i}]atrim=${p}:${q},asetpts=N/SR/TB,afade=t=in:d=0.006,afade=t=out:st=${Math.max(0, q - p - .012)}:d=0.012[s${i}]`).join(';') + `;${seg.map((_, i) => `[s${i}]`).join('')}concat=n=${seg.length}:v=0:a=1,${speed}[o]`, '-map', '[o]', '-ar', '44100', '-ac', '1', f + '.wav');
  out.push({ id: l.id, who: l.who, text: l.text, s: t, e: t + acc / rate, words: words.map(x => ({ w: x.w, s: +(t + pos(x.s) / rate).toFixed(3), e: +(t + pos(x.e) / rate).toFixed(3) })) });
  files.push([f + '.wav', t]); t += acc / rate;
}
ff(...files.flatMap(([f]) => ['-i', f]), '-filter_complex', files.map(([, s], i) => `[${i}]adelay=${Math.round(s * 1000)}[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${files.length}:normalize=0[o]`, '-map', '[o]', path.join(dir, 'voice.wav'));
fs.writeFileSync(path.join(dir, 'timing.json'), JSON.stringify(out, null, 1));
console.log(`${files.length} שורות, ${t.toFixed(1)} שניות`);
