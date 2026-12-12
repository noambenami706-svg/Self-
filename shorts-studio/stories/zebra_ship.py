import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from engine import *

VOICE = "v1"
GRAY = (130, 138, 148)
SKY = ((120, 185, 245), (215, 235, 255))
DUSK = ((40, 50, 110), (240, 150, 110))

def ship(img, x, y, s=1.0, zebra=False, flip=False, sink=0.0, reveal=1.0):
    d = ImageDraw.Draw(img)
    f = -1 if flip else 1
    y = y + sink * 160 * s
    L = 380 * s
    hull = [(x - L * f, y - 70 * s), (x + (L + 60 * s) * f, y - 90 * s), (x + (L - 30 * s) * f, y + 40 * s), (x - (L - 40 * s) * f, y + 40 * s)]
    d.polygon(hull, fill=GRAY, outline=INK)
    sup = [x - 150 * s * f, y - 170 * s, x + 120 * s * f, y - 70 * s]
    d.rectangle([min(sup[0], sup[2]), sup[1], max(sup[0], sup[2]), sup[3]], fill=GRAY, outline=INK, width=max(2, int(5 * s)))
    for k in (-40, 50):
        sx = x + k * s * f
        d.rectangle([sx - 28 * s, y - 260 * s, sx + 28 * s, y - 170 * s], fill=GRAY, outline=INK, width=max(2, int(5 * s)))
    d.rectangle([x + 170 * s * f - 6 * s, y - 120 * s, x + 170 * s * f + 6 * s, y - 70 * s], fill=INK)
    d.line([(x + 170 * s * f, y - 112 * s), (x + 300 * s * f, y - 135 * s)], fill=INK, width=max(2, int(10 * s)))
    if zebra:
        # zigzag stripes clipped to hull + superstructure via mask
        m = Image.new("L", img.size, 0); md = ImageDraw.Draw(m)
        md.polygon(hull, fill=255); md.rectangle([min(sup[0], sup[2]), sup[1], max(sup[0], sup[2]), sup[3]], fill=255)
        for k in (-40, 50):
            sx = x + k * s * f; md.rectangle([sx - 28 * s, y - 260 * s, sx + 28 * s, y - 170 * s], fill=255)
        st = Image.new("RGB", img.size, (245, 245, 245)); sd = ImageDraw.Draw(st)
        xmax = x - L - 100 * s + reveal * (2 * L + 260 * s)
        for i in range(-12, 14):
            bx = x + i * 70 * s
            if bx > xmax: break
            sd.polygon([(bx, y - 300 * s), (bx + 35 * s, y - 300 * s), (bx + 110 * s, y - 100 * s), (bx + 20 * s, y + 60 * s), (bx - 15 * s, y + 60 * s), (bx + 75 * s, y - 100 * s)], fill=(25, 25, 30))
        cm = Image.new("L", img.size, 0); ImageDraw.Draw(cm).rectangle([0, 0, max(0, int(xmax)), H], fill=255)
        from PIL import ImageChops
        img.paste(st, (0, 0), ImageChops.multiply(m, cm))
        d = ImageDraw.Draw(img)
        d.polygon(hull, outline=INK)
    d.line([(x - L * f, y - 70 * s), (x + (L + 60 * s) * f, y - 90 * s)], fill=INK, width=max(2, int(6 * s)))
    d.line([(x - L * f, y + 30 * s), (x + (L - 30 * s) * f, y + 30 * s)], fill=(255, 255, 255), width=max(1, int(4 * s)))

def harbor(img, d, t, dusk=False):
    sky(d, *(DUSK if dusk else SKY), y1=1150)
    if dusk: sun(d, 800, 900, 90, (255, 200, 120))
    else: sun(d, 820, 260)
    clouds(d, 2, t, n=4)
    d.polygon([(0, 1000), (300, 880), (520, 990), (W, 940), (W, 1150), (0, 1150)], fill=(90, 120, 110))
    sea(d, 1150, t)
    d.rectangle([0, 1450, W, 1560], fill=(150, 110, 70), outline=INK, width=6)
    for px in range(40, W, 160): d.rectangle([px, 1560, px + 30, 1760], fill=(110, 80, 50), outline=INK, width=4)

def periscope(img, inner):
    """inner(img_view) draws the view; result is circle with crosshair on black"""
    view = Image.new("RGB", (W, H)); inner(view, ImageDraw.Draw(view))
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).ellipse([60, 480, W - 60, 480 + W - 120], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(6))
    img.paste((8, 10, 14), (0, 0, W, H)); img.paste(view, (0, 0), m)
    d = ImageDraw.Draw(img); cy = 480 + (W - 120) / 2
    d.line([(W / 2, 500), (W / 2, 480 + W - 140)], fill=INK, width=4); d.line([(80, cy), (W - 80, cy)], fill=INK, width=4)
    for k in range(-4, 5): d.line([(W / 2 + k * 90, cy - 18), (W / 2 + k * 90, cy + 18)], fill=INK, width=4)

def ocean_view(v, vd, t, ships):
    sky(vd, (150, 190, 230), (225, 235, 245), y1=1060); clouds(vd, 5, t, y0=520, n=3, col=(240, 245, 250))
    sea(vd, 1060, t, (60, 110, 160), (30, 70, 120), (140, 180, 210))
    for (x, s, z, fl, sink) in ships: ship(v, x, 1080, s, zebra=z, flip=fl, sink=sink)

PAINTER = dict(shirt=(240, 240, 240), hat="beret")
CAPT = dict(shirt=(30, 45, 90), hat="captain")

def s_open(img, d, lt, p, t):
    harbor(img, d, t); ship(img, 600, 1300, 1.1, zebra=True)
    character(img, 260, 1530, 1.45, expr="smug", t=t, arms="point", look=1, **PAINTER)
def s_subs(img, d, lt, p, t):
    sky(d, (10, 40, 80), (20, 80, 140), y1=H); r = random.Random(1)
    for i in range(40):
        x = (r.uniform(0, W) + t * 20) % W; y = (r.uniform(0, H) - t * 90 * r.uniform(.5, 1.5)) % H
        d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(140, 200, 255), width=2)
    x = 1250 - lt * 260
    d.rounded_rectangle([x - 380, 1000, x + 380, 1160], radius=80, fill=(60, 66, 74), outline=INK, width=8)
    d.rectangle([x - 60, 880, x + 80, 1010], fill=(60, 66, 74), outline=INK, width=8)
    d.line([(x + 20, 880), (x + 20, 700)], fill=INK, width=14)
    ship(img, 540, 380, .9, sink=min(1.5, lt * .4))
def s_tomorrow(img, d, lt, p, t):
    harbor(img, d, t, dusk=True); ship(img, 560, 1300, 1.15)
    label(d, 540, 640, "LEAVES TOMORROW")
def s_paint(img, d, lt, p, t):
    harbor(img, d, t); ship(img, 540, 1250, 1.5, zebra=True, reveal=min(1, .15 + p))
    character(img, 250 + p * 520, 1540, 1.2, expr="happy", t=t, walk=1, look=1, **PAINTER)
def s_capt(img, d, lt, p, t):
    harbor(img, d, t); ship(img, 560, 1250, 1.0, zebra=True)
    character(img, 300, 1640, 1.6, expr="angry", t=t, red=min(1, p * 1.6), arms="shake", look=1, **CAPT)
    character(img, 790, 1640, 1.5, expr="smug", t=t, arms="cross", look=-1, **PAINTER)
def s_yell(img, d, lt, p, t):
    sky(d, (230, 70, 60), (255, 170, 90)); speedlines(d, t, (255, 220, 200))
    character(img, 540, 2050, 2.3, expr="angry", t=t, red=1, arms="shake", **CAPT)
def s_laugh(img, d, lt, p, t):
    harbor(img, d, t); ship(img, 560, 1250, .9, zebra=True)
    for i, x in enumerate([170, 410, 660, 910]):
        character(img, x, 1720 + (i % 2) * 40, 1.2, shirt=(250, 250, 250), hat="sailor", expr="laugh", t=t + i, arms="point" if i % 2 else "up", look=1 if x < 540 else -1)
def s_fleet(img, d, lt, p, t):
    sky(d, (150, 175, 200), (210, 220, 230), y1=1000); clouds(d, 9, t, n=3, col=(235, 240, 245))
    sea(d, 1000, t, (110, 130, 150), (70, 90, 110), (160, 175, 190))
    for i, (x, y, s) in enumerate([(250, 1120, .45), (780, 1180, .55), (400, 1350, .75), (850, 1550, .9)]): ship(img, x + lt * 15, y, s)
def s_wont(img, d, lt, p, t):
    sky(d, (255, 210, 90), (255, 160, 70)); speedlines(d, t, (255, 230, 150))
    character(img, 540, 1950, 2.1, expr="smug", t=t, arms="cross", **PAINTER)
def s_halfway(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=900); clouds(d, 4, t, y0=120, n=4); sea(d, 900, t)
    for (x, y, s, z) in [(200, 980, .35, 0), (500, 1000, .4, 0), (820, 990, .38, 1), (660, 1060, .5, 0)]: ship(img, x, y, s, zebra=bool(z))
    up = ease(lt * 1.5); x = 540
    d.rectangle([x - 18, 1700 - 380 * up, x + 18, 1760], fill=(60, 66, 74), outline=INK, width=6)
    d.rectangle([x - 18, 1700 - 380 * up, x + 70, 1700 - 380 * up + 50], fill=(60, 66, 74), outline=INK, width=6)
    d.ellipse([x + 50, 1700 - 380 * up + 8, x + 80, 1700 - 380 * up + 42], fill=(160, 220, 255), outline=INK, width=4)
    for k in range(3): d.arc([x - 80 - k * 30, 1730 - k * 8, x + 80 + k * 30, 1790 + k * 8], 180, 360, fill=(230, 245, 255), width=6)
def s_subcapt(img, d, lt, p, t):
    sky(d, (30, 40, 50), (60, 70, 80)); d.rectangle([0, 1500, W, H], fill=(40, 45, 50))
    for y in range(300, 1500, 150): d.line([(0, y), (W, y)], fill=(70, 75, 85), width=6)
    d.rectangle([600, 0, 680, 1050], fill=(90, 95, 105), outline=INK, width=8)
    d.rounded_rectangle([520, 1000, 760, 1140], radius=30, fill=(90, 95, 105), outline=INK, width=8)
    character(img, 430, 1700, 1.5, shirt=(70, 70, 75), hat="subcap", expr="smug", t=t, arms="point", look=1)
def views(sinkset, pan=0, zebra_x=None):
    def inner(v, vd, t):
        ships = [(300 - pan, .45, False, False, sinkset.get(0, 0)), (650 - pan, .5, False, True, sinkset.get(1, 0)), (1000 - pan, .42, False, False, sinkset.get(2, 0))]
        if zebra_x is not None: ships.append((zebra_x - pan, .65, True, False, 0))
        ocean_view(v, vd, t, ships)
    return inner
def mk_boom(n):
    def f(img, d, lt, p, t):
        sinks = {i: 0.4 for i in range(n - 1)}; sinks[n - 1] = min(.5, lt * .5)
        periscope(img, lambda v, vd: (views(sinks)(v, vd, t), explosion(vd, [300, 650, 1000][n - 1], 1040, 160, lt)))
    return f
def s_swing(img, d, lt, p, t):
    pan = ease(p) * 900
    periscope(img, lambda v, vd: views({0: .5, 1: .5, 2: .5}, pan, zebra_x=1440)(v, vd, t))
def s_fire(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=800); sea(d, 800, t)
    ship(img, 540, 900, .6, zebra=True)
    y = 1850 - ease(p) * 900; x = 540 + (1850 - y) * .05
    for k in range(18): d.ellipse([x - 14 + math.sin(k) * 6, y + k * 45, x + 14, y + k * 45 + 28], fill=(225, 240, 255))
    d.rounded_rectangle([x - 16, y - 60, x + 16, y + 30], radius=14, fill=(50, 50, 55), outline=INK, width=5)
def s_miss(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=900); clouds(d, 3, t); sea(d, 900, t)
    ship(img, 560 + lt * 40, 1180, 1.0, zebra=True)
    x = -100 + p * 1300
    d.line([(x - 900, 1420), (x, 1420)], fill=(225, 240, 255), width=26)
    d.rounded_rectangle([x - 20, 1405, x + 90, 1435], radius=14, fill=(50, 50, 55), outline=INK, width=5)
    label(d, 540, 700, "MISS!", (255, 90, 80)) if p > .5 else None
def s_cant_hide(img, d, lt, p, t):
    sea(d, 0, t)
    ship(img, 540, 1000, .8)
    label(d, 540, 520, "NO PLACE TO HIDE")
def s_aim(img, d, lt, p, t):
    def inner(v, vd):
        ocean_view(v, vd, t, [(540, .8, False, False, 0)])
        arrow(vd, 540, 820, 820 + 40 * math.sin(t * 4), 820); label(vd, 540, 720, "WHICH WAY? HOW FAST?")
    periscope(img, inner)
def s_zig(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=1000); sea(d, 1000, t)
    flip = int(lt * 2.5) % 2 == 1
    ship(img, 540, 1250, 1.1, zebra=True, flip=flip)
    if flip: arrow(d, 760, 800, 320, 800)
    else: arrow(d, 320, 800, 760, 800)
    label(d, 540, 680, "FRONT?  BACK?")
def s_where(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=900); clouds(d, 6, t); sea(d, 900, t)
    ship(img, 380 - lt * 60, 1150, .9, zebra=True, flip=True)
    x = 300 + p * 900; d.line([(x - 700, 1260), (x, 1260)], fill=(225, 240, 255), width=20)
def s_end(img, d, lt, p, t):
    sky(d, (110, 170, 230), (210, 230, 250), y1=1000); sun(d, 830, 300); clouds(d, 8, t); sea(d, 1000, t)
    for (x, y, s) in [(260, 1090, .4), (760, 1110, .45), (480, 1250, .6)]: ship(img, x + lt * 20, y, s, zebra=True)
    character(img, 540, 1880, 1.3, expr="smug", t=t, arms="cross", **PAINTER)

SHOTS = [
    dict(cue="He painted", draw=s_open, zoom=1.12, focus=(.45, .7)),
    dict(cue="You see, enemy", draw=s_subs, zoom=1.08),
    dict(cue="and this one", draw=s_tomorrow, zoom=1.1, focus=(.5, .7)),
    dict(cue="So he covers", draw=s_paint, zoom=1.05, focus=(.5, .72)),
    dict(cue="The captain takes", draw=s_capt, zoom=1.15, focus=(.4, .7)),
    dict(cue="You turned", draw=s_yell, zoom=1.1, shake=14, flash=1, capy=H * .32),
    dict(cue="The whole navy", draw=s_laugh, zoom=1.1, focus=(.5, .75)),
    dict(cue="Every other ship", draw=s_fleet, zoom=1.1),
    dict(cue="But he won't", draw=s_wont, zoom=1.08, capy=H * .32),
    dict(cue="Then, halfway", draw=s_halfway, zoom=1.12, focus=(.5, .8)),
    dict(cue="The submarine captain", draw=s_subcapt, zoom=1.1, focus=(.45, .6)),
    dict(cue="One.", draw=mk_boom(1), zoom=1.03, flash=1, shake=8),
    dict(cue="Two.", draw=mk_boom(2), zoom=1.03, flash=1, shake=8),
    dict(cue="Three.", draw=mk_boom(3), zoom=1.03, flash=1, shake=8),
    dict(cue="Then he swings", draw=s_swing, zoom=1.0),
    dict(cue="He fires.", draw=s_fire, zoom=1.08, shake=6),
    dict(cue="And the torpedo", draw=s_miss, zoom=1.1),
    dict(cue="You see, you", draw=s_cant_hide, zoom=0.88),
    dict(cue="But to aim", draw=s_aim, zoom=1.04),
    dict(cue="And those zigzags", draw=s_zig, zoom=1.1),
    dict(cue="So the torpedo", draw=s_where, zoom=1.08),
    dict(cue="and by the", draw=s_end, zoom=0.9, focus=(.5, .7)),
]
