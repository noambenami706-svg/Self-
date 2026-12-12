"""Per-word voice-over-background ratio (dB) of a story mix. Needs STEM=bed and STEM=talk mixes.
python3 tools/voice_check.py <story> <bed.mix.wav> <full.mix.wav>"""
import subprocess, sys, json, numpy as np
st, bedf, fullf = sys.argv[1:4]
rd = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout, np.float32)
bed, full = rd(bedf), rd(fullf); n = min(len(bed), len(full)); talk = full[:n] - bed[:n]; res = []
for a, b, w in json.load(open(f"public/{st}/voice.words.json")):
    i, j = int(a * 16000), int(b * 16000)
    if j - i < 800: continue
    v = np.sqrt(np.mean(talk[i:j] ** 2)) + 1e-9; s = np.sqrt(np.mean(bed[i:j] ** 2)) + 1e-9; res.append((round(float(20 * np.log10(v / s)), 1), w, round(a, 2)))
res.sort(); print("median voice-over-background:", np.median([r[0] for r in res]), "dB | worst:", res[:8])
