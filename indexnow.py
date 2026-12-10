"""Submit loftchart.com URLs to IndexNow (Bing, Yandex, Seznam, Naver, Yep).

Bing is where almost all of loftchart's search traffic comes from, and
IndexNow gets new and changed pages into its index within hours instead of
waiting for a recrawl. The key file lives at static/<KEY>.txt, so it is
copied to the site root on every build.

    python3 indexnow.py                 # every URL in docs/sitemap.xml
    python3 indexnow.py /a/ /b/         # just these paths
    python3 indexnow.py --since 2026-12-01   # sitemap URLs with lastmod >= date

Run it after the change is live on loftchart.com (GitHub Pages has deployed),
otherwise the engines fetch the old page.
"""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://loftchart.com"
HOST = "loftchart.com"
KEY = "e529492a0648480b8c59df3e7cef0d0a"
ENDPOINT = "https://api.indexnow.org/indexnow"
BATCH = 10000  # protocol maximum per request


def sitemap_urls(since=None):
    xml = open(os.path.join(ROOT, "docs", "sitemap.xml"), encoding="utf-8").read()
    out = []
    for loc, mod in re.findall(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", xml):
        if since is None or mod >= since:
            out.append(loc)
    return out


def submit(urls):
    for i in range(0, len(urls), BATCH):
        chunk = urls[i:i + BATCH]
        body = json.dumps({"host": HOST, "key": KEY,
                           "keyLocation": f"{SITE}/{KEY}.txt",
                           "urlList": chunk}).encode()
        req = urllib.request.Request(
            ENDPOINT, data=body, method="POST",
            headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                print(f"{len(chunk)} URLs -> HTTP {r.status}")
        except urllib.error.HTTPError as e:
            print(f"{len(chunk)} URLs -> HTTP {e.code}: {e.read().decode()[:300]}",
                  file=sys.stderr)
            sys.exit(1)


def main(argv):
    if len(argv) >= 2 and argv[0] == "--since":
        urls = sitemap_urls(argv[1])
    elif argv:
        urls = [SITE + (p if p.startswith("/") else "/" + p) for p in argv]
    else:
        urls = sitemap_urls()
    if not urls:
        print("Nothing to submit.")
        return
    submit(urls)


if __name__ == "__main__":
    main(sys.argv[1:])
