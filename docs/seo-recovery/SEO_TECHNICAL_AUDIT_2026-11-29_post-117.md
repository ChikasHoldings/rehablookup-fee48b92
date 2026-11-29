# Technical SEO audit of production, after PR #117 (2026-11-29, evening)

Second production audit of the day, run after the duplicate-page fixes (PRs #116 and #117) were deployed. It uses the same crawler and analysis as the morning audit (`SEO_TECHNICAL_AUDIT_2026-11-29.md`; tools in `docs/seo-recovery/tools/technical_audit_*.py`), so the numbers compare directly.

**Scope.**
* Every URL in `sitemap-index.xml` on https://rehablookup.com, fetched as Googlebot: 6,639 URLs (`sitemap.xml` 2,830, `sitemap-facilities.xml` 3,796, `sitemap-extras.xml` 13).
* Every internal link target found on those pages that is not in the sitemap: 779.
* Site-level checks: host and protocol redirects, error pages, robots.txt, headers, sitemaps.
* A mobile performance sample of six templates in Chromium (Moto G4 profile, 150 ms RTT and 1.6 Mbps, 4× CPU slowdown).

**Not measured.** Real-user Core Web Vitals: the PageSpeed Insights API refused unauthenticated requests (daily quota), and there is no CrUX key. The lab numbers below are indicative, not field data.

Data: `docs/seo-recovery/data/audit-2026-11-29-post117/`.

## Scorecard (sitemap URLs)

| Check | Morning audit (after PR #114) | Now | |
|---|---|---|---|
| URLs crawled | 6,869 | 6,639 | 225 insurer pages deleted (#117), 5 duplicates redirected (#116) |
| HTTP 200 / redirect / error | all 200 | all 200 | ✅ |
| Canonical present and self-referencing | all | all 6,639 | ✅ |
| `noindex` (meta or header) | 0 | 0 | ✅ |
| Exactly one H1 | all | all 6,639 | ✅ |
| Exactly one meta description / og:image present | all | all | ✅ |
| Duplicate titles | 4 | **0** | ✅ fixed by #116 |
| Duplicate descriptions / exact duplicate bodies | 0 / 0 | 0 / 0 | ✅ |
| Near-duplicate pairs (simhash ≤ 3) | 529 | **317** | ▼ 40%; see finding 4 |
| Thin (< 250 words) | 4 | 4 | `/contact`, `/provider-support`, `/news`, `/resources/category/mental-health` (utility pages) |
| Orphans (no internal inlinks) | 0 | 0 | ✅ |
| JSON-LD parse errors | 0 | 0 | ✅ |
| Pages with a repeated JSON-LD type | 108 MedicalWebPage | 108 MedicalWebPage (articles), 48 Service (near-me) | low |
| Images without alt | 0 | 0 | ✅ |
| Images without width/height | 21,716 / 28,802 | 18,937 / 25,563 | finding 7 |
| Titles > 70 characters | 16 | 16 | facility names (long legal names) |
| Descriptions < 70 / > 165 characters | 2 / 2 | 2 / 2 | low |

Median words by family: insurer × state 3,003; state hub 2,459; best-in-state 2,446; treatment × state 2,022; county 1,330; city hub 1,187; facility 682; treatment × city 673.

## Findings

| # | Finding | Pages | Severity |
|---|---|---|---|
| 1 | **Legacy treatment × state URLs answer 200 with the empty app shell.** `/{alcohol-rehabilitation, drug-rehabilitation, detox-programs, dual-diagnosis-treatment, inpatient-rehabilitation, outpatient-rehabilitation}-{state}` are the old addresses of `/treatment-types/{type}/{state}`. 14 of the linked ones 301 (`vercel.json`); **286** serve the shell to Googlebot: homepage title "Find Drug & Alcohol Rehab Centers Near You", **no canonical**, `index, follow`. The SPA then redirects in the browser. Kept pages link them: the "Treatment Types" block of `SmartInternalLinks` on every state hub (`pageType="state"`) builds `/${slug…}-${state}`. 294 distinct link targets. Google sees hundreds of identical indexable shells, and internal link equity goes to them instead of the real pages. | 286 URLs, linked from 50 state hubs and others | **High** |
| 2 | **The 23 draft provider guides are public and indexable as empty shells.** `/providers/resources/{slug}` (the rebuilt guides awaiting owner review) answer 200 with the generic shell, no canonical, `index`; the `/providers/resources` hub links all 23. | 23 | **High** (until reviewed and published, or unlinked) |
| 3 | **436 indexable location hubs are outside the sitemap.** 397 city and 39 county hubs (e.g. `/rehab-centers/alabama/auburn`) answer 200 with a correct title, H1 and canonical, are linked from state and county hubs, but are not in the sitemap. Sampled pages have 164–180 words and no listings. Either they are built out (listings or more local content) and added to the sitemap, or, under the owner rule "build them correctly or delete them", deleted (410) and unlinked. Owner decision. | 436 | **Medium** |
| 4 | **Near-duplicates remain in two families.** (a) 99 county × county pairs in the same state: a county with few listings shows the same 12 statewide programs (`CountyPage.tsx` state fallback), so only about 20% of the text is county-specific (Baldwin vs Tuscaloosa, AL: 307 of 1,534 words unique). (b) 170 insurer × state pairs, 156 in the same state: when no listing names the insurer, the page shows the same statewide fallback list; about 43% is unique (Ambetter vs Oscar in Texas). | 99 + 170 pairs | **Medium** |
| 5 | **Every `sitemap.xml` URL has lastmod = build date** (2,830 × 2026-11-29). A lastmod that changes on every build carries no signal; Google stops trusting it. Use the content's real change date (data `updated_at`, article `dateModified`). | 2,830 | Medium |
| 6 | **Slow first render for visitors (lab).** Crawlers get the prerendered snapshot, but visitors get the SPA shell: the LCP element (the H1) renders only after the JS bundle (282 KB main chunk; ~790 KB JS on a city hub) downloads and runs. Throttled mobile: FCP 4.3–4.8 s; LCP 4.8 s (home), 5.4 s (city hub), 6.1 s (state hub, insurer × state, best-in-state), 7.9 s (facility). Google's "good" LCP is ≤ 2.5 s. Core Web Vitals come from real visitors, so this is what Google scores. Options: serve the prerendered HTML to everyone and hydrate; defer gtag (179 KB); drop the `<link rel="prefetch" href="/search-results">` that every page fetches; smaller route chunks. CLS is fine (0–0.17; city hub 0.168 is "needs improvement"). | all templates | **Medium** (High if field data confirms) |
| 7 | **Images without width/height.** 18,937 of 25,563 images (insurer × state 6,901; county 3,797; treatment × state 2,133; city hub 1,642): mostly facility card and hero images in shared components. They add layout shift. | 18,937 | Low |
| 8 | **Redirect chains of 2 hops** for `http://www.` URLs and for `http://` + trailing slash: Vercel upgrades to HTTPS first (308), then the host or slash rule (301/308). Single-variant requests take 1 hop. Fixable only in the Vercel domain configuration (redirect `www` at the edge to the HTTPS apex); low impact. | host variants | Low |
| 9 | **Links to redirects and 404s.** 22 internal links point at redirects (e.g. `/rehab-centers` → `/locations`, `/provider-signup`, `/treatment-types/dual-diagnosis`, `/us-rehab/detox-usa`); 2 point at 404s: `/us-rehab/holistic-rehab-america` (from `/us-rehab`) and `/resources/trauma-informed-care-guide` (from `/resources/treatment-center-staff-training`). | 24 links | Low |
| 10 | **Other shell URLs that are linked**: `/authors`, `/authors/*` (3), `/compare`, `/how-we-make-money`, `/search-results`, `/login` and `/provider/onboarding` serve the shell without a canonical. `/login` and `/provider/onboarding` are disallowed in robots.txt; the author and info pages are not. | 9 | Low |
| 11 | **Duplicate JSON-LD types.** 108 articles carry two `MedicalWebPage` nodes; 48 near-me and other pages two `Service` nodes. Valid, but redundant; the snapshot de-duplicator could merge `Service` the way it merges `FAQPage`. | 156 | Low |
| 12 | **robots.txt** blocks `/*?utm_*`, `?gclid`, `?msclkid`. Those URLs already carry the clean canonical, so blocking only stops Google from seeing it. The header comments are stale ("5187 URLs included"). `Crawl-delay` is ignored by Google. | — | Low |
| 13 | **Wording**: the county fallback says "showing 12 **verified** facilities across {state}" for any listing, including unclaimed ones (`CountyPage.tsx:316`). The owner rule is that a listing is verified once its owner has claimed it. | county hubs | Owner decision |

## Checks that passed

* `http://` → `https://` (308) and `www` → apex (301); trailing slash 308 to the slashless canonical; unknown paths, unknown facilities and unknown states return 404; deleted pages return 410.
* Query strings (`?utm_source=`) render with the clean canonical.
* HSTS (2 years, preload), `X-Content-Type-Options`, `X-Frame-Options`, CSP present.
* `sitemap-index.xml` lists three valid sitemaps; IndexNow key file and `llms.txt` answer 200.
* Every sitemap URL: 200, self-canonical, indexable, one H1, one description, og:image, alt text on every image.

## Recommended order

1. Finding 1: 301 all `/{type}-rehabilitation-{state}` legacy URLs to `/treatment-types/{type}/{state}` in middleware (a true move), and fix `SmartInternalLinks` to link the canonical URL. One PR, high value.
2. Finding 2: unlink the 23 drafts from `/providers/resources` and answer 404 until the owner publishes them (or publish the reviewed ones).
3. Finding 9: fix the 24 links to redirects and 404s.
4. Finding 3: owner decision on the 436 thin hubs (build out or delete).
5. Finding 4: county and insurer pages without direct listings: show nearby counties or the insurer's statewide context instead of the same statewide list, or omit the list.
6. Findings 5, 6 and 7: real lastmod dates; visitor performance (serve prerendered HTML to everyone, defer analytics, image dimensions).
