"""Download CC0 assets from Poly Haven into public/assets/.
  python3 tools/polyhaven.py model <id> [res]     -> public/assets/models/<id>/<id>.gltf (+bin, textures)
  python3 tools/polyhaven.py tex <id> [res]       -> public/assets/tex/<id>/{diff,nor,rough}.jpg
  python3 tools/polyhaven.py hdri <id> [res]      -> public/assets/hdri/<id>.hdr
All Poly Haven assets are CC0 (no credit required)."""
import json, os, sys, urllib.request
ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "shorts3d-asset-fetch"})
    return urllib.request.urlopen(req, timeout=120).read()
def save(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path): open(path, "wb").write(get(url))
kind, aid = sys.argv[1], sys.argv[2]; res = sys.argv[3] if len(sys.argv) > 3 else "1k"
files = json.loads(get(f"https://api.polyhaven.com/files/{aid}"))
if kind == "model":
    g = files["gltf"][res]["gltf"]; d = f"{ROOT}/models/{aid}"
    save(g["url"], f"{d}/{aid}.gltf")
    for rel, f in g.get("include", {}).items(): save(f["url"], f"{d}/{rel}")
elif kind == "tex":
    d = f"{ROOT}/tex/{aid}"
    for key, name in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
        if key in files: save(files[key][res]["jpg"]["url"], f"{d}/{name}.jpg")
elif kind == "hdri":
    save(files["hdri"][res]["hdr"]["url"], f"{ROOT}/hdri/{aid}.hdr")
print("ok", kind, aid)
