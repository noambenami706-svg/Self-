"""One continuous multi-voice take with ElevenLabs text-to-dialogue (no splicing, no cuts).
Usage: python3 tools/build_dialogue.py <script_name> <story_id> [narrator_voice_id]
Script lines: `SPK: [tag] text`. Writes public/<story>/voice.mp3, voice.words.json ([s,e,word]), voice.segments.json.
"""
import base64, json, os, re, ssl, sys, time, urllib.request, urllib.error
VOICES = {"N": "CwhRBWXzGAHq8TQ4Fs17", "CRITIC": "JBFqnCBsd6RMkjVDRZzb", "EXPERT": "IKne3meq5aSn9XLyUdCD", "GORING": "pNInz6obpgDQGcFmaJgB",
          "INTERRO": "nPczCjzI2devNBz1zQrb", "HAN": "cjVigY5qzO86Huf0OWal", "GUARD": "bIHbv24MWmeRgasZH58o"}
script, story = sys.argv[1], sys.argv[2]
if len(sys.argv) > 3: VOICES["N"] = sys.argv[3]
lines = [[x.strip() for x in l.split(":", 1)] for l in open(f"scripts/{script}.txt").read().strip().splitlines() if l.strip()]
body = {"model_id": "eleven_v3", "settings": {"stability": 0.5}, "inputs": [{"text": t, "voice_id": VOICES[s]} for s, t in lines]}
ctx = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt") if os.path.exists("/root/.ccr/ca-bundle.crt") else None
req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128", data=json.dumps(body).encode(),
    headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")})
for k in range(4):
    try: r = json.load(urllib.request.urlopen(req, context=ctx, timeout=600)); break
    except urllib.error.HTTPError as e:
        msg = e.read()[:300]
        if e.code != 429 or k == 3: print(e.code, msg); sys.exit(1)
        time.sleep(10)
out = f"public/{story}"; os.makedirs(out, exist_ok=True)
open(f"{out}/voice.mp3", "wb").write(base64.b64decode(r["audio_base64"]))
al = r["alignment"]; words, cur, s0, e0, inside = [], "", None, None, False
for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
    if c == "[": inside = True; continue
    if c == "]": inside = False; continue
    if inside: continue
    if c.isspace():
        if cur: words.append([round(s0, 3), round(e0, 3), cur])
        cur, s0 = "", None
    else:
        if s0 is None: s0 = a
        cur += c; e0 = b
if cur: words.append([round(s0, 3), round(e0, 3), cur])
segs = [{"spk": lines[v["dialogue_input_index"]][0], "start": round(v["start_time_seconds"], 3), "end": round(v["end_time_seconds"], 3),
         "text": re.sub(r"\[[^\]]*\]\s*", "", lines[v["dialogue_input_index"]][1])} for v in r["voice_segments"]]
json.dump(words, open(f"{out}/voice.words.json", "w")); json.dump(segs, open(f"{out}/voice.segments.json", "w"), indent=1)
print(f"{story}: {len(words)} words, {words[-1][1]:.1f}s")
