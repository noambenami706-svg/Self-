"""Insert silent pauses into a story's narration and shift the word timings.
python3 tools/insert_gaps.py <story> <at:dur> [<at:dur> ...]   (seconds; applied to the ORIGINAL timeline)
Keeps voice_raw.mp3 / voice_raw.words.json as the untouched source."""
import json, os, shutil, subprocess, sys
st = sys.argv[1]; d = f"public/{st}"
if not os.path.exists(f"{d}/voice_raw.mp3"): shutil.copy(f"{d}/voice.mp3", f"{d}/voice_raw.mp3"); shutil.copy(f"{d}/voice.words.json", f"{d}/voice_raw.words.json")
gaps = sorted((float(a), float(b)) for a, b in (x.split(":") for x in sys.argv[2:]))
words = json.load(open(f"{d}/voice_raw.words.json"))
parts, prev, filt = [], 0.0, []
for i, (at, g) in enumerate(gaps):
    filt.append(f"[0:a]atrim={prev}:{at},asetpts=PTS-STARTPTS[s{i}];aevalsrc=0:d={g}:s=44100:c=stereo[z{i}]"); parts += [f"[s{i}]", f"[z{i}]"]; prev = at
filt.append(f"[0:a]atrim={prev},asetpts=PTS-STARTPTS[s{len(gaps)}]"); parts.append(f"[s{len(gaps)}]")
fc = ";".join(filt) + ";" + "".join(parts) + f"concat=n={len(parts)}:v=0:a=1[o]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{d}/voice_raw.mp3", "-filter_complex", fc, "-map", "[o]", "-ac", "2", "-b:a", "192k", f"{d}/voice.mp3"], check=True)
shift = lambda t: t + sum(g for at, g in gaps if t >= at)
json.dump([[shift(a), shift(b), w] for a, b, w in words], open(f"{d}/voice.words.json", "w"))
print("ok", gaps)
