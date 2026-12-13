"""Placeholder narration timings so shots can be built before the real voice exists.
Usage: python3 tools/fake_words.py <script_name> <story_id> [words_per_sec]
Writes public/<story>/voice.words.json, voice.segments.json and a SILENT voice.mp3 of the same length.
Replace with tools/compose_voice.py once the real take is recorded (cues are text, so shots re-time themselves).
"""
import json, os, re, subprocess, sys
script, story = sys.argv[1], sys.argv[2]; wps = float(sys.argv[3]) if len(sys.argv) > 3 else 3.6
out = f"public/{story}"; os.makedirs(out, exist_ok=True)
lines = [[x.strip() for x in l.split(":", 1)] for l in open(f"scripts/{script}.txt").read().strip().splitlines() if l.strip()]
t, words, segs = 0.0, [], []
for spk, text in lines:
    text = re.sub(r"\[[^\]]*\]\s*", "", text); s0 = t
    ws = text.split(); avg = sum(len(w) for w in ws) / len(ws)
    for w in ws:
        d = (1 / wps) * (0.55 + 0.45 * len(w) / avg)
        words.append([round(t, 3), round(t + d, 3), w]); t += d
        if w.endswith("..."): t += 0.35
        elif re.search(r"[.!?:]$", w): t += 0.18
        elif w.endswith(","): t += 0.08
    segs.append({"spk": spk, "start": round(s0, 3), "end": round(t, 3), "text": text}); t += 0.12
json.dump(words, open(f"{out}/voice.words.json", "w")); json.dump(segs, open(f"{out}/voice.segments.json", "w"), indent=1)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-t", f"{t + 0.5:.2f}", "-i", "anullsrc=r=44100:cl=mono", "-c:a", "libmp3lame", f"{out}/voice.mp3"], check=True)
print(f"{story}: {len(words)} words, {t:.1f}s (placeholder)")
