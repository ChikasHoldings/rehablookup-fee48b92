"""Crawl every sitemap URL on production as Googlebot and record on-page SEO facts.

Output: pages.jsonl (one record per URL). Stdlib only.
Usage: python3 -I crawl.py OUTDIR [BASE]
"""
import hashlib, json, re, sys, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser

OUT = sys.argv[1]
BASE = sys.argv[2] if len(sys.argv) > 2 else "https://rehablookup.com"
UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
SKIP_TEXT = {"script", "style", "noscript", "svg", "template"}
CHROME = {"header", "footer", "nav"}


def get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, dict(r.headers), r.read().decode("utf-8", "replace"), r.geturl()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers or {}), e.read().decode("utf-8", "replace") if e.fp else "", url
        except Exception as e:  # network
            if attempt == 2:
                return 0, {}, str(e), url
            time.sleep(2 * (attempt + 1))


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = None; self._in_title = False
        self.metas = []; self.links = []; self.canon = []
        self.h1 = []; self.h2 = 0; self._h = None; self._hbuf = []
        self.imgs = []; self.ld = []; self._ld = None
        self.hrefs = []; self.stack = []; self.main_depth = 0; self.chrome_depth = 0; self.skip_depth = 0
        self.main_text = []; self.body_text = []; self.has_main = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("meta", "link", "img", "br", "hr", "input", "source", "area", "base", "col", "embed", "param", "track", "wbr"):
            pass
        else:
            self.stack.append(tag)
        if tag == "title" and self.title is None: self._in_title = True; self.title = ""
        elif tag == "meta": self.metas.append(a)
        elif tag == "link":
            if (a.get("rel") or "").lower() == "canonical": self.canon.append(a.get("href"))
        elif tag in ("h1", "h2"):
            if tag == "h2": self.h2 += 1
            self._h = tag; self._hbuf = []
        elif tag == "img":
            self.imgs.append({"src": a.get("src") or a.get("data-src") or "", "alt": a.get("alt"),
                              "hidden": a.get("aria-hidden") == "true" or a.get("role") in ("presentation", "none"),
                              "w": a.get("width"), "h": a.get("height"), "loading": a.get("loading")})
        elif tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._ld = []
        elif tag == "a" and a.get("href"):
            self.hrefs.append(a.get("href"))
        if tag == "main": self.main_depth += 1; self.has_main = True
        if tag in CHROME: self.chrome_depth += 1
        if tag in SKIP_TEXT: self.skip_depth += 1

    def handle_endtag(self, tag):
        if tag == "title": self._in_title = False
        if tag == self._h:
            if tag == "h1": self.h1.append(" ".join("".join(self._hbuf).split()))
            self._h = None
        if tag == "script" and self._ld is not None:
            self.ld.append("".join(self._ld)); self._ld = None
        if tag == "main": self.main_depth = max(0, self.main_depth - 1)
        if tag in CHROME: self.chrome_depth = max(0, self.chrome_depth - 1)
        if tag in SKIP_TEXT: self.skip_depth = max(0, self.skip_depth - 1)
        if self.stack and self.stack[-1] == tag: self.stack.pop()

    def handle_data(self, d):
        if self._in_title: self.title += d
        if self._h: self._hbuf.append(d)
        if self._ld is not None: self._ld.append(d); return
        if self.skip_depth: return
        if self.main_depth: self.main_text.append(d)
        if not self.chrome_depth: self.body_text.append(d)


def simhash(words, k=5):
    v = [0] * 64
    sh = [" ".join(words[i:i + k]) for i in range(max(1, len(words) - k + 1))]
    for s in sh:
        h = int.from_bytes(hashlib.blake2b(s.encode(), digest_size=8).digest(), "big")
        for i in range(64):
            v[i] += 1 if (h >> i) & 1 else -1
    return sum(1 << i for i in range(64) if v[i] > 0)


def family(path):
    rules = [
        (r"^/$", "home"), (r"^/center/", "facility"),
        (r"^/rehab-centers/[^/]+/[^/]+/[^/]+", "county/city-sub"), (r"^/rehab-centers/[^/]+/[^/]+$", "city hub"),
        (r"^/rehab-centers/[^/]+$", "state hub"), (r"^/treatment-types/[^/]+/[^/]+/[^/]+$", "treatment x city"),
        (r"^/treatment-types/[^/]+/[^/]+$", "treatment x state"), (r"^/treatment-types", "treatment hub"),
        (r"^/insurance/[^/]+/[^/]+$", "insurance x state"), (r"^/insurance", "insurance"),
        (r"^/resources/category", "resource category"), (r"^/resources/", "article"), (r"^/resources$", "resources hub"),
        (r"^/provider-guides/", "provider guide"), (r"^/providers/", "provider resources"),
        (r"^/best-rehab-centers-in-", "best-in-state"), (r"-near-me$", "near-me"), (r"^/county/|-county", "county"),
    ]
    for rx, name in rules:
        if re.search(rx, path): return name
    return "other"


def analyse(url):
    status, headers, html, final = get(url)
    path = re.sub(r"^https?://[^/]+", "", url) or "/"
    rec = {"url": url, "path": path, "family": family(path), "status": status,
           "final": final, "xrobots": headers.get("X-Robots-Tag") or headers.get("x-robots-tag"),
           "bytes": len(html)}
    if status != 200 or "<html" not in html[:2000].lower():
        rec["error"] = html[:200] if status == 0 else None
        return rec
    p = Page()
    try:
        p.feed(html)
    except Exception as e:
        rec["parse_error"] = str(e)
    m = {}
    for a in p.metas:
        key = (a.get("name") or a.get("property") or "").lower()
        if key: m.setdefault(key, []).append(a.get("content") or "")
    text = " ".join((p.main_text if p.has_main and p.main_text else p.body_text))
    words = re.findall(r"[A-Za-z0-9']+", text.lower())
    ld_types, ld_errors = [], 0
    for blob in p.ld:
        try:
            j = json.loads(blob)
            items = j if isinstance(j, list) else (j.get("@graph") or [j])
            for it in items:
                t = it.get("@type") if isinstance(it, dict) else None
                ld_types.extend(t if isinstance(t, list) else [t] if t else [])
        except Exception:
            ld_errors += 1
    internal = sorted({re.sub(r"[#?].*$", "", h) for h in p.hrefs
                       if h.startswith("/") and not h.startswith("//")} |
                      {re.sub(r"^https?://(www\.)?rehablookup\.com", "", re.sub(r"[#?].*$", "", h)) or "/"
                       for h in p.hrefs if re.match(r"^https?://(www\.)?rehablookup\.com", h)})
    rec.update({
        "title": " ".join((p.title or "").split()),
        "desc": (m.get("description") or [None])[0],
        "n_desc": len(m.get("description", [])),
        "robots": m.get("robots", []),
        "canonical": p.canon,
        "og_title": bool(m.get("og:title")), "og_image": bool(m.get("og:image")),
        "h1": p.h1, "h2": p.h2,
        "imgs": len(p.imgs),
        "img_no_alt": [i["src"][:120] for i in p.imgs if i["alt"] is None and not i["hidden"]],
        "img_empty_alt": [i["src"][:120] for i in p.imgs if i["alt"] is not None and not i["alt"].strip() and not i["hidden"]],
        "img_bad_alt": [f'{i["src"][:80]} :: {i["alt"]}' for i in p.imgs if i["alt"] and re.search(r"\.(jpe?g|png|webp|gif|svg)$|^(image|img|photo|picture|logo)\d*$|^IMG_", i["alt"].strip(), re.I)],
        "img_no_dims": sum(1 for i in p.imgs if not (i["w"] and i["h"])),
        "ld_types": ld_types, "ld_errors": ld_errors,
        "words": len(words),
        "simhash": format(simhash(words), "016x") if len(words) >= 5 else None,
        "text_md5": hashlib.md5(" ".join(words).encode()).hexdigest(),
        "internal": internal,
    })
    return rec


def sitemap_urls():
    _, _, idx, _ = get(f"{BASE}/sitemap-index.xml")
    urls = []
    for sm in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", idx):
        _, _, xml, _ = get(sm)
        urls += re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", xml)
    return list(dict.fromkeys(urls))


if __name__ == "__main__":
    urls = sitemap_urls()
    print(f"{len(urls)} sitemap URLs", flush=True)
    lock = threading.Lock(); done = [0]
    with open(f"{OUT}/pages.jsonl", "w") as fh, ThreadPoolExecutor(10) as ex:
        for rec in ex.map(analyse, urls):
            with lock:
                fh.write(json.dumps(rec) + "\n"); done[0] += 1
                if done[0] % 500 == 0: print(f"{done[0]}/{len(urls)}", flush=True)
    print("done", flush=True)
