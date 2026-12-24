// ארגז כלים לסאונד מקורי: הכול מחושב מנוסחאות, בלי דגימות של אחרים.
import fs from 'node:fs';
export const R = 44100, hz = m => 440 * 2 ** ((m - 69) / 12);
export function studio(dur, seed = 7) {
  const N = Math.ceil(dur * R), L = new Float32Array(N), Q = new Float32Array(N), T = Math.PI * 2;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  const add = (i, v, p = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - p * .5); Q[i] += v * (1 + p * .5); } };
  const run = (t0, d, f) => { const o = Math.floor(t0 * R), n = Math.floor(d * R); for (let i = 0; i < n; i++) f(o + i, i / R, i / n); };
  const s = {
    pluck(t0, m, g = .1, d = .5, p = 0) { const f = hz(m); run(t0, d * 2, (i, t) => add(i, (Math.sin(T * f * t) + .45 * Math.sin(T * f * 2 * t) * Math.exp(-t * 9) + .2 * Math.sin(T * f * 4 * t) * Math.exp(-t * 22)) * Math.exp(-t * 5 / d) * Math.min(1, t * 500) * g, p)); },
    bass(t0, m, g = .16, d = .35) { const f = hz(m); run(t0, d, (i, t, u) => add(i, (Math.sin(T * f * t) + .3 * Math.sin(T * f * 2 * t)) * Math.min(1, t * 200) * (1 - u) * g)); },
    pad(t0, d, ms, g = .03) { ms.forEach((m, j) => { const f = hz(m); run(t0, d, (i, t, u) => add(i, (Math.sin(T * f * t) + .4 * Math.sin(T * f * 1.004 * t + j)) * Math.min(1, t * 2.2) * Math.min(1, (d - t) * 2.2) * g, j % 2 ? .6 : -.6)); }); },
    kick(t0, g = .35) { let ph = 0; run(t0, .22, (i, t) => { ph += T * (48 + 110 * Math.exp(-t * 38)) / R; add(i, Math.sin(ph) * Math.exp(-t * 15) * g); }); },
    clap(t0, g = .1) { let x = 0; run(t0, .14, (i, t) => { const n = rand(); x += .45 * (n - x); add(i, (n - x) * Math.exp(-t * 30) * g); }); },
    hat(t0, g = .04) { let x = 0; run(t0, .05, (i, t) => { const n = rand(); x += .7 * (n - x); add(i, (n - x) * Math.exp(-t * 75) * g, .3); }); },
    slide(t0, f0, f1, d = .35, g = .16, wob = 0) { let ph = 0; run(t0, d, (i, t, u) => { ph += T * (f0 * (f1 / f0) ** u + Math.sin(t * 40) * wob) / R; add(i, (Math.sin(ph) + .25 * Math.sin(ph * 2)) * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .6 * g); }); },
    whoosh(t0, d = .4, g = .3, a = .05, b = .35) { let x = 0, y = 0; run(t0, d, (i, t, u) => { const k = a + (b - a) * u; x += k * (rand() - x); y += k * (x - y); add(i, (x - y * .5) * Math.sin(Math.PI * u) ** 1.4 * g); }); },
    thud(t0, g = .4, f = 70) { let ph = 0, x = 0; run(t0, .3, (i, t) => { ph += T * f * (1 + 1.4 * Math.exp(-t * 30)) / R; x += .12 * (rand() - x); add(i, (Math.sin(ph) * Math.exp(-t * 13) + x * Math.exp(-t * 28) * 1.4) * g); }); },
    pop(t0, g = .16, f = 520) { let ph = 0; run(t0, .07, (i, t, u) => { ph += T * f * (1 + u * 1.3) / R; add(i, Math.sin(ph) * (1 - u) * g); }); },
    crickets(t0, d, g = .02) { run(t0, d, (i, t, u) => { const b = (t * 2.1) % 1; if (b < .4) add(i, Math.sin(T * 4300 * t) * Math.max(0, Math.sin(T * 32 * t)) * Math.sin(Math.PI * b / .4) * g * Math.min(1, t * 2) * Math.min(1, (d - t) * 3), .7); }); },
    wind(t0, d, g = .3) { let x = 0, y = 0; run(t0, d, (i, t) => { const k = .02 + .015 * Math.sin(t * 1.3); x += k * (rand() - x); y += k * (x - y); add(i, y * g * 5 * Math.min(1, t) * Math.min(1, (d - t) * 2)); }); },
    // מנגינת הסדרה: ארפג'ו מינימלי וחולמני, 129 BPM, סי מינור. מקורי שלנו. mood: full | soft (לילה, רגש) | big (שיא)
    bell(t0, m, g = .06, d = .9, p = 0) { const f = hz(m); run(t0, d * 1.6, (i, t) => { const e = Math.exp(-t * 4.2 / d) * Math.min(1, t * 700), w = 1 + .0022 * Math.sin(t * 5 + t0); add(i, (Math.sin(T * f * w * t + 1.5 * Math.exp(-t * 11) * Math.sin(T * f * 2 * t)) + .3 * Math.sin(T * f * 1.006 * t)) * e * g, p); }); },
    theme(t0, t1, mood = 'full', g = 1, from = 0) {
      const S16 = 60 / 129 / 4, C = [[35, [59, 62, 66, 69]], [31, [55, 59, 62, 66]], [38, [57, 62, 66, 69]], [33, [57, 61, 64, 69]]], A = [0, 2, 1, 3, 2, 1, 3, 1], HOOK = [[0, 78], [3, 81], [6, 78], [10, 76], [12, 74], [16, 74], [19, 78], [22, 76], [32, 81], [35, 83], [38, 81], [42, 78], [44, 76], [48, 76], [51, 73], [54, 74]];
      const n0 = Math.ceil(from); for (let k = 0; t0 + k * S16 < t1 - .04; k++) { const t = t0 + k * S16, b = k + n0, q = b % 16, [bs, ch] = C[Math.floor(b / 16) % 4], fade = Math.min(1, (t1 - t) / .5), G = g * fade;
        if (b % 2 === 0) { const m = ch[A[(b / 2) % 8]] + 12, pan = (b / 2) % 2 ? .5 : -.5; s.bell(t, m, .048 * G, .5, pan); if (mood !== 'soft') s.bell(t + S16 * 3, m, .014 * G, .4, -pan); }
        for (const [h, m] of HOOK) if (b % 64 === h) { s.bell(t, m, (mood === 'soft' ? .036 : .058) * G, 1.1, .15); s.bell(t + S16 * 3, m, .02 * G, .9, -.7); s.bell(t + S16 * 6, m, .009 * G, .8, .7); if (mood === 'big') s.bell(t, m + 12, .025 * G, .8, -.3); }
        if (q === 0) s.pad(t, Math.min(S16 * 16.5, t1 - t + .2), mood === 'soft' ? ch : ch.slice(0, 3), .011 * G);
        if (mood !== 'soft') { if (q === 0 || q === 6 || q === 10) s.bass(t, bs, (q ? .15 : .21) * G, S16 * (q ? 3 : 5)); if (q % 4 === 0) s.kick(t, .2 * G); if (q === 4 || q === 12) s.clap(t, .075 * G); if (b % 2) s.hat(t, .022 * G); } }
      return n0 + Math.round((t1 - t0) / S16); // הצעד הבא, כדי שהמנגינה תמשיך מאותו מקום אחרי מעבר
    },
    mute(t0, d) { run(t0, d, i => { if (i < N) { L[i] = 0; Q[i] = 0; } }); },
    save(file, peak = .8) { for (const [d, g] of [[.083, .16], [.137, .1]]) { const o = Math.floor(d * R); for (let i = N - 1; i >= o; i--) { const l = L[i - o]; L[i] += Q[i - o] * g; Q[i] += l * g; } } let pk = 1e-6; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.2); Q[i] = Math.tanh(Q[i] * 1.2); pk = Math.max(pk, Math.abs(L[i]), Math.abs(Q[i])); }
      const B = Buffer.alloc(44 + N * 4); B.write('RIFF'); B.writeUInt32LE(36 + N * 4, 4); B.write('WAVEfmt ', 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(2, 22); B.writeUInt32LE(R, 24); B.writeUInt32LE(R * 4, 28); B.writeUInt16LE(4, 32); B.writeUInt16LE(16, 34); B.write('data', 36); B.writeUInt32LE(N * 4, 40);
      for (let i = 0; i < N; i++) { const f = Math.min(1, i / 200, (N - i) / 2000) / pk * peak * 32767; B.writeInt16LE(Math.round(L[i] * f), 44 + i * 4); B.writeInt16LE(Math.round(Q[i] * f), 46 + i * 4); } fs.writeFileSync(file, B); }
  };
  return s;
}
