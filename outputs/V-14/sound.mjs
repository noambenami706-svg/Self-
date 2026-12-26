// האפקטים של הפרק. בלי מוזיקה: את השיר מוסיפים מספריית הסאונדים של Shorts בזמן ההעלאה. node outputs/V-14/sound.mjs out.wav
import fs from 'node:fs';
import { studio } from '../../tools/sound.mjs';
const window = {}; new Function('window', fs.readFileSync(new URL('timing.js', import.meta.url), 'utf8'))(window);
const L = Object.fromEntries(window.TIMING.map(l => [l.id, l])), st = id => L[id].s, e = id => L[id].e, w = (id, i) => L[id].words[i].s, s = studio(47.2);
const lick = (t, g = 1) => { s.slide(t, 260, 720, .16, .13 * g, 14); s.pop(t + .16, .16 * g, 340); }, ding = (t, g = 1) => { s.bell(t, 88, .07 * g, .6); s.bell(t + .09, 93, .06 * g, .9); }, steps = (t, d, k = .17, g = .12) => { for (let x = 0; x < d; x += k) s.thud(t + x, g, 120); }, cut = t => s.whoosh(t, .25, .13, .1, .4);
s.whoosh(0, .4, .14, .3, .1); s.thud(.85, .3, 130); s.pop(.87, .1, 500); for (let i = 0; i < 12; i++) s.pop(w('rule', 10) + i * .055, .05, 900 + i * 40);
cut(st('folks') - .15); s.thud(w('folks', 4), .35, 150); s.pop(w('folks', 4), .14, 300); cut(w('folks', 5) - .12); s.thud(w('folks', 8), .3, 90); s.slide(w('folks', 8) + .1, 320, 190, .4, .08, 10); cut(w('folks', 9) - .12); s.slide(w('folks', 13) - .25, 500, 1100, .14, .1); s.pop(w('folks', 13), .18, 240);
s.slide(w('me', 5) - .1, 300, 900, .25, .11, 6); s.pop(w('me', 5) + .15, .14, 640); steps(st('licks'), .5, .11, .09); [w('licks', 4), w('licks', 7), w('licks', 9), w('licks', 11), w('licks', 13)].forEach((t, i) => lick(t + .05, i === 1 ? 1.2 : .9));
[0, 1, 2, 3].forEach(i => s.bell(w('found', 5) - .1 + i * .09, [76, 80, 83, 88][i], .055, 1.1, i % 2 ? .4 : -.4)); ding(st('why') - .22, .9); lick(st('sticky') - .1, .8); s.thud(w('sticky', 1) + .32, .7, 75); s.pop(w('sticky', 1) + .32, .15, 180);
cut(st('swap') - .15); s.pop(w('swap', 6), .1, 420); cut(w('swap', 7) - .1); ding(w('swap', 11)); ding(w('swap', 11) + .25, .8); s.whoosh(st('best') - .1, .8, .13, .1, .3); ding(st('best') + .35, .6); s.thud(w('best', 7) + .1, .16, 260); s.pop(w('best', 7) + .13, .1, 200); s.slide(w('best', 11) - .15, 260, 820, .4, .11, 5); s.whoosh(w('best', 11) - .1, .6, .15, .1, .35);
s.wind(st('nobody') - .1, 2.3, .09); s.slide(st('nobody') - .1, 900, 700, .15, .04); steps(st('run') - .05, 1.0, .165); s.whoosh(w('run', 4) - .15, .3, .15, .1, .4); steps(w('run', 4), .75, .165, .14); s.thud(w('run', 6), .4, 60); for (let i = 0; i < 4; i++) s.pop(w('run', 6) + .1 + i * .17, .04, 700);
[69, 74, 78].forEach((m, i) => s.bell(w('counter', 3) + i * .13, m, .05, 1.2)); s.thud(w('counter', 9) + .12, .32, 130); for (let i = 0; i < 4; i++) s.bell(w('counter', 9) + .14 + i * .05, 96 + i * 2, .025, .25);
s.whoosh(st('two') - .05, .25, .09, .3, .5); s.pop(w('two', 4), .16, 700); s.bell(w('two', 4) + .02, 91, .05, .5); s.pop(w('two', 4) + .14, .08, 760); s.pop(w('two', 4) + .23, .05, 800);
s.pad(st('line') - .1, 6.2, [50, 57, 62, 66], .02); ding(st('costs') + 1.55, .9); s.thud(st('home') + .4, .4, 110); s.pop(st('home') + .42, .14, 420); steps(w('home', 4), 1.9, .3, .07); for (let i = 0; i < 5; i++) s.thud(st('ate') + .02 + i * .19, .09, 300);
lick(w('end', 2) - .02, 1.3); s.pad(w('end', 5) - .1, 2.6, [50, 57, 62, 66, 69], .02); lick(e('end') + .1, .5); ding(e('end') + .2, .8);
s.save(process.argv[2]);
