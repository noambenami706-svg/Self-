"""Compose a narration track from ONE continuous narrator take + separate character lines.
Usage: python3 tools/compose_voice.py <script_name> <story_id> <narrator.mp3> <narrator.words.json> <dialog_dir> [tempo]
- narrator words.json: [[s,e,word],...] from tools/asr.py (Whisper word timings).
- dialog_dir holds one wav per character line, named NN_SPK.wav in script order of character lines (NN = script line index),
  each with NN_SPK.words.json next to it.
Pauses are shortened only inside silences (cut in the middle of the gap, 12 ms fades), never inside a word.
Captions use the script's own words (mapped onto the ASR timings), so spelling matches the script.
"""
import difflib, glob, json, os, re, subprocess, sys

script, story, narr, narr_words, ddir = sys.argv[1:6]
tempo = float(sys.argv[6]) if len(sys.argv) > 6 else 1.0
SR = 44100
out = f"public/{story}"; os.makedirs(out, exist_ok=True)
lines = [[x.strip() for x in l.split(":", 1)] for l in open(f"scripts/{script}.txt").read().strip().splitlines() if l.strip()]
SKIP = {int(i) for i in os.environ.get("SKIPLINES", "").split(",") if i}
clean = lambda t: re.sub(r"\[[^\]]*\]\s*", "", t).strip()
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower().replace("ö", "o"))

def toks(t): return t.split()
def align(script_tokens, asr):  # map each script token to an asr [s,e]
    a = [norm(w) for w in script_tokens]; b = [norm(w[2]) for w in asr]
    res = [None] * len(a)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1): res[i1 + k] = asr[j1 + k][:2]
        elif j2 > j1:  # replace / merged tokens: spread the asr span over the script tokens
            s, e = asr[j1][0], asr[j2 - 1][1]
            for k in range(i2 - i1): res[i1 + k] = [s + (e - s) * k / (i2 - i1), s + (e - s) * (k + 1) / (i2 - i1)]
    for k in range(len(res)):  # fill holes from neighbours
        if res[k] is None: p = res[k - 1] if k else [0, 0]; res[k] = [p[1], p[1] + 0.05]
    return res

def pcm(f):
    return subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
import numpy as np
def load(f): return np.frombuffer(pcm(f), np.float32).copy()

# ---- narrator: script tokens with line ids
DROP = [d for d in os.environ.get("DROP", "").split("|") if d]
ntoks, nline, nkeep = [], [], []
for li, (spk, t) in enumerate(lines):
    if spk == "N":
        ct = clean(t); dropped = set()
        for d in DROP:
            i = ct.find(d)
            if i >= 0:
                a = len(ct[:i].split()); dropped |= set(range(a, a + len(d.split())))
        for k, w in enumerate(toks(ct)): ntoks.append(w); nline.append(li); nkeep.append(k not in dropped)
asr = json.load(open(narr_words)); tim = align(ntoks, asr)
x = load(narr)
# keep intervals: shorten each gap between words
keep, cur = [], 0.0
K = [k for k in range(len(ntoks)) if nkeep[k]]
cur = max(0.0, tim[K[0]][0] - 0.05)
for k, j in zip(K, K[1:]):
    if nline[k] != nline[j]:  # line boundary: cut fully, gaps are added explicitly below
        keep.append((cur, tim[k][1] + 0.08)); cur = tim[j][0] - 0.05
    elif j != k + 1:  # dropped words in between
        keep.append((cur, tim[k][1] + 0.08)); cur = tim[j][0] - 0.06
keep.append((cur, min(len(x) / SR, tim[K[-1]][1] + 0.25)))
# build narrator pieces per line, remembering new word times
fade = int(0.012 * SR)
def piece(a, b):
    y = x[int(a * SR):int(b * SR)].copy()
    if len(y) > 2 * fade: y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
    return y
def remap(t):
    acc = 0.0
    for a, b in keep:
        if t <= b: return acc + max(0.0, t - a)
        acc += b - a
    return acc
nar = np.concatenate([piece(a, b) for a, b in keep])
# per narrator line: [start,end] in edited narrator time
lspan = {}
for k, li in enumerate(nline):
    if not nkeep[k]: continue
    s, e = remap(tim[k][0]), remap(tim[k][1])
    lspan.setdefault(li, [s, e]); lspan[li][1] = e
# ---- tempo on narrator (whole take at once keeps it smooth)
tmp = f"{out}/_nar.wav"; tmp2 = f"{out}/_nar_t.wav"
import wave
def wwav(f, y):
    with wave.open(f, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
wwav(tmp, nar)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"atempo={tempo}", tmp2], check=True)
nar = load(tmp2); os.remove(tmp); os.remove(tmp2)
ts = lambda t: t / tempo
# ---- assemble: narrator lines in order, dialog clips between them
GAP_SWITCH, GAP_LINE = float(os.environ.get("GAPS", "0.2")), float(os.environ.get("GAPL", "0.14"))
outbuf, words, segs, t = [], [], [], 0.0
prev = None
for li, (spk, text) in enumerate(lines):
    if li in SKIP: continue
    if prev is not None: t += GAP_SWITCH if prev != spk else GAP_LINE
    if spk == "N":
        s0, e0 = ts(lspan[li][0]) - 0.04, ts(lspan[li][1]) + 0.1
        seg = nar[int(max(0, s0) * SR):int(e0 * SR)].copy()
        if len(seg) > 2 * fade: seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        for k, l2 in enumerate(nline):
            if l2 == li and nkeep[k]: words.append([round(t + ts(remap(tim[k][0])) - s0, 3), round(t + ts(remap(tim[k][1])) - s0, 3), ntoks[k]])
    else:
        f = glob.glob(f"{ddir}/{li:02d}_{spk}.wav")[0]; seg = load(f); dt = float(os.environ.get("DTEMPO", "1"))
        dw = json.load(open(f.replace(".wav", ".words.json")))
        if dt != 1:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-af", f"atempo={dt}", f"{out}/_d.wav"], check=True); seg = load(f"{out}/_d.wav"); os.remove(f"{out}/_d.wav")
            dw = [[a / dt, b / dt, w] for a, b, w in dw]
        for (s, e), w in zip(align(toks(clean(text)), dw), toks(clean(text))): words.append([round(t + s, 3), round(t + e, 3), w])
    outbuf.append((t, seg)); d = len(seg) / SR
    segs.append({"spk": spk, "start": round(t, 3), "end": round(t + d, 3), "text": " ".join(w for w in [clean(text)] for d in [0])}); t += d; prev = spk
mix = np.zeros(int((t + 0.3) * SR), np.float32)
for st, seg in outbuf: i = int(st * SR); mix[i:i + len(seg)] += seg
wwav(f"{out}/voice.wav", mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{out}/voice.wav", "-c:a", "libmp3lame", "-b:a", "192k", f"{out}/voice.mp3"], check=True); os.remove(f"{out}/voice.wav")
json.dump(words, open(f"{out}/voice.words.json", "w")); json.dump(segs, open(f"{out}/voice.segments.json", "w"), indent=1)
print(f"{story}: {len(words)} words, {t:.1f}s")
