#!/usr/bin/env python3
"""research.py - what is working in our niche, ranked by how far each Short beat ITS OWN channel.

Idea adapted from yt-viral/swipe.py (MIT): raw views rank channel size, not ideas. A 2M Short on a
channel whose median is 100k (20x) is worth studying; a 2M Short on a channel whose median is 3M is not.

    python3 research.py --query "heist true story shorts" --query "con man story shorts" -o out.json
    python3 research.py --channel https://www.youtube.com/@ricksclips3000 --per-channel 15

Public metadata only (yt-dlp, no login, no downloads). Needs >=4 Shorts per channel for a median.
"""
import argparse, json, re, statistics, subprocess, sys, os
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
FORMULAS = json.load(open(os.path.join(HERE, "vendor", "hooks.json")))["hooks"]

def ytdlp(args, timeout=600):
    r = subprocess.run(["yt-dlp", "--no-warnings", "-q", *args], capture_output=True, text=True, timeout=timeout)
    return [json.loads(l) for l in r.stdout.splitlines() if l.startswith("{")]

def search(q, n):
    return [e for e in ytdlp(["--flat-playlist", "-j", f"ytsearch{n}:{q}"]) if (e.get("duration") or 999) <= 75]

def channel_shorts(url, n):
    url = url.rstrip("/"); url = url if url.endswith("/shorts") else url + "/shorts"
    ids = [e["id"] for e in ytdlp(["--flat-playlist", "-j", "--playlist-items", f"1-{n}", url])]
    return ytdlp(["-j", "--skip-download", *[f"https://www.youtube.com/shorts/{i}" for i in ids]], timeout=1200)

def formula(title):
    best = max(FORMULAS, key=lambda f: sum(bool(re.search(p, title, re.I)) for p in f["match"]))
    return best["name"] if any(re.search(p, title, re.I) for p in best["match"]) else "-"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--query", action="append", default=[]); ap.add_argument("--channel", action="append", default=[])
    ap.add_argument("--per-query", type=int, default=30); ap.add_argument("--per-channel", type=int, default=12)
    ap.add_argument("--top-channels", type=int, default=5, help="channels from search to fetch medians for")
    ap.add_argument("--min", type=float, default=0); ap.add_argument("-o", "--out")
    ap.add_argument("--hits", action="store_true", help="skip channel medians: just rank on-topic search-hit Shorts by raw views")
    ap.add_argument("--min-median", type=int, default=5000, help="ignore channels whose median Short is below this")
    a = ap.parse_args()
    channels = list(a.channel)
    if a.query:
        GENERIC = {"shorts", "short", "true", "story", "stories", "animated", "animation", "the", "in", "of", "a", "history", "explained",
                   "why", "did", "they", "how", "man", "genius", "what", "this", "is"}
        best = defaultdict(int); hits = {}
        for q in a.query:
            keys = [w for w in re.findall(r"[a-z]+", q.lower()) if w not in GENERIC] or [q.lower()]
            for e in search(q, a.per_query):
                t = (e.get("title") or "").lower()
                if e.get("channel_url") and any(re.search(rf"\b{k}", t) for k in keys):   # relevance: the title must be on-topic
                    best[e["channel_url"]] += e.get("view_count") or 0
                    hits[e.get("id")] = {"channel": e.get("channel"), "title": e.get("title"), "views": e.get("view_count") or 0,
                                         "url": e.get("url"), "query": q, "formula": formula(e.get("title") or "")}
        if a.hits:
            rows = sorted(hits.values(), key=lambda r: -r["views"])
            if a.out: json.dump(rows, open(a.out, "w"), indent=1)
            for r in rows[:30]:
                print(f"{r['views']:>11,}  {str(r['channel'])[:22]:<22} {r['title']}  [{r['formula']}]")
            return
        channels += [c for c, _ in sorted(best.items(), key=lambda x: -x[1])[: a.top_channels]]
    rows = []
    for c in dict.fromkeys(channels):
        vids = [v for v in channel_shorts(c, a.per_channel) if v.get("view_count") is not None]
        if len(vids) < 4:
            print(f"skip {c}: only {len(vids)} Shorts with view counts (need 4)", file=sys.stderr); continue
        med = statistics.median(v["view_count"] for v in vids)
        if med < a.min_median:
            print(f"skip {c}: median {int(med):,} < {a.min_median:,}", file=sys.stderr); continue
        for v in vids:
            rows.append({"channel": v.get("channel"), "subs": v.get("channel_follower_count"), "title": v.get("title"),
                         "views": v["view_count"], "median": int(med), "multiple": round(v["view_count"] / max(1, med), 2),
                         "duration": v.get("duration"), "upload_date": v.get("upload_date"), "url": v.get("webpage_url"),
                         "formula": formula(v.get("title") or "")})
    rows = sorted([r for r in rows if r["multiple"] >= a.min], key=lambda r: -r["multiple"])
    if a.out: json.dump(rows, open(a.out, "w"), indent=1)
    print(f"{'mult':>6} {'views':>9}  {'channel':<22} title")
    for r in rows[:25]:
        print(f"{r['multiple']:6.1f} {r['views']:9,}  {str(r['channel'])[:22]:<22} {r['title']}")

if __name__ == "__main__":
    main()
