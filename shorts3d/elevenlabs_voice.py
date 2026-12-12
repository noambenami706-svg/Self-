"""Generate the narrator voice with ElevenLabs + per-word timings for the captions.
Usage: python3 elevenlabs_voice.py <story_id> [voice_id]
Reads scripts/<story_id>.txt, writes public/<story_id>/voice.mp3 and voice.words.json.
The API key is injected by the session's network proxy (no env var needed); outside the
cloud sandbox set ELEVENLABS_API_KEY.
"""
import base64, json, os, sys, urllib.request

story = sys.argv[1]
voice = sys.argv[2] if len(sys.argv) > 2 else "nPczCjzI2devNBz1zQrb"  # "Brian": warm, deep storyteller
script = sys.argv[3] if len(sys.argv) > 3 else story
text = open(f"scripts/{script}.txt").read().strip()
MODEL = os.environ.get("TTS_MODEL", "eleven_multilingual_v2")
body = json.dumps({
    "text": text,
    "model_id": MODEL,
    "voice_settings": ({"stability": float(os.environ.get("TTS_STAB", "0.0")), "similarity_boost": 0.8, "use_speaker_boost": True} if MODEL == "eleven_v3" else
                       {"stability": 0.38, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True, "speed": 1.08}),
}).encode()
req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
    data=body, headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")})
ctx = None
if os.path.exists("/root/.ccr/ca-bundle.crt"):
    import ssl; ctx = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
res = json.load(urllib.request.urlopen(req, context=ctx, timeout=180))
out = f"public/{story}"; os.makedirs(out, exist_ok=True)
open(f"{out}/voice.mp3", "wb").write(base64.b64decode(res["audio_base64"]))

# characters -> words  [start, end, word]
al = res["alignment"]; chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
words, cur, s0, e0 = [], "", None, None
inside = False
for c, a, b in zip(chars, st, en):
    if c == "[": inside = True; continue
    if c == "]": inside = False; continue
    if inside: continue
    if c.isspace():
        if cur: words.append([s0, e0, cur])
        cur, s0 = "", None
    else:
        if s0 is None: s0 = a
        cur += c; e0 = b
if cur: words.append([s0, e0, cur])
json.dump(words, open(f"{out}/voice.words.json", "w"))
print(f"{story}: {len(words)} words, {words[-1][1]:.1f}s")
