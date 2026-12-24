#!/usr/bin/env node
// הופך דף HTML מונפש לסרטון. הדף מגדיר window.DURATION (שניות) ו-window.seek(t) שמצייר את הרגע t.
// node tools/render.mjs in.html out.mp4 [--size 1080x1920] [--fps 30] [--audio voice.mp3]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const [src, out, ...a] = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
if (!src || !out) { console.error('שימוש: node tools/render.mjs in.html out.mp4 [--size 1080x1920] [--fps 30] [--audio f.mp3]'); process.exit(1); }
const [width, height] = opt('size', '1080x1920').split('x').map(Number), fps = +opt('fps', 30), audio = opt('audio');
const { chromium } = require('playwright');
const browser = await chromium.launch();
const pages = await Promise.all(Array.from({ length: 4 }, async () => {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on('pageerror', e => { console.error('שגיאה בדף:', e.message); process.exit(1); });
  await p.goto(pathToFileURL(path.resolve(src)).href); await p.evaluate(() => document.fonts.ready); return p;
}));
const dur = await pages[0].evaluate(() => typeof window.seek === 'function' && window.DURATION);
if (!(dur > 0)) { console.error('הדף חייב להגדיר window.DURATION ו-window.seek(t)'); process.exit(1); }
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', fps, '-i', '-', ...(audio ? ['-i', audio, '-c:a', 'aac', '-b:a', '160k'] : []),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-t', dur, '-movflags', '+faststart', out].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
const n = Math.round(dur * fps);
for (let i = 0; i < n; i += pages.length) {
  const shots = await Promise.all(pages.slice(0, n - i).map(async (p, j) => { await p.evaluate(t => window.seek(t), (i + j) / fps); return p.screenshot({ type: 'jpeg', quality: 92 }); }));
  for (const b of shots) if (!ff.stdin.write(b)) await once(ff.stdin, 'drain');
}
ff.stdin.end();
const [code] = await once(ff, 'exit');
await browser.close();
if (code) process.exit(code);
console.log(`מוכן: ${out}, ${dur} שניות, ${n} פריימים`);
