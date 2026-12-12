"""Quiet Genius shorts engine: 2D round-head characters + layered scenes,
one-word pop captions driven by TTS word timings, music bed + whooshes.
Usage: python3 engine.py <story_module> <workdir>   (story module defines SHOTS, VOICE)
"""
import math, random, json, sys, os, subprocess, importlib.util, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
if not os.path.exists(FONT):
    FONT = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
CAPF = ImageFont.truetype(FONT, 104)
SMALLF = ImageFont.truetype(FONT, 56)
INK = (20, 20, 24)

def lerp(a, b, t): return a + (b - a) * t
def mix(c1, c2, t): return tuple(int(lerp(a, b, t)) for a, b in zip(c1, c2))
def ease(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- backgrounds
def sky(d, top, bot, y1=H):
    for y in range(0, y1, 8):
        d.rectangle([0, y, W, y + 8], fill=mix(top, bot, y / max(1, y1)))

def clouds(d, seed, t=0, y0=150, n=5, col=(255, 255, 255)):
    r = random.Random(seed)
    for i in range(n):
        x = (r.uniform(-200, W + 200) + t * r.uniform(8, 25)) % (W + 400) - 200
        y = y0 + r.uniform(0, 380); s = r.uniform(0.7, 1.4)
        for dx, dy, rr in [(-70, 10, 55), (0, -15, 75), (75, 8, 58), (30, 25, 50)]:
            d.ellipse([x + dx * s - rr * s, y + dy * s - rr * s, x + dx * s + rr * s, y + dy * s + rr * s], fill=col)

def sea(d, y0, t, col1=(30, 110, 200), col2=(10, 50, 130), wave=(120, 190, 245)):
    for y in range(y0, H, 8):
        d.rectangle([0, y, W, y + 8], fill=mix(col1, col2, (y - y0) / (H - y0)))
    r = random.Random(3)
    for i in range(26):
        yy = y0 + 20 + (i ** 1.5) * 9
        xx = (r.uniform(0, W) + t * 40 * (1 + i / 10)) % (W + 200) - 100
        w = 40 + i * 4
        d.arc([xx - w, yy - 10, xx + w, yy + 10], 200, 340, fill=wave, width=4)

def ground(d, y0, col1, col2):
    for y in range(y0, H, 8):
        d.rectangle([0, y, W, y + 8], fill=mix(col1, col2, (y - y0) / (H - y0)))

def sun(d, x, y, r=70, col=(255, 236, 160)):
    d.ellipse([x - r * 1.6, y - r * 1.6, x + r * 1.6, y + r * 1.6], fill=mix(col, (255, 255, 255), .5))
    d.ellipse([x - r, y - r, x + r, y + r], fill=col)

def shadow(img, x, y, w, h=None, a=90):
    """soft drop shadow ellipse (the channel uses soft contact shadows)"""
    h = h or w * 0.22
    sh = Image.new("L", (int(w * 2 + 40), int(h * 2 + 40)), 0)
    ImageDraw.Draw(sh).ellipse([20, 20, 20 + w * 2, 20 + h * 2], fill=a)
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    img.paste((0, 0, 0), (int(x - w - 20), int(y - h - 20)), sh)

# ---------------------------------------------------------------- character
def character(img, x, y, s=1.0, shirt=(60, 160, 120), hat=None, expr="neutral", t=0,
              walk=0.0, arms="down", red=0.0, look=0, legs_sync=None, mustache=False):
    """Round white head, thick black outline, short torso, stick limbs. y = feet."""
    d = ImageDraw.Draw(img)
    lw = max(3, int(7 * s))
    shadow(img, x, y, 70 * s, 14 * s, 80)
    hip = (x, y - 120 * s)
    ph = legs_sync if legs_sync is not None else t * 9
    sw = math.sin(ph) * 28 * s * walk
    for side, o in ((-1, sw), (1, -sw)):
        d.line([hip, (x + side * 18 * s + o, y)], fill=INK, width=lw)
        d.line([(x + side * 18 * s + o, y), (x + side * 18 * s + o + 16 * s * (1 if look >= 0 else -1), y)], fill=INK, width=lw)
    tb = [x - 42 * s, y - 230 * s, x + 42 * s, y - 112 * s]
    d.rounded_rectangle(tb, radius=int(26 * s), fill=shirt, outline=INK, width=lw)
    sh_y = y - 205 * s
    if arms == "up":
        for side in (-1, 1): d.line([(x + side * 40 * s, sh_y), (x + side * 95 * s, sh_y - 95 * s + math.sin(t * 14) * 10 * s)], fill=INK, width=lw)
    elif arms == "point":
        d.line([(x - 40 * s, sh_y), (x - 60 * s, y - 120 * s)], fill=INK, width=lw)
        d.line([(x + 40 * s * (1 if look >= 0 else -1), sh_y), (x + 140 * s * (1 if look >= 0 else -1), sh_y - 30 * s)], fill=INK, width=lw)
    elif arms == "cross":
        d.line([(x - 40 * s, sh_y + 10 * s), (x + 30 * s, sh_y + 35 * s)], fill=INK, width=lw)
        d.line([(x + 40 * s, sh_y + 10 * s), (x - 30 * s, sh_y + 35 * s)], fill=INK, width=lw)
    elif arms == "shake":
        for side in (-1, 1): d.line([(x + side * 40 * s, sh_y), (x + side * 85 * s, sh_y - 40 * s + math.sin(t * 30 + side) * 25 * s)], fill=INK, width=lw)
    elif arms == "salute":
        d.line([(x - 40 * s, sh_y), (x - 60 * s, y - 120 * s)], fill=INK, width=lw)
        d.line([(x + 40 * s, sh_y), (x + 60 * s, y - 330 * s)], fill=INK, width=lw)
    else:
        for side in (-1, 1): d.line([(x + side * 40 * s, sh_y), (x + side * 62 * s, y - 118 * s + math.sin(ph) * 14 * s * walk * side)], fill=INK, width=lw)
    # head
    hr = 78 * s; hx, hy = x, y - 300 * s
    face = mix((255, 255, 255), (235, 60, 60), red)
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr * 0.98], fill=face, outline=INK, width=lw)
    ex = 26 * s; ey = hy - 4 * s; lx = look * 10 * s
    if expr == "shock":
        for side in (-1, 1):
            d.ellipse([hx + side * ex - 16 * s + lx, ey - 18 * s, hx + side * ex + 16 * s + lx, ey + 18 * s], fill="white", outline=INK, width=max(2, lw - 2))
            d.ellipse([hx + side * ex - 5 * s + lx, ey - 5 * s, hx + side * ex + 5 * s + lx, ey + 5 * s], fill=INK)
        d.ellipse([hx - 14 * s, hy + 34 * s, hx + 14 * s, hy + 60 * s], fill=INK)
    else:
        for side in (-1, 1):
            if expr == "smug":
                d.line([(hx + side * ex - 13 * s + lx, ey), (hx + side * ex + 13 * s + lx, ey)], fill=INK, width=lw)
                d.chord([hx + side * ex - 12 * s + lx, ey - 2 * s, hx + side * ex + 12 * s + lx, ey + 12 * s], 0, 180, fill=INK)
            elif expr == "happy":
                d.arc([hx + side * ex - 12 * s + lx, ey - 8 * s, hx + side * ex + 12 * s + lx, ey + 10 * s], 200, 340, fill=INK, width=lw)
            else:
                d.ellipse([hx + side * ex - 7 * s + lx, ey - 9 * s, hx + side * ex + 7 * s + lx, ey + 9 * s], fill=INK)
            if expr == "angry":
                d.line([(hx + side * 44 * s, ey - 30 * s), (hx + side * 10 * s, ey - 16 * s)], fill=INK, width=lw)
        if expr == "smug":
            d.arc([hx - 30 * s, hy + 20 * s, hx + 26 * s, hy + 52 * s], 10, 120, fill=INK, width=lw)
        elif expr == "happy" or expr == "laugh":
            d.chord([hx - 32 * s, hy + 18 * s, hx + 32 * s, hy + 62 * s], 0, 180, fill=INK)
        elif expr == "angry":
            d.rounded_rectangle([hx - 30 * s, hy + 30 * s, hx + 30 * s, hy + 54 * s + abs(math.sin(t * 20)) * 14 * s], radius=int(8 * s), fill=INK)
        else:
            d.line([(hx - 16 * s, hy + 40 * s), (hx + 16 * s, hy + 40 * s)], fill=INK, width=lw)
    if mustache:
        d.chord([hx - 36 * s, hy + 12 * s, hx, hy + 36 * s], 180, 360, fill=INK)
        d.chord([hx, hy + 12 * s, hx + 36 * s, hy + 36 * s], 180, 360, fill=INK)
    # hats
    top = hy - hr
    if hat == "captain":
        d.rounded_rectangle([hx - 82 * s, top - 6 * s, hx + 82 * s, top + 36 * s], radius=int(18 * s), fill=(250, 250, 250), outline=INK, width=lw)
        d.rectangle([hx - 70 * s, top + 30 * s, hx + 70 * s, top + 48 * s], fill=(25, 35, 70), outline=INK, width=max(2, lw - 3))
        d.chord([hx - 60 * s, top + 36 * s, hx + 70 * s, top + 70 * s], 0, 180, fill=INK)
        d.ellipse([hx - 12 * s, top + 8 * s, hx + 12 * s, top + 28 * s], fill=(240, 190, 40))
    elif hat == "beret":
        d.chord([hx - 85 * s, top - 30 * s, hx + 75 * s, top + 60 * s], 180, 360, fill=(200, 40, 50), outline=INK, width=lw)
    elif hat == "sailor":
        d.chord([hx - 70 * s, top - 18 * s, hx + 70 * s, top + 50 * s], 180, 360, fill="white", outline=INK, width=lw)
        d.rectangle([hx - 70 * s, top + 14 * s, hx + 70 * s, top + 26 * s], fill=(30, 50, 110))
    elif hat == "subcap":
        d.chord([hx - 80 * s, top - 20 * s, hx + 80 * s, top + 60 * s], 180, 360, fill=(70, 70, 75), outline=INK, width=lw)
        d.chord([hx - 20 * s, top + 10 * s, hx + 95 * s, top + 45 * s], 0, 180, fill=INK)
    elif hat in ("shako", "shako_blue"):
        c = (180, 30, 40) if hat == "shako" else (30, 60, 140)
        d.polygon([(hx - 52 * s, top + 22 * s), (hx + 52 * s, top + 22 * s), (hx + 60 * s, top - 90 * s), (hx - 60 * s, top - 90 * s)], fill=c, outline=INK)
        d.rectangle([hx - 54 * s, top + 4 * s, hx + 54 * s, top + 22 * s], fill=INK)
        d.ellipse([hx - 10 * s, top - 125 * s, hx + 10 * s, top - 85 * s], fill="white", outline=INK)
        d.ellipse([hx - 12 * s, top - 50 * s, hx + 12 * s, top - 26 * s], fill=(240, 200, 60))
    elif hat == "bicorne":
        d.chord([hx - 110 * s, top - 60 * s, hx + 110 * s, top + 50 * s], 180, 360, fill=INK)
        d.ellipse([hx - 12 * s, top - 40 * s, hx + 12 * s, top - 16 * s], fill=(240, 200, 60))
    elif hat == "tophat":
        d.rectangle([hx - 50 * s, top - 120 * s, hx + 50 * s, top + 10 * s], fill=INK)
        d.rectangle([hx - 50 * s, top - 30 * s, hx + 50 * s, top - 12 * s], fill=(160, 30, 40))
        d.rounded_rectangle([hx - 90 * s, top, hx + 90 * s, top + 22 * s], radius=int(10 * s), fill=INK)
    elif hat == "bowler":
        d.chord([hx - 62 * s, top - 60 * s, hx + 62 * s, top + 50 * s], 180, 360, fill=(90, 60, 40), outline=INK, width=lw)
        d.rounded_rectangle([hx - 88 * s, top - 6 * s, hx + 88 * s, top + 14 * s], radius=int(9 * s), fill=(90, 60, 40), outline=INK, width=max(2, lw - 3))
    elif hat == "bun":
        d.ellipse([hx - 40 * s, top - 70 * s, hx + 40 * s, top + 4 * s], fill=(120, 70, 40), outline=INK, width=lw)
        d.chord([hx - hr, hy - hr, hx + hr, hy + hr * .5], 180, 360, fill=(120, 70, 40), outline=INK, width=lw)
    elif hat == "beanie":
        d.chord([hx - 80 * s, top - 30 * s, hx + 80 * s, top + 80 * s], 180, 360, fill=(30, 30, 35), outline=INK, width=lw)
        d.rectangle([hx - 80 * s, top + 14 * s, hx + 80 * s, top + 30 * s], fill=(50, 50, 55), outline=INK, width=max(2, lw - 3))
    elif hat == "straw":
        d.ellipse([hx - 125 * s, top - 2 * s, hx + 125 * s, top + 36 * s], fill=(230, 200, 110), outline=INK, width=lw)
        d.chord([hx - 62 * s, top - 55 * s, hx + 62 * s, top + 40 * s], 180, 360, fill=(230, 200, 110), outline=INK, width=lw)
        d.rectangle([hx - 60 * s, top + 2 * s, hx + 60 * s, top + 14 * s], fill=(180, 40, 40))
    elif hat == "crown":
        d.polygon([(hx - 60 * s, top + 15 * s), (hx - 60 * s, top - 50 * s), (hx - 30 * s, top - 15 * s), (hx, top - 60 * s),
                   (hx + 30 * s, top - 15 * s), (hx + 60 * s, top - 50 * s), (hx + 60 * s, top + 15 * s)], fill=(245, 200, 40), outline=INK)

# ---------------------------------------------------------------- fx
def explosion(d, x, y, r, t):
    k = ease(t * 3)
    for rr, c in [(1.0, (255, 120, 30)), (0.75, (255, 190, 60)), (0.45, (255, 245, 200))]:
        R = r * rr * (0.4 + k)
        pts = [(x + math.cos(a) * R * (1 + 0.25 * math.sin(a * 7 + t * 9)), y + math.sin(a) * R * (1 + 0.25 * math.sin(a * 5))) for a in np.linspace(0, 2 * math.pi, 22)]
        d.polygon(pts, fill=c)

def speedlines(d, t, col=(255, 255, 255)):
    r = random.Random(int(t * 30))
    for i in range(40):
        a = r.uniform(0, 2 * math.pi); r0 = r.uniform(550, 700)
        d.line([(W / 2 + math.cos(a) * r0, H / 2 + math.sin(a) * r0), (W / 2 + math.cos(a) * 1400, H / 2 + math.sin(a) * 1400)], fill=col, width=r.randint(3, 9))

def label(d, x, y, text, col=(255, 230, 60)):
    d.text((x, y), text, font=SMALLF, fill=col, anchor="mm", stroke_width=6, stroke_fill=INK)

def arrow(d, x1, y1, x2, y2, col=(255, 230, 60), w=16):
    d.line([(x1, y1), (x2, y2)], fill=INK, width=w + 10); d.line([(x1, y1), (x2, y2)], fill=col, width=w)
    a = math.atan2(y2 - y1, x2 - x1)
    p = [(x2 + math.cos(a) * 30, y2 + math.sin(a) * 30), (x2 + math.cos(a + 2.3) * 50, y2 + math.sin(a + 2.3) * 50), (x2 + math.cos(a - 2.3) * 50, y2 + math.sin(a - 2.3) * 50)]
    d.polygon(p, fill=col, outline=INK)

# ---------------------------------------------------------------- captions
def caption(img, word, age, y=H * 0.70, size=None):
    if not word: return
    k = 1.0 + 0.28 * max(0, 1 - age / 0.09)
    f = ImageFont.truetype(FONT, int((size or 104) * k))
    d = ImageDraw.Draw(img)
    col = (255, 226, 50) if any(ch.isdigit() for ch in word) or word.isupper() and len(word) > 1 else (255, 255, 255)
    d.text((W / 2 + 4, y + 8), word, font=f, fill=(0, 0, 0), anchor="mm", stroke_width=14, stroke_fill=(0, 0, 0))
    d.text((W / 2, y), word, font=f, fill=col, anchor="mm", stroke_width=12, stroke_fill=INK)

# ---------------------------------------------------------------- audio
def music_bed(dur, path, cuts):
    sr = 44100; n = int(sr * (dur + 1)); out = np.zeros(n)
    bpm = 112; beat = 60 / bpm
    scale = [0, 3, 5, 7, 10, 12, 15]
    prog = [57, 53, 48, 55]  # A F C G roots (midi)
    r = random.Random(7)
    t = 0.0; i = 0
    while t < dur + 0.5:
        root = prog[int(t / (beat * 8)) % 4]
        for note, vol, length in [(root - 12, .22, beat * .9), (root + r.choice(scale), .10, beat * .45)]:
            f = 440 * 2 ** ((note - 69) / 12); L = int(sr * length); tt = np.arange(L) / sr
            sig = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 7) * vol
            s0 = int(t * sr); out[s0:s0 + L] += sig[:max(0, n - s0)]
        if i % 2 == 1:  # soft tick
            L = int(sr * .03); s0 = int(t * sr); out[s0:s0 + L] += np.random.randn(L)[:max(0, n - s0)] * np.exp(-np.arange(L) / 200) * .05
        t += beat / 2; i += 1
    for c in cuts:  # whoosh
        L = int(sr * .25); s0 = int(max(0, c - .12) * sr)
        env = np.sin(np.linspace(0, np.pi, L)) ** 2
        noise = np.convolve(np.random.randn(L), np.ones(30) / 30, "same")
        out[s0:s0 + L] += (noise * env * .35)[:max(0, n - s0)]
    out = out / (np.abs(out).max() + 1e-9) * .5
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

# ---------------------------------------------------------------- render
def render(story, workdir, out_mp4):
    words = json.load(open(os.path.join(workdir, story.VOICE + ".words.json")))
    vo = os.path.join(workdir, story.VOICE + ".mp3")
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", vo]).decode()) + 0.6
    # resolve shot start times from cue words
    starts = []; wi = 0
    for shot in story.SHOTS:
        cue = shot["cue"].lower().split()
        while wi < len(words):
            seq = [w[2].lower().strip('.,!?"\'') for w in words[wi:wi + len(cue)]]
            if seq == [c.strip('.,!?"\'') for c in cue]: break
            wi += 1
        if wi >= len(words): raise SystemExit("cue not found: " + shot["cue"])
        starts.append(0.0 if not starts else words[wi][0]); wi += 1
    starts.append(dur)
    cuts = starts[1:-1]
    music = os.path.join(workdir, story.VOICE + "_music.wav")
    music_bed(dur, music, cuts)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", vo, "-i", music, "-filter_complex", "[1:a]apad[vo];[2:a]volume=0.22[m];[vo][m]amix=inputs=2:duration=longest:normalize=0[a]",
                           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-t", f"{dur:.2f}", out_mp4], stdin=subprocess.PIPE)
    nframes = int(dur * FPS)
    for fi in range(nframes):
        t = fi / FPS
        si = max(i for i in range(len(story.SHOTS)) if starts[i] <= t)
        s0, s1 = starts[si], starts[si + 1]; lt = t - s0; p = lt / max(.01, s1 - s0)
        shot = story.SHOTS[si]
        img = Image.new("RGB", (W, H))
        shot["draw"](img, ImageDraw.Draw(img), lt, p, t)
        # camera: slow push-in + optional shake + whip-in at cut
        z = shot.get("zoom", 1.06); zz = lerp(1.0, z, ease(p)) if z >= 1 else lerp(1 / z, 1.0, ease(p))
        sx = sy = 0
        if shot.get("shake"):
            a = shot["shake"]; sx = math.sin(t * 61) * a; sy = math.cos(t * 47) * a
        if lt < 0.12 and si > 0:
            zz *= 1 + (0.12 - lt) * 1.2
        if zz != 1 or sx or sy:
            cw, ch = W / zz, H / zz; fx, fy = shot.get("focus", (0.5, 0.5))
            cx = min(max(fx * W + sx, cw / 2), W - cw / 2); cy = min(max(fy * H + sy, ch / 2), H - ch / 2)
            img = img.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))
        if lt < 0.06 and si > 0 and shot.get("flash"):
            img = Image.blend(img, Image.new("RGB", (W, H), "white"), .7)
        # caption: current word
        cur = None
        for w in words:
            if w[0] <= t + 0.02: cur = w
            else: break
        if cur and t < cur[1] + 0.35:
            caption(img, cur[2].strip('"'), t - cur[0], y=shot.get("capy", H * 0.70))
        ff.stdin.write(img.tobytes())
    ff.stdin.close(); ff.wait()
    print("done", out_mp4, f"{dur:.1f}s")

if __name__ == "__main__":
    spec = importlib.util.spec_from_file_location("story", sys.argv[1]); story = importlib.util.module_from_spec(spec); spec.loader.exec_module(story)
    render(story, sys.argv[2], sys.argv[3])
