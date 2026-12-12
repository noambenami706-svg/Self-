"""Render one frame from the middle of every shot into a contact sheet (fast QA)."""
import sys, json, importlib.util, os
sys.path.insert(0, os.path.dirname(__file__))
from engine import *
spec = importlib.util.spec_from_file_location("story", sys.argv[1]); story = importlib.util.module_from_spec(spec); spec.loader.exec_module(story)
words = json.load(open(os.path.join(sys.argv[2], story.VOICE + ".words.json")))
n = len(story.SHOTS); cols = 8; tw, th = 270, 480
sheet = Image.new("RGB", (cols * tw, ((n + cols - 1) // cols) * th))
for i, shot in enumerate(story.SHOTS):
    img = Image.new("RGB", (W, H)); shot["draw"](img, ImageDraw.Draw(img), 0.8, 0.5, 5.0 + i)
    caption(img, shot["cue"].split()[0], 1, y=shot.get("capy", H * .70))
    sheet.paste(img.resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
sheet.save(sys.argv[3]); print("ok")
