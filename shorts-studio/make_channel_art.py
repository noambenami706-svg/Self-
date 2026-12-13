import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from engine import *
# avatar 800x800: smug genius head on yellow, beret
img = Image.new("RGB", (W, H)); d = ImageDraw.Draw(img)
sky(d, (255, 214, 64), (255, 170, 40)); speedlines(d, 1.3, (255, 235, 150))
character(img, 540, 1700, 2.6, shirt=(40, 40, 50), hat="beret", expr="smug", arms="cross")
av = img.crop((540 - 420, 1700 - 300 * 2.6 - 400, 540 + 420, 1700 - 300 * 2.6 + 440)).resize((800, 800), Image.LANCZOS)
av.save("channel/profile_800.png")
# banner 2560x1440 (safe area center 1546x423)
b = Image.new("RGB", (2560, 1440)); bd = ImageDraw.Draw(b)
for y in range(0, 1440, 8): bd.rectangle([0, y, 2560, y + 8], fill=mix((40, 60, 140), (110, 170, 240), y / 1440))
r = random.Random(3)
for i in range(70):
    x, y = r.uniform(0, 2560), r.uniform(0, 1440); bd.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 255, 255))
f = ImageFont.truetype(FONT, 190); f2 = ImageFont.truetype(FONT, 64)
bd.text((1280, 650), "QUIET GENIUS", font=f, fill="white", anchor="mm", stroke_width=16, stroke_fill=INK)
bd.text((1280, 820), "everyone laughed. then physics showed up.", font=f2, fill=(255, 226, 50), anchor="mm", stroke_width=8, stroke_fill=INK)
tmp = Image.new("RGB", (W, H)); td = ImageDraw.Draw(tmp); td.rectangle([0, 0, W, H], fill=(0, 255, 0))
for side, kw in ((380, dict(shirt=(40, 40, 50), hat="beret", expr="smug", arms="cross")), (2180, dict(shirt=(30, 45, 90), hat="captain", expr="angry", red=.8, arms="shake"))):
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0)); cimg = Image.new("RGB", (W, H), (0, 255, 0))
    character(cimg, 540, 1900, 1.6, **kw)
    m = Image.eval(cimg.convert("RGB").split()[1], lambda v: 0)
    arr = np.array(cimg); mask = ~((arr[:, :, 0] < 30) & (arr[:, :, 1] > 220) & (arr[:, :, 2] < 30))
    mk = Image.fromarray((mask * 255).astype("uint8")); cimg = cimg.crop((140, 1000, 940, 1920)); mk = mk.crop((140, 1000, 940, 1920))
    b.paste(cimg, (side - 400, 1440 - 920 + 120), mk)
b.save("channel/banner_2560x1440.png")
print("ok")
