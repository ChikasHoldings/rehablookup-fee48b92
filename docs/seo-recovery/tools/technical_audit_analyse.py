"""Summarise pages.jsonl into findings.json + a printed overview."""
import collections, json, re, sys

D = sys.argv[1]
recs = [json.loads(l) for l in open(f"{D}/pages.jsonl")]
ok = [r for r in recs if r["status"] == 200 and "title" in r]
F = collections.defaultdict(list)
fam = collections.Counter(r["family"] for r in recs)

for r in recs:
    if r["status"] != 200: F["status_not_200"].append((r["path"], r["status"]))
    elif "title" not in r: F["not_html"].append(r["path"])
for r in ok:
    p, t, d = r["path"], r["title"], r["desc"]
    if r.get("xrobots") and "noindex" in r["xrobots"]: F["xrobots_noindex"].append(p)
    rob = " ".join(r["robots"]).lower()
    if "noindex" in rob: F["meta_noindex"].append(p)
    if not r["robots"]: F["no_robots_meta"].append(p)
    if len(r["robots"]) > 1: F["multiple_robots_meta"].append(p)
    canon = r["canonical"]
    want = "https://rehablookup.com" + (p if p != "/" else "/")
    if not canon: F["no_canonical"].append(p)
    elif len(canon) > 1: F["multiple_canonical"].append((p, canon))
    elif canon[0].rstrip("/") != want.rstrip("/"): F["canonical_elsewhere"].append((p, canon[0]))
    if not t: F["no_title"].append(p)
    elif len(t.replace("&amp;", "&")) > 70: F["title_over_70"].append((p, len(t), t))
    elif len(t) < 25: F["title_under_25"].append((p, t))
    if not d: F["no_description"].append(p)
    elif len(d) > 165: F["desc_over_165"].append((p, len(d)))
    elif len(d) < 70: F["desc_under_70"].append((p, len(d), d))
    if r["n_desc"] > 1: F["multiple_descriptions"].append(p)
    if len(r["h1"]) == 0: F["no_h1"].append(p)
    elif len(r["h1"]) > 1: F["multiple_h1"].append((p, r["h1"][:3]))
    if r["h2"] == 0: F["no_h2"].append(p)
    if r["img_no_alt"]: F["img_missing_alt"].append((p, r["img_no_alt"][:5]))
    if r["img_bad_alt"]: F["img_filename_alt"].append((p, r["img_bad_alt"][:3]))
    if r["ld_errors"]: F["jsonld_parse_error"].append(p)
    if not r["ld_types"]: F["no_structured_data"].append(p)
    if not r["og_title"]: F["no_og_title"].append(p)
    if not r["og_image"]: F["no_og_image"].append(p)

# Duplicate titles / descriptions
for key in ("title", "desc"):
    g = collections.defaultdict(list)
    for r in ok:
        if r.get(key): g[r[key].strip().lower()].append(r["path"])
    F[f"duplicate_{key}"] = [(k, v) for k, v in g.items() if len(v) > 1]

# Exact duplicate body text
g = collections.defaultdict(list)
for r in ok:
    if r["words"] >= 30: g[r["text_md5"]].append(r["path"])
F["duplicate_body_exact"] = [v for v in g.values() if len(v) > 1]

# Near-duplicates: simhash hamming <= 3, bucketed by 4 x 16-bit bands
def ham(a, b): return bin(int(a, 16) ^ int(b, 16)).count("1")
bands = collections.defaultdict(list)
for r in ok:
    if r.get("simhash") and r["words"] >= 80:
        for i in range(4): bands[(i, r["simhash"][i * 4:(i + 1) * 4])].append(r)
pairs = set()
for bucket in bands.values():
    if len(bucket) > 400: continue  # ignore huge template-chrome buckets
    for i in range(len(bucket)):
        for j in range(i + 1, len(bucket)):
            a, b = bucket[i], bucket[j]
            if a["text_md5"] != b["text_md5"] and ham(a["simhash"], b["simhash"]) <= 3:
                pairs.add(tuple(sorted((a["path"], b["path"]))))
F["near_duplicate_pairs"] = sorted(pairs)

# Thin content by family
words_by_fam = collections.defaultdict(list)
for r in ok: words_by_fam[r["family"]].append(r["words"])
for r in ok:
    if r["words"] < 250: F["thin_under_250_words"].append((r["path"], r["words"]))

# Internal links: targets not in sitemap and not crawled
crawled = {r["path"].rstrip("/") or "/" for r in recs}
inlinks = collections.Counter()
targets = collections.Counter()
for r in ok:
    for h in set(r.get("internal", [])):
        h = h.rstrip("/") or "/"
        targets[h] += 1
        if h in crawled: inlinks[h] += 1
F["orphans_no_inlinks"] = sorted(p for p in crawled if inlinks[p] == 0 and p != "/")
F["_link_targets_outside_sitemap"] = sorted((h, n) for h, n in targets.items() if h not in crawled)

summary = {
    "urls": len(recs), "html_200": len(ok), "families": fam,
    "words_median_by_family": {k: sorted(v)[len(v) // 2] for k, v in words_by_fam.items()},
    "words_min_by_family": {k: min(v) for k, v in words_by_fam.items()},
    "img_total": sum(r["imgs"] for r in ok),
    "img_missing_alt_total": sum(len(r["img_no_alt"]) for r in ok),
    "img_no_dims_total": sum(r["img_no_dims"] for r in ok),
    "counts": {k: len(v) for k, v in F.items()},
}
json.dump({"summary": summary, "findings": F}, open(f"{D}/findings.json", "w"), indent=1, default=list)
print(json.dumps(summary, indent=1, default=list))
