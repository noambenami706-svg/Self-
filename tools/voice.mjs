#!/usr/bin/env node
// מקריא תסריט עם ElevenLabs ומחזיר זמן לכל מילה.  node tools/voice.mjs lines.json outDir
// lines.json: [{ "voice":"<id>", "text":"...", "gap":0.1, "speed":1.1 }]. שורה שכבר הוקלטה ולא השתנתה לא נשלחת שוב, כדי לחסוך קרדיטים.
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
  const rate = l.rate ?? 1, a0 = Math.max(0, words[0].s - .03), a1 = words.at(-1).e + .06; t += l.gap ?? .08;
  ff('-i', f + '.mp3', '-af', `atrim=${a0}:${a1},asetpts=N/SR/TB,atempo=${rate},afade=t=in:d=0.01`, '-ar', '44100', '-ac', '1', f + '.wav');
  out.push({ id: l.id, who: l.who, text: l.text, s: t, e: t + (a1 - a0) / rate, words: words.map(x => ({ w: x.w, s: +(t + (x.s - a0) / rate).toFixed(3), e: +(t + (x.e - a0) / rate).toFixed(3) })) });
  files.push([f + '.wav', t]); t += (a1 - a0) / rate;
}
ff(...files.flatMap(([f]) => ['-i', f]), '-filter_complex', files.map(([, s], i) => `[${i}]adelay=${Math.round(s * 1000)}[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${files.length}:normalize=0[o]`, '-map', '[o]', path.join(dir, 'voice.wav'));
fs.writeFileSync(path.join(dir, 'timing.json'), JSON.stringify(out, null, 1));
console.log(`${files.length} שורות, ${t.toFixed(1)} שניות`);
