// האפקטים של הפרק. בלי מוזיקה: את השיר מוסיפים מספריית הסאונדים של Shorts בזמן ההעלאה. node outputs/V-7/sound.mjs out.wav
import fs from 'node:fs';
import { studio } from '../../tools/sound.mjs';
const window = {}; new Function('window', fs.readFileSync(new URL('timing.js', import.meta.url), 'utf8'))(window);
const L = Object.fromEntries(window.TIMING.map(l => [l.id, l])), st = id => L[id].s, e = id => L[id].e, w = (id, i) => L[id].words[i].s, s = studio(59.35);
// טריקה, ואז הדלת נעלמת
const slam = (t, g = 1) => { s.whoosh(t - .16, .17, .22 * g, .1, .4); s.thud(t, .55 * g, 78); s.thud(t + .015, .3 * g, 160); s.pop(t + .13, .2 * g, 420); s.whoosh(t + .12, .5, .4 * g, .3, .08); s.slide(t + .14, 900, 1900, .16, .07 * g); };
slam(w('rule', 6) + .1); slam(w('baker', 4) + .14, .9); slam(w('mayor', 2) + .1, .85); slam(w('cake', 6) + .12, .9); slam(w('cake', 16) + .13); slam(w('last', 2) + .12, 1.15); slam(e('ate') + .12, 1.15);
for (let i = 0; i < 11; i++) s.pop(w('baker', 7) + i * .11, .07, 300 + (i % 2) * 90);
s.slide(w('mayor', 5) - .1, 70, 130, 1.15, .13, 9); for (const d of [.35, .55]) { s.slide(w('mayor', 6) + d, 440, 436, .13, .09); s.slide(w('mayor', 6) + d, 554, 550, .13, .07); }
for (let i = 0; i < 9; i++) s.bell(w('bank', 5) + i * .13, 88 + (i * 5) % 12, .025, .4, i % 2 ? .5 : -.5); s.pop(w('me', 4) - .08, .18, 480);
for (let i = 0; i < 8; i++) s.whoosh(w('cake', 9) + i * .13, .1, .16, .35, .5); s.whoosh(w('cake', 19), .3, .25); s.slide(w('cake', 22) + .1, 420, 190, .4, .1, 6);
s.slide(w('alone', 4), 420, 900, .25, .08); s.wind(st('alone'), 5.6, .09); s.slide(w('p1', 5) - .1, 380, 250, .3, .08);
for (const i of [0, 4, 7]) { s.thud(w('days', i) - .04, .14, 110); for (let j = 1; j < 3; j++) s.pop(w('days', i) + j * .5, .045, 900); } s.crickets(w('days', 7), 2.2, .014);
const scr = (t, d, g = .2) => { for (let x = 0; x < d; x += .13) s.whoosh(t + x, .12, g * (.7 + .5 * Math.abs(Math.sin(x * 9))), .4, .55); }; scr(w('scratch', 3) - .15, .8, .24); scr(w('scratch', 4), 3, .12); scr(st('draw'), 3.2, .13); s.bell(w('draw', 9) + .3, 86, .06, .8);
const kn = t => { s.thud(t, .3, 190); s.pop(t, .08, 230); }; for (const d of [0, .24, .48]) kn(w('knock2', 2) + d);
s.pad(w('knock2', 2) + .3, 3.6, [57, 62, 66, 69, 74], .02); [74, 78, 81, 86].forEach((m, i) => s.bell(st('open') - .15 + i * .1, m, .05, 1.2, i % 2 ? .5 : -.5)); s.whoosh(st('open') - .2, .6, .25, .05, .2);
s.pop(w('ate', 5) + .1, .1, 300); for (const d of [.3, .5, .7]) kn(e('end') + d);
s.save(process.argv[2]);
