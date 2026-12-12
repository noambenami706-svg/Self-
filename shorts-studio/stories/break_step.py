import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from engine import *

VOICE = "v2"
SKY = ((110, 175, 240), (215, 235, 255))
HERO = dict(shirt=(40, 70, 160), hat="shako_blue")
COLONEL = dict(shirt=(40, 70, 160), hat="bicorne", mustache=True)
RIVAL = dict(shirt=(190, 40, 45), hat="shako")

def land(d, t, horizon=1050, river=False):
    sky(d, *SKY, y1=horizon); sun(d, 830, 260); clouds(d, 11, t, n=4)
    d.polygon([(0, horizon - 80), (260, horizon - 190), (520, horizon - 90), (800, horizon - 220), (W, horizon - 120), (W, horizon), (0, horizon)], fill=(110, 160, 120))
    ground(d, horizon, (120, 190, 90), (70, 140, 60))
    if river:
        d.polygon([(380, horizon), (700, horizon), (W + 200, H), (-200, H)], fill=(60, 140, 220))

def deck_y(x, x0, x1, base, amp, t, w=7.0):
    if x < x0 or x > x1: return base
    return base + amp * math.sin(math.pi * (x - x0) / (x1 - x0)) * math.sin(t * w)

def chain_bridge(img, d, t, base=1250, amp=0.0, snap=0.0, x0=-40, x1=W + 40):
    """suspension bridge: towers, chains, deck that can bounce (amp) or fall (snap 0..1)"""
    tw = [(140, base), (940, base)]
    for tx, _ in tw:
        d.rectangle([tx - 40, base - 520, tx + 40, base + 260], fill=(150, 120, 90), outline=INK, width=8)
        d.rectangle([tx - 55, base - 560, tx + 55, base - 520], fill=(120, 95, 70), outline=INK, width=8)
    pts = []
    for i in range(41):
        x = x0 + (x1 - x0) * i / 40
        y = deck_y(x, 140, 940, base, amp, t)
        if snap > 0 and 140 < x < 940:
            k = math.sin(math.pi * (x - 140) / 800)
            y += snap * 900 * k ** 0.6
        pts.append((x, y))
    if snap < 0.15:
        ch = [(140, base - 520)] + [(140 + 800 * i / 30, base - 520 + 460 * math.sin(math.pi * i / 30) ** 0.8 + (deck_y(140 + 800 * i / 30, 140, 940, base, amp, t) - base)) for i in range(31)] + [(940, base - 520)]
        d.line(ch, fill=INK, width=10)
        for (x, y) in pts[::2]:
            if 150 < x < 930:
                cy = base - 520 + 460 * math.sin(math.pi * (x - 140) / 800) ** 0.8 + (y - base)
                d.line([(x, cy), (x, y)], fill=INK, width=4)
    else:
        for tx in (140, 940):
            d.line([(tx, base - 520), (tx + (60 if tx < 500 else -60), base - 200 + snap * 300)], fill=INK, width=10)
    for i in range(len(pts) - 1):
        (xa, ya), (xb, yb) = pts[i], pts[i + 1]
        d.polygon([(xa, ya), (xb, yb), (xb, yb + 40), (xa, ya + 40)], fill=(160, 110, 60), outline=INK)
    return pts

def troop(img, xs, base_fn, s, kind, t, sync=True, seed=0, walk=1.0, expr="neutral"):
    r = random.Random(seed)
    for i, x in enumerate(xs):
        ph = t * 9 if sync else t * r.uniform(5, 11) + r.uniform(0, 6)
        y = base_fn(x)
        character(img, x, y, s, t=t, walk=walk, legs_sync=ph, expr=expr, look=1, **kind)

def s_open(img, d, lt, p, t):
    land(d, t, river=True)
    chain_bridge(img, d, t, base=1150)
    troop(img, [120, 260, 400], lambda x: 1700, .9, HERO, t, walk=0.0)
    character(img, 640, 1720, 1.25, expr="angry", arms="salute", t=t, look=-1, **HERO)
def s_race(img, d, lt, p, t):
    ground(d, 0, (150, 200, 110), (110, 170, 80))
    d.line([(100, 1800), (300, 1300), (700, 900), (540, 300)], fill=(200, 170, 120), width=50)
    d.line([(980, 1800), (800, 1200), (400, 800), (540, 300)], fill=(200, 170, 120), width=50)
    d.rectangle([440, 180, 640, 330], fill=(200, 200, 210), outline=INK, width=8)
    for k in (440, 590): d.rectangle([k, 120, k + 50, 180], fill=(200, 200, 210), outline=INK, width=8)
    a = ease(p)
    def along(path, a):
        seg = len(path) - 1; f = a * seg; i = min(int(f), seg - 1); u = f - i
        return path[i][0] + (path[i + 1][0] - path[i][0]) * u, path[i][1] + (path[i + 1][1] - path[i][1]) * u
    bx, by = along([(100, 1800), (300, 1300), (700, 900), (540, 300)], a * .45)
    rx, ry = along([(980, 1800), (800, 1200), (400, 800), (540, 300)], a * .5)
    d.ellipse([bx - 50, by - 50, bx + 50, by + 50], fill=(40, 70, 160), outline=INK, width=8)
    d.ellipse([rx - 50, ry - 50, rx + 50, ry + 50], fill=(190, 40, 45), outline=INK, width=8)
    label(d, 540, 420, "THE CAPITAL")
def s_parade(img, d, lt, p, t):
    sky(d, (255, 200, 120), (255, 240, 200)); r = random.Random(4)
    for i in range(60):
        x = r.uniform(0, W); y = (r.uniform(0, H) + t * r.uniform(150, 300)) % H
        d.rectangle([x, y, x + 18, y + 10], fill=r.choice([(240, 60, 60), (60, 120, 240), (250, 210, 50), (60, 190, 90)]))
    d.rectangle([0, 1500, W, H], fill=(190, 40, 50))
    character(img, 540, 1800, 2.0, shirt=(130, 40, 150), hat="crown", expr="happy", arms="up", t=t)
def s_bridge_small(img, d, lt, p, t):
    land(d, t, river=True)
    d.rectangle([250, 1290, 830, 1350], fill=(160, 110, 60), outline=INK, width=8)
    character(img, 300, 1700, 1.45, expr="angry", arms="up", t=t, look=1, **HERO)
    troop(img, [620, 780, 940], lambda x: 1760, 1.0, HERO, t, walk=0)
def s_yell(img, d, lt, p, t):
    sky(d, (60, 100, 220), (140, 190, 255)); speedlines(d, t)
    character(img, 540, 2050, 2.3, expr="angry", arms="up", t=t, **HERO)
def s_shuffle(img, d, lt, p, t):
    land(d, t, river=True)
    chain_bridge(img, d, t, base=1150)
    r = random.Random(2)
    for i in range(9):
        x = (r.uniform(-100, W) + lt * r.uniform(60, 160)) % (W + 200) - 100
        y = 1150 + r.uniform(-6, 6)
        character(img, x, y, .55, t=t, walk=.7, legs_sync=t * r.uniform(4, 12) + i, look=1, expr="happy" if i % 3 else "neutral", **HERO)
def s_colonel(img, d, lt, p, t):
    land(d, t)
    character(img, 320, 1700, 1.6, expr="angry", arms="shake", red=min(1, p * 1.5), t=t, look=1, **COLONEL)
    character(img, 790, 1700, 1.45, expr="smug", arms="cross", t=t, look=-1, **HERO)
def s_colonel_yell(img, d, lt, p, t):
    sky(d, (230, 70, 60), (255, 170, 90)); speedlines(d, t, (255, 220, 200))
    character(img, 540, 2050, 2.3, expr="angry", arms="shake", red=1, t=t, **COLONEL)
def s_budge(img, d, lt, p, t):
    sky(d, (255, 210, 90), (255, 160, 70)); speedlines(d, t, (255, 230, 150))
    character(img, 540, 1980, 2.1, expr="smug", arms="cross", t=t, **HERO)
def s_rival_march(img, d, lt, p, t):
    land(d, t, river=True)
    chain_bridge(img, d, t, base=1150)
    xs = [((-200 + lt * 120 + i * 140) % (W + 300)) - 150 for i in range(8)]
    troop(img, xs, lambda x: 1150, .55, RIVAL, t, sync=True)
def s_boots(img, d, lt, p, t):
    sky(d, (150, 110, 70), (110, 75, 45))
    for y in range(1200, H, 60): d.line([(0, y), (W, y)], fill=(80, 55, 30), width=6)
    up = abs(math.sin(t * 5.5))
    for i in range(5):
        x = 120 + i * 210; y = 1300 - up * 160
        d.rounded_rectangle([x - 60, y - 220, x + 30, y + 30], radius=20, fill=(30, 30, 35), outline=INK, width=6)
        d.rounded_rectangle([x - 60, y - 10, x + 90, y + 40], radius=18, fill=(30, 30, 35))
        d.rectangle([x - 70, y - 420, x + 40, y - 220], fill=(190, 40, 45), outline=INK, width=6)
    if up < .15: label(d, 540, 900, "STOMP", (255, 255, 255))
def s_ahead(img, d, lt, p, t):
    s_race(img, d, lt, min(1, p + .3), t)
    label(d, 760, 600, "+1 DAY", (255, 90, 80))
def s_long(img, d, lt, p, t):
    land(d, t, horizon=900, river=True)
    chain_bridge(img, d, t, base=1200)
def s_his_cross(img, d, lt, p, t):
    land(d, t, horizon=900, river=True)
    chain_bridge(img, d, t, base=1200)
    r = random.Random(5)
    for i in range(7):
        x = 300 + lt * 90 + i * 70 + r.uniform(-20, 20)
        character(img, x, 1200 + r.uniform(-5, 5), .5, t=t, walk=.7, legs_sync=t * r.uniform(4, 12) + i, look=1, **HERO)
def mk_onbridge(amp_fn, rival=True, heroes=True):
    def f(img, d, lt, p, t):
        land(d, t, horizon=900, river=True)
        amp = amp_fn(lt, p)
        chain_bridge(img, d, t, base=1200, amp=amp)
        if heroes:
            for i in range(5):
                x = 980 + i * 50 + lt * 30
                character(img, x, 1200, .45, t=t, walk=.6, legs_sync=t * 7 + i * 1.7, look=1, **HERO)
        if rival:
            xs = [120 + lt * 70 + i * 85 for i in range(7)]
            troop(img, xs, lambda x: deck_y(x, 140, 940, 1200, amp, t), .5, RIVAL, t, sync=True)
    return f
def s_swing_kid(img, d, lt, p, t, grow=False):
    land(d, t, horizon=1100)
    d.line([(200, 600), (200, 1500)], fill=INK, width=18); d.line([(880, 600), (880, 1500)], fill=INK, width=18)
    d.line([(160, 600), (920, 600)], fill=INK, width=22)
    A = (0.25 + (0.7 * ease(p) if grow else 0)) * math.sin(t * 3.2)
    px, py = 540, 600; L = 650
    sx, sy = px + math.sin(A) * L, py + math.cos(A) * L
    d.line([(px - 40, py), (sx - 40, sy)], fill=INK, width=8); d.line([(px + 40, py), (sx + 40, sy)], fill=INK, width=8)
    d.rectangle([sx - 70, sy - 10, sx + 70, sy + 14], fill=(160, 110, 60), outline=INK, width=6)
    character(img, sx, sy + 120, .7, shirt=(250, 170, 40), expr="happy", t=t, arms="up")
    if grow and math.cos(t * 3.2) > .9:
        arrow(d, sx - 260, sy - 40, sx - 110, sy - 40); label(d, sx - 200, sy - 120, "PUSH")
def s_snap(img, d, lt, p, t):
    land(d, t, horizon=900, river=True)
    sn = ease(min(1, lt * 1.2))
    pts = chain_bridge(img, d, t, base=1200, amp=60 * (1 - sn), snap=sn)
    xs = [250 + i * 85 for i in range(7)]
    for i, x in enumerate(xs):
        k = math.sin(math.pi * (x - 140) / 800)
        character(img, x, 1200 + sn * 900 * k ** .6 + sn * 200, .5, t=t, walk=1, legs_sync=t * 9, expr="shock", arms="up", look=1, **RIVAL)
    if sn > .6:
        for i in range(10):
            a = i / 10 * math.pi; d.ellipse([540 + math.cos(a) * 300 - 40, 1850 - math.sin(a) * 250 - 40, 540 + math.cos(a) * 300 + 40, 1850 - math.sin(a) * 250 + 40], fill=(230, 245, 255))
def s_end(img, d, lt, p, t):
    land(d, t, horizon=900, river=True)
    for tx in (140, 940):
        d.rectangle([tx - 40, 680, tx + 40, 1460], fill=(150, 120, 90), outline=INK, width=8)
    r = random.Random(9)
    for i in range(8):
        x = 260 + i * 80 + r.uniform(-20, 20); y = 1650 + r.uniform(-60, 60) + math.sin(t * 3 + i) * 10
        d.polygon([(x - 30, y), (x + 30, y), (x + 34, y - 60), (x - 34, y - 60)], fill=(180, 30, 40), outline=INK)
        d.ellipse([x - 8, y - 90, x + 8, y - 60], fill="white", outline=INK)
    d.polygon([(820, H), (900, 1250), (W, 1180), (W, H)], fill=(100, 170, 80), outline=INK)
    character(img, 960, 1700, 1.15, expr="smug", arms="cross", t=t, look=-1, **HERO)

SHOTS = [
    dict(cue="He made", draw=s_open, zoom=1.12, focus=(.45, .72)),
    dict(cue="You see, his", draw=s_race, zoom=1.06),
    dict(cue="and whoever", draw=s_parade, zoom=1.08),
    dict(cue="But every time", draw=s_bridge_small, zoom=1.1, focus=(.4, .7)),
    dict(cue="Break step!", draw=s_yell, zoom=1.1, shake=14, flash=1, capy=H * .32),
    dict(cue="and four hundred", draw=s_shuffle, zoom=1.15, focus=(.5, .6)),
    dict(cue="The colonel", draw=s_colonel, zoom=1.12, focus=(.4, .7)),
    dict(cue="We're soldiers", draw=s_colonel_yell, zoom=1.1, shake=14, flash=1, capy=H * .32),
    dict(cue="But he won't", draw=s_budge, zoom=1.08, capy=H * .32),
    dict(cue="Meanwhile, the", draw=s_rival_march, zoom=1.15, focus=(.5, .6)),
    dict(cue="every boot", draw=s_boots, zoom=1.05, shake=4),
    dict(cue="and they pull", draw=s_ahead, zoom=1.06),
    dict(cue="Then both", draw=s_long, zoom=0.9, focus=(.5, .6)),
    dict(cue="His men", draw=s_his_cross, zoom=1.1, focus=(.5, .6)),
    dict(cue="And right behind", draw=mk_onbridge(lambda lt, p: 0), zoom=1.1, focus=(.4, .62)),
    dict(cue="Left.", draw=s_boots, zoom=1.05, shake=8, flash=1),
    dict(cue="And the bridge", draw=mk_onbridge(lambda lt, p: 15 + lt * 12, heroes=False), zoom=1.1, focus=(.5, .62)),
    dict(cue="Then higher", draw=mk_onbridge(lambda lt, p: 40 + lt * 40, heroes=False), zoom=1.12, focus=(.5, .62), shake=5),
    dict(cue="You see, every", draw=lambda img, d, lt, p, t: s_swing_kid(img, d, lt, p, t, False), zoom=1.05),
    dict(cue="Push a swing", draw=lambda img, d, lt, p, t: s_swing_kid(img, d, lt, p, t, True), zoom=1.05),
    dict(cue="And four hundred boots", draw=mk_onbridge(lambda lt, p: 90 + lt * 20, heroes=False), zoom=1.12, focus=(.5, .62), shake=10),
    dict(cue="So halfway", draw=s_snap, zoom=1.05, shake=12, flash=1),
    dict(cue="and the perfect", draw=s_end, zoom=0.9, focus=(.6, .7)),
]
