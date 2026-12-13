import subprocess, re, sys, numpy as np, wave
src, dst, cap = sys.argv[1], sys.argv[2], float(sys.argv[3])
SR = 44100
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",src,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout, np.float32).copy()
log = subprocess.run(["ffmpeg","-i",src,"-af","silencedetect=noise=-40dB:d=0.25","-f","null","-"],capture_output=True,text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", log)]; en = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]
keep, cur, cut = [], 0.0, 0.0
for a, b in zip(st, en):
    if a < 0.05: continue
    if b - a > cap:
        mid = (a + b) / 2; keep.append((cur, mid - cap / 2)); cur = mid + cap / 2; cut += (b - a) - cap
keep.append((cur, len(x) / SR))
f = int(0.012 * SR); parts = []
for a, b in keep:
    y = x[int(a*SR):int(b*SR)].copy(); y[:f] *= np.linspace(0,1,f); y[-f:] *= np.linspace(1,0,f); parts.append(y)
y = np.concatenate(parts)
with wave.open(dst, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes())
print(f"cut {cut:.1f}s -> {len(y)/SR:.1f}s")
