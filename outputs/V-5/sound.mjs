// המוזיקה והאפקטים של הפרק. node outputs/V-5/sound.mjs out.wav
import fs from 'node:fs';
import { studio } from '../../tools/sound.mjs';
const window = {}; new Function('window', fs.readFileSync(new URL('timing.js', import.meta.url), 'utf8'))(window);
const W = window.WARP, w = x => { let i = 1; while (i < W.length - 1 && x > W[i][0]) i++; const [a, b] = [W[i - 1], W[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }; // זמן בשוטים -> זמן בסרטון
const s0 = studio(W.at(-1)[1]), M = s0, s = new Proxy(s0, { get: (o, k) => k === 'save' ? o.save : (t, ...a) => o[k](w(t), ...a) });
let n = M.theme(0, w(20.25)); n = M.theme(w(20.3), w(26.7), 'soft', 1, Math.ceil(n / 16) * 16); n = M.theme(w(26.7), w(35.62), 'full', 1, 0); n = M.theme(w(35.62), w(41.35), 'big', 1.05, n);
n = M.theme(w(41.45), w(49.6), 'soft', .95, 0); M.theme(w(52), w(58.1), 'big', .9, 0); M.theme(w(58.12), w(63.86), 'full', 1, 32);
s.crickets(20.4, 4.8); M.wind(w(41.2), w(53.4) - w(41.2), .1);
const rise = (t, g = .13) => { s.pop(t, .15); s.slide(t + .03, 300, 780, .36, g, 10); }, rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
rise(2.7); rise(6.22); rise(10.07); s.whoosh(11.9, .6, .35); s.pop(12.85); s.slide(13.15, 1100, 260, .55, .08); for (const t of [17.8, 18.1, 18.4]) s.slide(t, 900, 1500, .07, .08); s.pop(19.25, .18, 300); s.pop(19.72, .1, 700);
s.pop(25.25, .12, 400); s.pop(25.75, .16, 560); s.whoosh(27.75, .55, .32); for (const t of [29.3, 29.92, 30.54]) { s.thud(t, .2, 120); s.slide(t + .02, 180, 420, .22, .11, 14); } s.thud(31.16, .28, 120); s.slide(31.17, 220, 1500, .7, .13, 18);
for (let i = 0; i < 40; i += 2) s.pop(33 + i * .022, .06, 420 + (i * 37) % 300); s.whoosh(34.8, .75, .32); for (const t of [38.05, 38.95, 39.85]) s.whoosh(t - .15, .35, .28, .06, .25);
s.pop(50.97, .05, 900); s.slide(54.32, 760, 200, .34, .12); s.slide(55.32, 860, 230, .34, .12); for (let i = 0; i < 17; i++) s.thud(56.35 + rnd(i + 11) * 1.35, .15, 60 + i * 3);
rise(64.97, .18); s.pop(65.4, .16, 640); for (const [i, m] of [74, 78, 83].entries()) M.bell(w(65.95) + i * .11, m, .09, .9);
s.save(process.argv[2]);
