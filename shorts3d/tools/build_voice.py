"""Build a multi-voice narration track (narrator + characters) with word timings.
Usage: python3 tools/build_voice.py <script_name> <story_id>
Script lines look like  `SPK: [tag] text`. Each line becomes one ElevenLabs v3 request (with timestamps),
then lines are joined with short gaps. Writes public/<story>/voice.mp3, voice.words.json ([s,e,word])
and voice.segments.json ([{spk, start, end, text}]) so shots can cut on speaker changes.
Lines already generated are cached in public/<story>/seg/ (delete a file to regenerate it).
"""
import base64, json, os, re, ssl, subprocess, sys, time, urllib.request, urllib.error

VOICES = {  # speaker -> (voice id, tempo)
    "N": ("iP95p4xoKVk53GoZ742B", 1.09),       # Chris: casual, charismatic storyteller
    "CRITIC": ("JBFqnCBsd6RMkjVDRZzb", 1.05),  # George: posh British
    "EXPERT": ("IKne3meq5aSn9XLyUdCD", 1.0),   # Charlie
    "GORING": ("pNInz6obpgDQGcFmaJgB", 1.0),   # Adam: deep
    "INTERRO": ("nPczCjzI2devNBz1zQrb", 1.05), # Brian: deep, stern
    "HAN": ("cjVigY5qzO86Huf0OWal", 1.0),      # Eric: smooth
    "GUARD": ("bIHbv24MWmeRgasZH58o", 1.08),   # Will
}
GAP_SAME, GAP_SWITCH = 0.1, 0.18
script, story = sys.argv[1], sys.argv[2]
out = f"public/{story}"; seg = f"{out}/seg"; os.makedirs(seg, exist_ok=True)
ctx = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt") if os.path.exists("/root/.ccr/ca-bundle.crt") else None
lines = [l.split(":", 1) for l in open(f"scripts/{script}.txt").read().strip().splitlines() if l.strip()]

def tts(voice, text):
    body = json.dumps({"text": text, "model_id": "eleven_v3", "voice_settings": {"stability": 0.0, "similarity_boost": 0.8, "use_speaker_boost": True}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128", data=body,
        headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")})
    for k in range(5):
        try: return json.load(urllib.request.urlopen(req, context=ctx, timeout=180))
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == 4: raise
            time.sleep(6 * (k + 1))

def words_of(al):
    ws, cur, s0, e0, inside = [], "", None, None, False
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if c == "[": inside = True; continue
        if c == "]": inside = False; continue
        if inside: continue
        if c.isspace():
            if cur: ws.append([s0, e0, cur])
            cur, s0 = "", None
        else:
            if s0 is None: s0 = a
            cur += c; e0 = b
    if cur: ws.append([s0, e0, cur])
    return ws

def dur(f): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)

t, words, segs, parts, prev = 0.0, [], [], [], None
for i, (spk, text) in enumerate(lines):
    spk, text = spk.strip(), text.strip(); voice, tempo = VOICES[spk]
    raw, js, wav = f"{seg}/{i:02d}_{spk}.mp3", f"{seg}/{i:02d}_{spk}.json", f"{seg}/{i:02d}_{spk}.wav"
    if not os.path.exists(js) or json.load(open(js)).get("text") != text:
        r = tts(voice, text); open(raw, "wb").write(base64.b64decode(r["audio_base64"]))
        json.dump({"text": text, "words": words_of(r["alignment"])}, open(js, "w")); print("gen", i, spk)
    ws = json.load(open(js))["words"]
    # keep only speech: trim the ends and cap long pauses inside the line at MAXP seconds, then speed up
    MAXP = 0.38
    keep = [[max(0, ws[0][0] - 0.05), None]]
    for k in range(len(ws) - 1):
        if ws[k + 1][0] - ws[k][1] > MAXP:
            keep[-1][1] = ws[k][1] + MAXP / 2; keep.append([ws[k + 1][0] - MAXP / 2, None])
    keep[-1][1] = ws[-1][1] + 0.12
    def remap(x):  # time in raw file -> time in output line
        acc = 0.0
        for a, b in keep:
            if x <= b: return (acc + max(0, x - a)) / tempo
            acc += b - a
        return acc / tempo
    fc = ";".join(f"[0]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[k{j}]" for j, (a, b) in enumerate(keep))
    fc += ";" + "".join(f"[k{j}]" for j in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,atempo={tempo}[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-filter_complex", fc, "-map", "[o]", "-ar", "44100", "-ac", "1", wav], check=True)
    if prev is not None: t += GAP_SAME if prev == spk else GAP_SWITCH
    for s_, e_, w in ws: words.append([round(t + remap(s_), 3), round(t + remap(e_), 3), w])
    d = dur(wav); segs.append({"spk": spk, "start": round(t, 3), "end": round(t + d, 3), "text": re.sub(r"\[[^\]]*\]\s*", "", text)})
    parts.append((wav, t)); t += d; prev = spk

# mix all parts at their offsets
inputs, filt = [], []
for k, (w, off) in enumerate(parts):
    inputs += ["-i", w]; filt.append(f"[{k}]adelay={int(off * 1000)}:all=1[a{k}]")
filt.append("".join(f"[a{k}]" for k in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0[o]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "192k", f"{out}/voice.mp3"], check=True)
json.dump(words, open(f"{out}/voice.words.json", "w")); json.dump(segs, open(f"{out}/voice.segments.json", "w"), indent=1)
print(f"{story}: {len(words)} words, {t:.1f}s")
