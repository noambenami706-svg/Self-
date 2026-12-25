// האפקטים של הפרק. בלי מוזיקה: את השיר מוסיפים מספריית הסאונדים של Shorts בזמן ההעלאה. node outputs/V-13/sound.mjs out.wav
import fs from 'node:fs';
import { studio } from '../../tools/sound.mjs';
const window = {}; new Function('window', fs.readFileSync(new URL('timing.js', import.meta.url), 'utf8'))(window);
const L = Object.fromEntries(window.TIMING.map(l => [l.id, l])), st = id => L[id].s, e = id => L[id].e, w = (id, i) => L[id].words[i].s, s = studio(51.7);
const siren = (t, d, g = .05) => { for (let x = 0; x < d - .1; x += .5) { s.slide(t + x, 620, 980, .25, g); s.slide(t + x + .25, 980, 620, .25, g); } };
const knit = (t, d, g = .05) => { for (let x = 0, i = 0; x < d; x += .09, i++) s.bell(t + x, i % 2 ? 100 : 96, g, .07, i % 2 ? .4 : -.4); };
const steps = (t, d, k = .22, g = .1) => { for (let x = 0; x < d; x += k) s.thud(t + x, g, 110); }, wrong = t => { s.thud(t, .4, 90); s.slide(t, 300, 190, .3, .12, 10); };
siren(0, 1.75, .06); steps(.1, 1.6, .3, .12); s.bell(st('call') - .1, 88, .07, .5); s.bell(st('call') + .02, 88, .07, .5); knit(st('call') + .2, 1.5, .02);
s.whoosh(st('crimes') - .12, .3, .16, .1, .4); wrong(w('crimes', 4)); s.whoosh(w('crimes', 5) - .12, .25, .14, .1, .4); wrong(w('crimes', 7)); s.whoosh(w('crimes', 8) - .1, .25, .14, .1, .4); steps(w('crimes', 8), 1.3, .15, .08); s.thud(w('crimes', 18), .5, 60); s.bell(w('crimes', 18) + .05, 57, .09, 1.4);
knit(w('arrest', 4), w('arrest', 8) - w('arrest', 4), .05); s.pop(w('arrest', 8), .22, 260); s.whoosh(w('arrest', 8) - .1, .3, .2, .1, .4); for (let i = 0; i < 4; i++) s.slide(w('arrest', 8) + .3 + i * .42, 240, 330, .2, .05, 6);
s.thud(st('me') - .05, .5, 65); s.bell(st('me') + .5, 98, .05, .3); s.whoosh(st('me') + .45, .15, .2, .4, .6); for (let i = 0; i < 3; i++) s.slide(st('why') + .05 + i * .6, 150, 145, .3, .07, 12);
siren(st('chase'), 1.95, .055); for (let i = 0; i < 7; i++) s.pop(w('chase', 8) + i * .16, .06, 300 + (i % 2) * 90); s.bell(w('chase', 8), 81, .06, .6);
s.slide(w('run1', 5) - .1, 320, 900, .6, .09, 6); s.bell(w('run1', 8), 88, .08, .9); s.whoosh(st('run2') - .1, .6, .22, .2, .05); s.pop(st('run2') + .1, .14, 220); for (let i = 0; i < 9; i++) s.pop(w('run2', 7) + i * .12, .06, i % 2 ? 1100 : 900);
s.slide(st('thin') - .1, 1700, 2300, .16, .05); siren(st('thin'), 1.9, .03); s.whoosh(st('caught') - .05, 1.6, .1, .05, .16); [71, 74, 78, 83].forEach((m, i) => s.bell(w('caught', 3) + i * .12, m, .05, 1.2, i % 2 ? .5 : -.5));
s.thud(st('room') - .05, .5, 55); s.wind(st('room'), 3.8, .05); s.thud(w('room', 7) - .04, .4, 120); s.pop(w('room', 7) - .04, .2, 900); s.thud(w('room', 9) - .04, .4, 80); s.pop(w('room', 11) - .04, .16, 420); s.slide(w('room', 13) - .1, 210, 330, .45, .07, 14); [0, .3, .6, .9].forEach(x => s.thud(w('room', 13) + .1 + x, .3, 52));
s.pad(st('table') - .1, 4.6, [50, 57, 62, 66], .018); s.pop(st('table') - .1, .1, 420); s.whoosh(w('confess', 0) + .25, .3, .1, .3, .5); s.pop(w('confess', 0) + .6, .1, 260);
[0, .13].forEach(x => s.thud(w('confess', 10) + .05 + x, x ? .25 : .65, 95)); s.bell(w('confess', 10) + .06, 50, .09, 1.6); for (let i = 0; i < 5; i++) { s.pop(w('life', 1) + i * .22, .14, 420 + i * 70); s.bell(w('life', 1) + i * .22, 74 + [0, 2, 4, 7, 9][i], .045, .6); }
s.slide(st('escape') + .72, 260, 190, .35, .05, 10); s.thud(st('escape') + 1.18, .4, 100); s.pad(st('end') - .1, 3, [50, 57, 62, 66, 69], .02); s.bell(e('end') + .55, 90, .07, .9); s.bell(e('end') + .65, 95, .06, 1.1);
s.save(process.argv[2]);
