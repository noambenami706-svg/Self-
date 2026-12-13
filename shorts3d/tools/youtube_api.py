#!/usr/bin/env python3
"""youtube_api.py - connect to YOUR channel with the official YouTube APIs (OAuth, your own Google project).

    python3 youtube_api.py auth                         # once, on a computer with a browser (Desktop-app client)
    python3 youtube_api.py auth --device                # cloud session: open google.com/device, type the code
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

Cloud-session setup (what Claude uses): create the OAuth client as "TVs and Limited Input devices" instead.
The client ID goes in ~/.config/shorts-studio/client_id; the client ID + secret are saved once through the
session's secure credential form as Basic auth for oauth2.googleapis.com, so the secret never touches disk
or chat. The refresh token lives in token.json inside the container: a new container means `auth --device` again.

IMPORTANT: Google locks videos uploaded through an UNVERIFIED API project to private until the project
passes Google's API audit. Until then use `upload --privacy private` to stage the video with all its
metadata only as a preview: such videos are LOCKED private (Studio cannot make them public). Until the audit
passes, publish by uploading the MP4 from the YouTube app; use this tool for stats and research.
Quota: an upload costs 1600 of the 10,000 daily units (~6 uploads/day).
"""
import argparse, urllib.error, http.server, json, os, sys, threading, time, urllib.parse, urllib.request, webbrowser

CFG = os.path.expanduser("~/.config/shorts-studio")
SECRET, TOKEN = os.path.join(CFG, "client_secret.json"), os.path.join(CFG, "token.json")
SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly"

CLIENT_ID = os.path.join(CFG, "client_id")   # cloud mode: only the (public) client ID lives here

def client():
    """Local mode: client_secret.json. Cloud mode: client ID file/env, and the client SECRET is never on disk -
    the session's network proxy injects it as HTTP Basic auth on oauth2.googleapis.com (Google accepts
    client_secret_basic)."""
    if os.path.exists(SECRET):
        d = json.load(open(SECRET)); return d.get("installed") or d.get("web")
    cid = os.environ.get("YT_CLIENT_ID") or (open(CLIENT_ID).read().strip() if os.path.exists(CLIENT_ID) else None)
    if not cid: sys.exit("No client: put client_secret.json in ~/.config/shorts-studio, or the client ID in "
                         "~/.config/shorts-studio/client_id (cloud mode, secret injected by the proxy).")
    return {"client_id": cid, "client_secret": None}

def post_form(url, data):
    data = {k: v for k, v in data.items() if v is not None}
    h = {}
    if "client_secret" not in data and "oauth2.googleapis.com" in url:
        h["Authorization"] = "Basic cHJveHk6aW5qZWN0ZWQ="   # placeholder; the proxy replaces it with the real one
    req = urllib.request.Request(url, urllib.parse.urlencode(data).encode(), headers=h)
    try: return json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        try: return {"_status": e.code, **json.loads(body)}
        except ValueError: return {"_status": e.code, "error": body[:300]}

DEVICE_SCOPES = ["https://www.googleapis.com/auth/youtube", "https://www.googleapis.com/auth/yt-analytics.readonly"]

def auth_device():
    """Sign in from any phone/computer: open google.com/device and type the code. Nothing is pasted back."""
    c = client()
    for scopes in (DEVICE_SCOPES, DEVICE_SCOPES[:1]):       # Analytics may not be allowed on the device flow
        d = post_form("https://oauth2.googleapis.com/device/code", {"client_id": c["client_id"], "scope": " ".join(scopes)})
        if "device_code" in d: break
        print("device/code refused:", d.get("error"), d.get("error_description", ""), file=sys.stderr)
    else: sys.exit(1)
    print(f"\n  Open {d['verification_url']}  and enter code:  {d['user_code']}\n  (scopes: {' '.join(s.rsplit('/',1)[1] for s in scopes)})", flush=True)
    wait, end = d.get("interval", 5), time.time() + d.get("expires_in", 1800)
    while time.time() < end:
        time.sleep(wait)
        t = post_form("https://oauth2.googleapis.com/token", {"client_id": c["client_id"], "client_secret": c["client_secret"],
                      "device_code": d["device_code"], "grant_type": "urn:ietf:params:oauth:grant-type:device_code"})
        if "refresh_token" in t:
            os.makedirs(CFG, exist_ok=True); json.dump(t, open(TOKEN, "w")); os.chmod(TOKEN, 0o600)
            print("Connected. Saved", TOKEN)
            try:
                _, me = api("https://www.googleapis.com/youtube/v3/channels", {"part": "snippet,statistics", "mine": "true"})
                if not me.get("items"):
                    print("WARNING: this Google account has no YouTube channel. Create one at youtube.com/create_channel, "
                          "or sign in again (auth --device) and pick the channel's Brand Account.")
                for ch in me.get("items", []):
                    print(f"Channel: {ch['snippet']['title']}  ({ch['statistics'].get('subscriberCount','?')} subscribers)")
            except Exception as e: print("connected, but channel lookup failed:", e)
            return
        if t.get("error") == "slow_down": wait += 5
        elif t.get("error") != "authorization_pending": sys.exit(f"auth failed: {t}")
    sys.exit("code expired - run auth --device again")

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

_tok = {}
def access_token():
    if _tok.get("exp", 0) > time.time() + 60: return _tok["at"]
    c, t = client(), json.load(open(TOKEN))
    r = post_form("https://oauth2.googleapis.com/token", {"client_id": c["client_id"], "client_secret": c["client_secret"],
                  "refresh_token": t["refresh_token"], "grant_type": "refresh_token"})
    if "access_token" not in r: sys.exit(f"token refresh failed: {r}  (run auth --device again)")
    _tok.update(at=r["access_token"], exp=time.time() + r.get("expires_in", 3600)); return _tok["at"]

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
    ap_auth = sp.add_parser("auth"); ap_auth.add_argument("--device", action="store_true", help="code-on-google.com/device sign-in (cloud sessions)")
    u = sp.add_parser("upload"); u.add_argument("file"); u.add_argument("--title", required=True); u.add_argument("--description-file")
    u.add_argument("--tags"); u.add_argument("--privacy", default="private", choices=["private", "unlisted", "public"]); u.add_argument("--publish-at")
    s = sp.add_parser("stats"); s.add_argument("--last", type=int, default=20)
    r = sp.add_parser("retention"); r.add_argument("video"); r.add_argument("-o", "--out", default="retention.csv")
    h = sp.add_parser("hours"); h.add_argument("--days", type=int, default=28)
    a = ap.parse_args()
    {"auth": lambda: auth_device() if a.device else auth(), "upload": lambda: upload(a), "stats": lambda: stats(a), "retention": lambda: retention(a), "hours": lambda: hours(a)}[a.cmd]()

if __name__ == "__main__":
    main()
