#!/usr/bin/env python3
"""youtube_api.py - connect to YOUR channel with the official YouTube APIs (OAuth, your own Google project).

    python3 youtube_api.py auth                         # once, on a computer with a browser
    python3 youtube_api.py upload out/x.mp4 --title "..." --description-file d.txt --tags heist,history \
            --publish-at 2026-12-14T17:00:00Z           # private + scheduled; or --privacy public|unlisted
    python3 youtube_api.py stats --last 20              # views / likes / comments per recent upload
    python3 youtube_api.py retention VIDEO_ID -o r.csv  # audience retention -> vendor/retention.py
    python3 youtube_api.py hours --days 28              # views by day of week (what Analytics API exposes)

Setup (one time, ~15 min): console.cloud.google.com -> new project -> enable "YouTube Data API v3" and
"YouTube Analytics API" -> OAuth consent screen (External, add yourself as test user) -> Credentials ->
OAuth client ID -> "Desktop app" -> download JSON to ~/.config/shorts-studio/client_secret.json.
Then `auth` opens Google's sign-in page and stores a refresh token in ~/.config/shorts-studio/token.json.
Neither file goes in the repo.

IMPORTANT: Google locks videos uploaded through an UNVERIFIED API project to private until the project
passes Google's API audit. Until then use `upload --privacy private` to stage the video with all its
metadata, and flip it to public in YouTube Studio (one tap), or upload from the Studio app directly.
Quota: an upload costs 1600 of the 10,000 daily units (~6 uploads/day).
"""
import argparse, http.server, json, os, sys, threading, time, urllib.parse, urllib.request, webbrowser

CFG = os.path.expanduser("~/.config/shorts-studio")
SECRET, TOKEN = os.path.join(CFG, "client_secret.json"), os.path.join(CFG, "token.json")
SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly"

def client():
    d = json.load(open(SECRET)); return d.get("installed") or d.get("web")

def post_form(url, data):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, urllib.parse.urlencode(data).encode())))

def auth():
    c = client(); port = 8765; redirect = f"http://127.0.0.1:{port}/"; got = {}
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            got.update(urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query))
            self.send_response(200); self.end_headers(); self.wfile.write(b"Connected. You can close this tab.")
        def log_message(self, *a): pass
    srv = http.server.HTTPServer(("127.0.0.1", port), H); threading.Thread(target=srv.handle_request, daemon=True).start()
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({"client_id": c["client_id"], "redirect_uri": redirect,
          "response_type": "code", "scope": SCOPES, "access_type": "offline", "prompt": "consent"})
    print("Opening:", url); webbrowser.open(url)
    while "code" not in got: time.sleep(0.3)
    tok = post_form("https://oauth2.googleapis.com/token", {"code": got["code"][0], "client_id": c["client_id"], "client_secret": c["client_secret"],
                    "redirect_uri": redirect, "grant_type": "authorization_code"})
    os.makedirs(CFG, exist_ok=True); json.dump(tok, open(TOKEN, "w")); os.chmod(TOKEN, 0o600); print("Saved", TOKEN)

def access_token():
    c, t = client(), json.load(open(TOKEN))
    return post_form("https://oauth2.googleapis.com/token", {"client_id": c["client_id"], "client_secret": c["client_secret"],
                     "refresh_token": t["refresh_token"], "grant_type": "refresh_token"})["access_token"]

def api(url, params=None, body=None, method=None, headers=None):
    if params: url += "?" + urllib.parse.urlencode(params)
    h = {"Authorization": "Bearer " + access_token(), **(headers or {})}
    data = json.dumps(body).encode() if isinstance(body, (dict, list)) else body
    if isinstance(body, (dict, list)): h["Content-Type"] = "application/json"
    r = urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h, method=method))
    return r, (json.load(r) if r.headers.get("Content-Type", "").startswith("application/json") else None)

def upload(a):
    meta = {"snippet": {"title": a.title, "description": open(a.description_file).read() if a.description_file else "",
                        "tags": a.tags.split(",") if a.tags else [], "categoryId": "27"},  # 27 = Education
            "status": {"privacyStatus": "private" if a.publish_at else a.privacy, "selfDeclaredMadeForKids": False}}
    if a.publish_at: meta["status"]["publishAt"] = a.publish_at
    size = os.path.getsize(a.file)
    r, _ = api("https://www.googleapis.com/upload/youtube/v3/videos", {"uploadType": "resumable", "part": "snippet,status"}, meta, "POST",
               {"X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)})
    loc = r.headers["Location"]
    with open(a.file, "rb") as f:
        r, res = api(loc, body=f.read(), method="PUT", headers={"Content-Type": "video/mp4"})
    print("uploaded:", f"https://youtube.com/shorts/{res['id']}", "| status:", res["status"].get("privacyStatus"), res["status"].get("publishAt", ""))

def my_uploads(n):
    _, ch = api("https://www.googleapis.com/youtube/v3/channels", {"part": "contentDetails", "mine": "true"})
    pl = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    _, items = api("https://www.googleapis.com/youtube/v3/playlistItems", {"part": "contentDetails", "playlistId": pl, "maxResults": min(50, n)})
    return [i["contentDetails"]["videoId"] for i in items["items"]]

def stats(a):
    ids = my_uploads(a.last)
    _, v = api("https://www.googleapis.com/youtube/v3/videos", {"part": "snippet,statistics", "id": ",".join(ids)})
    for it in v["items"]:
        s = it["statistics"]
        print(f"{int(s.get('viewCount', 0)):>10,} views {int(s.get('likeCount', 0)):>7,} likes {int(s.get('commentCount', 0)):>5} comments  {it['snippet']['publishedAt'][:10]}  {it['snippet']['title']}")

def analytics(params):
    _, r = api("https://youtubeanalytics.googleapis.com/v2/reports", {"ids": "channel==MINE", **params}); return r

def retention(a):
    end = time.strftime("%Y-%m-%d")
    r = analytics({"startDate": "2020-01-01", "endDate": end, "metrics": "audienceWatchRatio", "dimensions": "elapsedVideoTimeRatio", "filters": f"video=={a.video}"})
    with open(a.out, "w") as f:
        f.write("position,retention\n")
        for pos, ratio in r.get("rows", []): f.write(f"{pos * 100:.1f},{ratio * 100:.2f}\n")
    print("wrote", a.out, "- now: python3 vendor/retention.py", a.out)

def hours(a):
    end = time.strftime("%Y-%m-%d"); start = time.strftime("%Y-%m-%d", time.localtime(time.time() - a.days * 86400))
    r = analytics({"startDate": start, "endDate": end, "metrics": "views,averageViewPercentage", "dimensions": "day"})
    import collections, datetime
    by = collections.defaultdict(int)
    for d, v, _ in r.get("rows", []): by[datetime.date.fromisoformat(d).strftime("%a")] += v
    for k, v in sorted(by.items(), key=lambda x: -x[1]): print(f"{k}  {v:,}")
    print("Hour-of-day is not in the API: YouTube Studio -> Analytics -> Audience -> 'When your viewers are on YouTube'.")

def main():
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("auth")
    u = sp.add_parser("upload"); u.add_argument("file"); u.add_argument("--title", required=True); u.add_argument("--description-file")
    u.add_argument("--tags"); u.add_argument("--privacy", default="private", choices=["private", "unlisted", "public"]); u.add_argument("--publish-at")
    s = sp.add_parser("stats"); s.add_argument("--last", type=int, default=20)
    r = sp.add_parser("retention"); r.add_argument("video"); r.add_argument("-o", "--out", default="retention.csv")
    h = sp.add_parser("hours"); h.add_argument("--days", type=int, default=28)
    a = ap.parse_args()
    {"auth": lambda: auth(), "upload": lambda: upload(a), "stats": lambda: stats(a), "retention": lambda: retention(a), "hours": lambda: hours(a)}[a.cmd]()

if __name__ == "__main__":
    main()
