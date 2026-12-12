"""Minimal brand kit for HEISTORY: 3 colors only (ink black, signal yellow, white).
    python3 make_brand.py [NAME]  ->  channel/profile_800.png, channel/banner_2560x1440.png, channel/watermark_150.png
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

INK, YEL, WHITE = (14, 14, 16), (255, 210, 31), (255, 255, 255)
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "public/fonts/Inter-Black.otf")
OUT = os.path.join(HERE, "channel"); os.makedirs(OUT, exist_ok=True)
NAME = (sys.argv[1] if len(sys.argv) > 1 else "HEISTORY").upper()
SS = 4  # supersample for clean edges


def face(size, bg, line=INK, head=WHITE):
    """The channel mascot reduced to a mark: round head, beanie, smug half-lid eyes, side smile."""
    S = size * SS; im = Image.new("RGB", (S, S), bg); d = ImageDraw.Draw(im)
    cx, cy, r, w = S / 2, S * 0.56, S * 0.30, int(S * 0.034)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=head, outline=line, width=w)
    # beanie: dome + band
    d.chord([cx - r * 1.04, cy - r * 1.42, cx + r * 1.04, cy - r * 0.18], 180, 360, fill=line)
    d.rounded_rectangle([cx - r * 1.12, cy - r * 0.86, cx + r * 1.12, cy - r * 0.62], radius=int(r * 0.08), fill=line)
    # smug eyes: flat lid line + half pupil under it
    for ex in (cx - r * 0.40, cx + r * 0.40):
        ey = cy - r * 0.05
        d.rectangle([ex - r * 0.24, ey - w * 0.55, ex + r * 0.24, ey + w * 0.55], fill=line)
        d.chord([ex - r * 0.17, ey - r * 0.13, ex + r * 0.17, ey + r * 0.17], 0, 180, fill=line)
    # one-sided smirk
    d.arc([cx - r * 0.30, cy + r * 0.12, cx + r * 0.42, cy + r * 0.56], 25, 150, fill=line, width=w)
    return im.resize((size, size), Image.LANCZOS)


def text_w(d, s, f):
    b = d.textbbox((0, 0), s, font=f); return b[2] - b[0]


# avatar: yellow field, mascot mark (YouTube crops to a circle; everything sits inside it)
face(800, YEL).save(os.path.join(OUT, "profile_800.png"))
# watermark for videos (branding watermark in Studio, 150x150)
face(150, YEL).save(os.path.join(OUT, "watermark_150.png"))

# banner: black field, wordmark in the 1546x423 safe area, thin yellow rule, quiet tagline
W, H = 2560, 1440
b = Image.new("RGB", (W * 2, H * 2), INK); d = ImageDraw.Draw(b)
f = ImageFont.truetype(FONT, 400); ft = ImageFont.truetype(FONT, 72)
split = NAME.find("HEIST") + 5 if "HEIST" in NAME else len(NAME)   # the pun word gets the accent
a, c = NAME[:split], NAME[split:]
mark = 420; gap = 80
tw = text_w(d, a, f) + text_w(d, c, f) + mark + gap
x0 = W - tw / 2; y = H - 40
b.paste(face(mark, INK, line=YEL, head=INK), (int(x0), int(y - mark / 2 - 10)))
x = x0 + mark + gap
d.text((x, y), a, font=f, fill=YEL, anchor="lm"); x += text_w(d, a, f)
d.text((x, y), c, font=f, fill=WHITE, anchor="lm")
tag = "TRUE HEISTS  ·  ONE MINUTE  ·  EVERY DAY"
d.text((W, y + 330), tag, font=ft, fill=(150, 150, 156), anchor="mm")
b.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, "banner_2560x1440.png"))
print("ok", NAME)
