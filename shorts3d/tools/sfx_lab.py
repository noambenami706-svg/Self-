"""Build the SFX library (public/sfx/*.wav, 48k stereo): layered, stereo, with reverb tails.
Sources: synthesis + CC0 recordings (OpenGameArt '100 CC0 SFX' packs) given in --src.
python3 tools/sfx_lab.py <dir with the CC0 .ogg files>"""
import subprocess, sys, wave, glob, os
import numpy as np
SR = 48000; SRC = sys.argv[1] if len(sys.argv) > 1 else "."
rng = np.random.default_rng(7)
def load(name):
    f = glob.glob(f"{SRC}/**/{name}.ogg", recursive=True)[0]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x
def pad(x, n): x = st(x); return np.vstack([x, np.zeros((max(0, n - len(x)), 2))])[:n]
def mixl(*layers):
    n = max(len(st(l)) for l in layers); return sum(pad(l, n) for l in layers)
def norm(x, peak=0.89): return x / (np.max(np.abs(x)) + 1e-9) * peak
def save(name, x, tail=0.05):
    x = norm(st(x)); n = int(SR * tail); x[-n:] *= np.linspace(1, 0, n)[:, None]
    w = wave.open(f"public/sfx/{name}.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
def fftfilt(x, lo=0, hi=24000):
    x = st(x); n = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(n, 1 / SR)
    m = np.ones_like(f); m[f < lo] = 0; m[f > hi] = 0; return np.fft.irfft(X * m[:, None], n, axis=0)
def noise(sec): return rng.standard_normal(int(SR * sec))
def pink(sec):
    n = int(SR * sec); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1; return np.fft.irfft(X / np.sqrt(f), n)
def reverb(x, sec=1.2, wet=0.3, damp=4000):
    x = st(x); n = int(SR * sec); t = np.arange(n) / SR
    ir = np.stack([fftfilt(rng.standard_normal(n), 200, damp)[:, 0] * np.exp(-t * 6 / sec) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0))
    out = np.zeros((len(x) + n - 1, 2))
    for c in range(2): out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], len(out)) * np.fft.rfft(ir[:, c], len(out)), len(out))
    return mixl(x * (1 - wet), out * wet * 2.5)
def env(n, a, d, shape=3): t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * shape / max(d, 1e-4)); return e
def sweep_noise(sec, f0, f1, src=None):
    n = int(SR * sec); src = pink(sec) if src is None else src; out = np.zeros(n); hop = 512; win = np.hanning(hop * 2)
    for i in range(0, n - hop * 2, hop):
        k = i / n; c = f0 * (f1 / f0) ** k; seg = fftfilt(src[i:i + hop * 2] * win, c * 0.5, c * 2.0)[:, 0]; out[i:i + hop * 2] += seg
    return out
def pan(x, p):  # p: array -1..1 per sample
    x = x if x.ndim == 1 else x.mean(1); l = np.cos((p + 1) * np.pi / 4); r = np.sin((p + 1) * np.pi / 4); return np.stack([x * l, x * r], 1)
def sub_hit(sec, f0, f1, decay):
    n = int(SR * sec); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t * 18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)

# whoosh: rising then falling band, moving left -> right, soft reverb
n = int(SR * 0.7); t = np.linspace(0, 1, n); w = sweep_noise(0.7, 250, 3500) * np.sin(np.pi * t) ** 2.2
save("whoosh3", reverb(pan(w, np.linspace(-0.8, 0.8, n)), 0.6, 0.25))
n = int(SR * 0.9); t = np.linspace(0, 1, n); w = sweep_noise(0.9, 3000, 180) * np.sin(np.pi * t) ** 1.6
save("swoosh_down", reverb(pan(w, np.linspace(0.5, -0.5, n)), 0.8, 0.3))
# cinematic impact: sub drop + punch + bright transient + reverb tail
tr = fftfilt(noise(0.03) * env(int(SR * 0.03), 0.001, 0.012), 1500, 12000)[:, 0]
save("impact2", reverb(mixl(sub_hit(1.4, 140, 38, 0.45) * 0.9, sub_hit(0.3, 220, 70, 0.06) * 0.6, tr * 0.5), 1.6, 0.35, 3000))
save("boom", reverb(mixl(sub_hit(2.0, 110, 30, 0.7), fftfilt(pink(1.2) * env(int(SR * 1.2), 0.005, 0.35), 30, 500)[:, 0] * 0.8, tr * 0.3), 2.2, 0.4, 2500))
# prison bars: real metal clang + slam, pitched down (heavier) + sub + metallic reverb
m = load("metal_04"); sl = load("slam_02")
def pitch(x, k): idx = np.arange(0, len(x) - 1, k); return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
save("bars", reverb(mixl(pitch(m, 0.8) * 0.9, pitch(sl, 0.85) * 0.8, sub_hit(0.8, 120, 45, 0.25) * 0.7), 1.8, 0.35, 6000))
g = load("gong_01"); save("gong", reverb(mixl(pitch(g, 0.75), sub_hit(1.5, 90, 40, 0.6) * 0.5), 2.5, 0.35, 5000))
# desk slam: wood knock + low thump + small room
save("knock", reverb(mixl(load("wooden_01") * 0.9, sub_hit(0.5, 160, 60, 0.12) * 0.8, load("slam_04") * 0.5), 0.5, 0.2, 5000))
save("slam", reverb(mixl(load("slam_02"), sub_hit(0.5, 140, 50, 0.1) * 0.6), 0.6, 0.2))
# glass clink with a sparkle tail; paper flip with air
save("clink", reverb(load("glass_01"), 1.2, 0.35, 9000))
pp = load("paper_03"); n = int(SR * 0.5); save("paper", reverb(mixl(pp, pan(sweep_noise(0.5, 500, 4000) * np.sin(np.linspace(0, np.pi, n)) * 0.5, np.linspace(-0.5, 0.5, n))), 0.5, 0.2))
# cartoon spring "boing": FM-ish sine with wobbling, falling pitch
n = int(SR * 0.6); t = np.arange(n) / SR; f = 420 * np.exp(-t * 1.5) * (1 + 0.25 * np.sin(2 * np.pi * 18 * t) * np.exp(-t * 4)); save("boing", reverb(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.35, 2), 0.5, 0.15))
n = int(SR * 0.15); t = np.arange(n) / SR; save("pop", np.sin(2 * np.pi * np.cumsum(700 + 1800 * np.exp(-t * 60)) / SR) * env(n, 0.001, 0.05))
# paint brush: 4 bristle strokes, alternating sides, soft
x = np.zeros((int(SR * 1.6), 2))
for k in range(4):
    L = int(SR * 0.32); s0 = int(SR * (0.04 + k * 0.38)); e = np.sin(np.linspace(0, np.pi, L)) ** 2
    stroke = fftfilt(pink(0.32) * e * (1 + 0.3 * np.sin(np.linspace(0, 40, L))), 1200, 7000)[:, 0]; x[s0:s0 + L] += pan(stroke, np.full(L, -0.3 if k % 2 else 0.3))
save("brush", reverb(x, 0.4, 0.15))
# pen signature: quick strokes with a final flourish
x = np.zeros(int(SR * 1.3))
for k in range(10):
    L = int(SR * (0.07 + (k == 9) * 0.15)); s0 = int(SR * (0.02 + k * 0.11)); x[s0:s0 + L] += fftfilt(noise(L / SR) * np.hanning(L), 2000, 8000)[:, 0] * (0.7 + 0.3 * (k % 2))
save("scribble", reverb(x, 0.3, 0.1))
# tension riser: noise + rising detuned tones, stereo widening, hard end
dur = 1.6; n = int(SR * dur); t = np.arange(n) / SR; k = t / dur
tones = sum(np.sin(2 * np.pi * np.cumsum(f0 * 2 ** (k * 1.6)) / SR + ph) for f0, ph in ((110, 0), (110.8, 1), (165, 2), (220.5, 3)))
x = st(tones * 0.25 * k ** 2) + pan(sweep_noise(dur, 400, 6000) * k ** 2.5 * 0.9, np.sin(t * 9) * k)
save("riser", reverb(x, 1.0, 0.25), tail=0.01)
# ambience beds: canal water (+ distant gulls) and quiet room tone
wl = load("sfx100v2_loop_water_01"); save("water", reverb(fftfilt(wl, 80, 9000), 1.5, 0.3))
save("room", fftfilt(pink(10) * 0.2, 60, 1800) + st(fftfilt(load("sfx100v2_loop_ambient_01"), 80, 6000)[:, 0] * 0.5) if False else fftfilt(pink(10) * 0.15, 60, 1500))
bl = load("bell_01"); save("bell", reverb(pitch(bl, 0.6), 3.0, 0.5, 4000))
print("sfx lab ok", len(os.listdir("public/sfx")))
