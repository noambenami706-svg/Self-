"""Export flat round-head characters as transparent PNG sprites for the 3D scenes."""
import sys, os
sys.path.insert(0, "/home/user/Self-/shorts-studio")
import engine
from engine import *
engine.shadow = lambda *a, **k: None
ROLES = {
  "conman": dict(shirt=(35, 35, 45), hat="tophat", mustache=True),
  "dealer": dict(shirt=(120, 90, 60), hat="bowler"),
  "wife": dict(shirt=(170, 60, 110), hat="bun"),
  "official": dict(shirt=(40, 60, 120), hat="captain"),
  "thief": dict(shirt=(70, 80, 95), hat="beanie"),
  "guard": dict(shirt=(40, 60, 120), hat="captain"),
  "farmer": dict(shirt=(70, 130, 70), hat="straw"),
  "police": dict(shirt=(30, 40, 80), hat="subcap"),
}
EXPR = ["neutral", "smug", "angry", "shock", "happy", "laugh"]
ARMS = ["down", "point", "cross", "shake", "up"]
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for role, kw in ROLES.items():
    for e in EXPR:
        for a in ARMS:
            for red in (0, 1):
                if red and e != "angry": continue
                img = Image.new("RGBA", (700, 1000), (0, 0, 0, 0))
                # character draws relative to feet; scale 2 -> head ~ 300px
                kw2 = dict(kw); 
                character(img, 350, 990, 2.0, expr=e, arms=a, red=0.85 * red, look=0, **kw2)
                bb = img.getbbox(); img = img.crop((0, bb[1], 700, 1000))
                img.save(f"{out}/{role}_{e}_{a}{'_red' if red else ''}.png")
print("sprites ok", len(os.listdir(out)))
