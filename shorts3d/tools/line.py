"""One short character line with ElevenLabs: python3 tools/line.py <out.mp3> <voice_id> "<text>" [stability] [style]"""
import json, os, sys, ssl, urllib.request
out, voice, text = sys.argv[1:4]
stab = float(sys.argv[4]) if len(sys.argv) > 4 else 0.3; style = float(sys.argv[5]) if len(sys.argv) > 5 else 0.7
model = os.environ.get("TTS_MODEL", "eleven_multilingual_v2")
vs = {"stability": 0.0 if stab < 0.25 else 0.5, "similarity_boost": 0.8} if model == "eleven_v3" else {"stability": stab, "similarity_boost": 0.8, "style": style, "use_speaker_boost": True}
body = json.dumps({"text": text, "model_id": model, "voice_settings": vs}).encode()
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128", data=body,
  headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")})
ctx = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt") if os.path.exists("/root/.ccr/ca-bundle.crt") else None
os.makedirs(os.path.dirname(out) or ".", exist_ok=True); open(out, "wb").write(urllib.request.urlopen(req, context=ctx, timeout=120).read()); print("ok", out)
