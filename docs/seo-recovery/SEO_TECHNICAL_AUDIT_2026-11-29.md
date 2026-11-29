# Technical SEO Audit — 2026-11-29

Full crawl of every URL in the production sitemaps (`sitemap-index.xml`: `sitemap.xml`, `sitemap-facilities.xml`, `sitemap-extras.xml`) as Googlebot, followed by fixes in [ChikasHoldings/rehablookup-fee48b92#114](https://github.com/ChikasHoldings/rehablookup-fee48b92/pull/114).

Tools (reproducible, stdlib Python): `docs/seo-recovery/tools/technical_audit_crawl.py` (crawler) and `technical_audit_analyse.py` (findings). Baseline findings: `docs/seo-recovery/data/audit-2026-11-29/findings-before.json`.

## 1. Scope and method

* 7,001 sitemap URLs fetched with the Googlebot user agent, 10 at a time, from production (`https://rehablookup.com`).
* Per page: HTTP status, `X-Robots-Tag`, `<title>`, meta description, robots meta, canonical, Open Graph, H1/H2, every `<img>` (alt present / empty / filename-like, width/height), JSON-LD (parse errors, node types), internal links, main-content word count, an MD5 of the body text (exact duplicates) and a 64-bit SimHash of 5-word shingles (near duplicates, Hamming distance ≤ 3).
* Pages grouped by template family (facility, city hub, county hub, state hub, treatment × state/city, insurance × state, best-in-state, near-me, articles, provider guides, other).
* Site-wide checks: HTTP→HTTPS, www→apex, trailing slash, case, unknown URLs, query strings, `robots.txt`.

## 2. Results before fixes

### Healthy (no action needed)

| Check | Result |
|---|---|
| Status | 7,001 / 7,001 returned 200 |
| Accidental noindex | 0 (meta robots or `X-Robots-Tag`) |
| Canonical | 0 missing, 0 multiple, 0 pointing elsewhere |
| H1 | 0 missing, 0 multiple |
| H2 | 0 pages without |
| JSON-LD parse errors | 0 |
| Image alt text | 19,416 images, **0 missing alt**, 0 filename-style alt. Six intentionally empty alts in source are decorative logos/avatars next to the visible name (correct) |
| Exact duplicate bodies | 0 |
| Redirects | `http://` → 308 https, `www.` → 301 apex, trailing slash → 308, unknown URLs → 404, `/center/<unknown>` → 404 |
| `robots.txt` | Search and AI crawlers allowed; only private/auth paths, tracking parameters and `/resources?category=` disallowed |

### Issues found

| # | Issue | Pages | Severity |
|---|---|---|---|
| 1 | **Thin pages served to crawlers.** These families were excluded from crawler snapshots, so Google got short generator HTML instead of the app page: insurance × state (median 156 words), near-me (135), best-in-state (70), `/us-rehab/*` (~50), `/providers/resources` (61, with a garbled heading "Resources — Providers Resources — Providers") | 788 under 250 words | High |
| 2 | **`/best-rehab-centers-in-usa` broken.** The best-in-state route read "usa" as a state: visitors saw "State not found", crawlers a 50-word stub | 1 | High |
| 3 | **Duplicate county hubs.** 133 counties published at two URLs (`/county/el-paso` and `/county/el-paso-co`), same page, each self-canonical, both in the sitemap | 266 (122 duplicate titles, 118 duplicate descriptions, 270 near-duplicate pairs) | High |
| 4 | **Duplicate structured data.** The SEO component and page components each emitted JSON-LD: ~1,590 pages had two `FAQPage` nodes (Search Console "Duplicate field FAQPage", which drops the FAQ rich result); ~2,300 had 2–3 `BreadcrumbList`; insurer hubs had four `MedicalWebPage` | ~2,300 | High |
| 5 | **Orphan pages.** No internal link from any other sitemap page: best-in-state (40), near-me (29), treatment guides (89), provider guides (12), counties (23 after removing aliases), others | 203 | Medium |
| 6 | **Invented figures** on near-me and landing pages: "12+ centers nearby", "< 2 hours average response", "94% accept insurance", "Limited beds available", "4.8★ directory rating"; hub tiles labelled every listing (unclaimed included) as "Verified Centers" | near-me, hubs, landing pages | Medium |
| 7 | **Pricing statements contradicted the product:** "We will never accept payment to rank facilities higher", "organic rankings are never sold" (Featured and Pro placements are paid) | About, FAQ, landing pages | Medium |
| 8 | **Retired concierge features still promised:** "our team verifies your benefits", "speak with our specialists", "get personalized help", "our team will check your coverage and match you", insurance-verification tool links, international concierge ("Apply for Treatment", 24-hour response) | FAQ, How it works, hubs, insurer pages, international | Medium |
| 9 | Meta descriptions over 165 characters (best-in-state 40, provider guides 26) and cut mid-word by `SEO.tsx` | 77 | Low |
| 10 | Missing `og:image` / `og:title` (provider guides, `/provider-support`) | 11 | Low |
| 11 | Facility titles over 70 characters (collision fallback from the short-title rule) | 16 | Low (accepted) |
| 12 | Images without width/height attributes (layout shift risk) | 13,632 of 19,416 | Low (open) |

Word counts by family (median / minimum, before): facility 682/264, city hub 1,188/927, county 1,358/522, state hub 2,458/1,362, treatment × state 2,022/469, treatment × city 673/458, article 937/793, provider guide 547/458, **insurance × state 156/82, near-me 135/49, best-in-state 70/51**.

## 3. Fixes (PR #114)

| # | Fix | How |
|---|---|---|
| 1 | Every advertised page family is snapshotted: best-in-state (51), national near-me (58), every insurer × state (800, owner: "keep and build"), `/us-rehab` (18), `/providers/resources` | `scripts/_crawler-snapshot-routes.mjs`. Insurer pages with no listing naming the insurer now label the list as other programs in the state (`listHeading`/`listNote` on `SEOLandingTemplate`) |
| 1a | Near-me state links pointed at 580 deleted `/{topic}-near-me/{state}` URLs (caught by the build's `check-retired-pages --links`) | `GenericNearMePage`, `SubstanceRehabNearMe` use `consolidatedHref` |
| 2 | New national page `/best-rehab-centers-in-usa` | `src/pages/seo/BestRehabCentersUSA.tsx`: programs nationwide (Pro and Featured first, labelled as paid), levels of care, licensing and accreditation, paying for treatment, in-state vs travel, links to all state pages, FAQs |
| 3 | One URL per county | `src/data/countySlugAliases.mjs` (generated, drift-tested); `middleware.ts` 301s the 197 short slugs; 133 stale alias files removed; `generate-sitemaps` drops them |
| 4 | One `FAQPage` / `BreadcrumbList` / page node per page | `scripts/lib/dedupe-jsonld.mjs` in the snapshot renderer (FAQ questions merged, each once; longest breadcrumb kept) |
| 5 | `/site-index` HTML sitemap of every published page (except facility profiles, linked from city hubs), linked from both footers; state hubs link their best-in-state page | `scripts/generate-site-index.mjs` (runs after `generate:sitemaps`, also in CI) |
| 6 | Counts and invented figures removed | "Listed Programs" / "Listed Facilities" with real counts; fake percentages, response times, bed availability, rating removed |
| 7 | Pricing statements corrected | Featured and Pro placements described as paid and labelled |
| 8 | Concierge promises removed | Facilities still receive inquiries directly from their listings |
| 9 | `fitDescription` trims descriptions to 160 characters at a word | `src/lib/seo/pageTitle.ts`, `SEO.tsx`, provider guide pages |
| 10 | `og:image` / `og:title` added | provider guide template, `/provider-support` |
| — | Florida best-in-state FAQ claimed "the nation's largest recovery community" (build's `check-no-fake-inventory`) | Reworded |

Owner decisions applied: commercial insurer × state and near-me pages kept and built (not deleted). Verification and trust wording kept as it was (owner: claimed listings are verified by their facility owners; unclaimed listings show as unclaimed); only the count corrections, the pricing corrections and the concierge/lead/seeker removals were kept. One sentence on near-me pages ("connect with verified {type} centers near you") now reads "including verified listings managed by their facilities", because it described every nearby listing, unclaimed ones included.

Guards: `check-trust-claims` bans verified-centre counts, invented response/bed figures and "never accept payment to rank"; tests cover county aliases, the site index, JSON-LD dedupe and `fitDescription` (1,277 tests).

## 4. Verification

* Preview builds: every build check passed on the final head (`check-retired-pages --links`, `check-trust-claims` on 3,205 crawler snapshots, `check-no-fake-inventory`, sitemap coverage, internal links). Four intermediate builds failed and were fixed in the PR: near-me links to 580 deleted pages, the Florida "nation's largest" claim, one restored near-me sentence, and CI not building `/site-index`.
* Production, as Googlebot, after the deploy of `27571f0` (merge of #114): spot checks of every changed family, then a full crawl of all 6,869 sitemap URLs with the same tools (results below; `docs/seo-recovery/data/audit-2026-11-29/findings-after.json`).
* IndexNow: 7,002 URLs (all 6,869 live sitemap URLs and the 133 county aliases now answering 301) submitted to api.indexnow.org, Bing and Yandex: HTTP 200 from all three.

## 5. After (production, 2026-11-29)

| Check | Before | After |
|---|---|---|
| Sitemap URLs | 7,001 | 6,869 (133 duplicate county URLs removed, `/site-index` added) |
| Non-200 / noindex / canonical issues | 0 | 0 |
| Images missing alt | 0 of 19,416 | 0 of 28,802 (more images now reach crawlers) |
| Pages under 250 words | 788 | 4 (`/contact`, `/provider-support`, `/news`, one article category; utility pages) |
| Orphan pages (no internal link) | 203 | **0** |
| Pages with more than one FAQPage | ~1,590 | **0** |
| Pages with more than one BreadcrumbList | ~2,300 | **0** |
| Duplicate titles | 122 | 4 |
| Duplicate descriptions | 118 | 0 |
| Descriptions over 165 characters | 77 | 2 |
| Missing og:image | 11 | 0 |
| `/best-rehab-centers-in-usa` | "State not found" / 50 words | national page, 3,197 words |
| County alias (e.g. `/county/el-paso`) | 200, duplicate | 301 → `/county/el-paso-co` |

Median words by family after: insurance × state 2,940 (was 156), best-in-state 2,446 (70), near-me 1,666 (135), `/providers/resources` 972 (61); unchanged families as before (state hub 2,459, treatment × state 2,022, county 1,330, city hub 1,187, article 949, facility 682).

## 6. Open items

* **Near-duplicates among insurer × state pages:** 380 of the 529 near-duplicate pairs are insurer × state pages for the same state. With few listings naming commercial insurers, pages for different insurers in one state show the same state programs and a shared coverage template. Kept by owner decision; the next lever is insurer-specific content per state, or consolidating commercial insurers per state.
* **3 county pairs still duplicated** (`/county/jackson` and `/county/jackson-ms-co` in Mississippi, `madison`/`madison-ms-co`, Ohio `hamilton`/`hamilton-oh-co`): the alias rule strips one suffix segment; these canonical slugs carry two. Add these short forms to the alias map.
* 108 pages still carry more than one MedicalWebPage node (articles and pages whose JSON-LD uses a multi-type `@type`); harmless but redundant.
* 2 descriptions over 165 characters (`/site-index`, one facility) and 2 under 70 (two articles).

* Images without width/height attributes: 13,632 of 19,416 before, 21,716 of 28,802 after (more pages now render their listing cards for crawlers). Mostly facility cards and hero images in shared components; add intrinsic sizes to reduce layout shift (Core Web Vitals).
* 16 facility titles over 70 characters (kept long so sibling locations stay unique).
* Insurer × state pages for commercial insurers list few or no programs naming the insurer (5 facilities list Aetna, 5 Cigna, 1 each BCBS/UHC/Humana); the pages now say so and show other programs in the state.
* Provider promo banners can link to the retired concierge add-on page.
* Google Search Console: resubmit `sitemap-index.xml` (Google does not use IndexNow).
