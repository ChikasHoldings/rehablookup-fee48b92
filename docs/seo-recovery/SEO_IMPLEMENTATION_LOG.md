# SEO Implementation Log — RehabLookup

Append-only log. Each entry records what changed, where, how it was tested, and known issues. Recommendations that have not been executed do **not** belong here; they go in `SEO_PHASE_HANDOFF.md`.

---

## 2026-11-30 · County and insurer pages without statewide fallbacks, real sitemap lastmod, mobile load, image dimensions, GA title (PR #123)

Owner: "complete: What's left" (four items left after the 2026-11-29 audit follow-ups). The GA title fix was added at the owner's request ("Do this task here").

### Changed
* **County pages** (`src/pages/CountyPage.tsx`, `scripts/generate-county-pages.mjs`).
  * Listings are matched by ZIP code as well as by city name.
    * ZIP-to-county comes from the US Census 2020 ZCTA relationship file, assigned to the county holding most of each ZCTA's land.
    * Neighbours come from Census county adjacency (2024, plus 2010 for Connecticut's former counties).
    * Generated into `src/data/countyGeo.mjs` by `scripts/generate-county-geo.mjs`: 465 counties, 11,980 ZIPs.
  * A county with fewer than three listings shows its neighbouring counties' programs, labelled as such, for example: "No program is listed in Shelby County yet; these are programs in neighbouring Jefferson County."
    * Only neighbours whose programs appear in the 12-item list are named.
  * The statewide fallback is gone. It showed the same 12 programs on 185 thin county pages.
  * The listed-centers tile counts only the county's own listings.
* **Insurer × state pages** (`src/pages/seo/InsuranceStatePage.tsx`).
  * With no exact match, the page lists programs that accept the insurer's own Medicaid line in the state, or failing that its Medicare Advantage line (from `insurerFootprints`). Example: Molina/Ohio lists 6 Medicaid programs.
  * Commercial-only insurers show no list, with the note that listings record mostly Medicaid, Medicare, TRICARE and self-pay. Examples: Oscar/Texas, Cigna/Alabama.
  * Removed the unsupported "Over 16,000 treatment centers are listed nationwide" line from the `SEOLandingTemplate` empty state.
* **Sitemap lastmod** (`scripts/apply-real-lastmod.mjs`, a `build:vercel` step after crawler snapshots).
  * Each sitemap page's main content is hashed: no scripts, styles, dates, link text or `<aside>`.
  * Unchanged since the last deploy: it keeps that deploy's date, from `/lastmod-ledger.json`. Changed or new: today.
  * `/resources/` articles use their JSON-LD `dateModified`, which is the row's `updated_at`. Other templates' `dateModified` values are fixed constants in code (`2025-01-01`, `2026-04-01`) and are not used.
  * Index entries take their sitemap's newest date. The facility sitemap keeps per-listing `updated_at`.
  * Stability, measured on two preview builds of the same content: 139 of 2,850 pages hashed differently before link text and sidebars were excluded, 1 after (`/search-results`).
* **Mobile load** (`index.html`, `LandingFeaturedSection.tsx`).
  * The hero image preload runs on the homepage only; it was about 115 KB on every page.
  * The GA library (about 180 KB) loads after the load event or idle. The `gtag` stub and config still run inline.
  * Removed the `/search-results` document prefetch.
  * The Featured section no longer shows a loading skeleton. With no paid placements it collapsed after load and pushed the listings down.
* **Image dimensions.** `width`/`height` on 47 public `<img>` tags: listing cards, heroes, gallery, logos (with their real aspect ratios), author photos. Admin and provider screens are unchanged.
* **GA page_view title** (`src/components/RouteChangeTracker.tsx`).
  * The first page view of a visit carried the shell's homepage title, because the lazy page chunk had not mounted when the title was read.
  * It now waits until the page's own title or canonical is in place, and sends after 3 s at the latest. There is one `page_view` per navigation.

### Tested
* `vitest run`: 1,331 passed. New tests:
  * `realLastmod.test.ts` (5);
  * `RouteChangeTracker.test.tsx` (4).
* Passing checks: `check:trust-claims`, `check:no-fake-inventory`, `check:crawler-analytics`, `check:internal-links`, `check:canonical-ga`.
* Preview, as Googlebot:
  * The county, insurer and compare/authors pages return 200, are indexable and self-canonical, and are served as crawler snapshots.
  * `/lastmod-ledger.json` is served.
* Lab timings (Moto G4 profile, 1.6 Mbps, 150 ms RTT, 4× CPU, cold cache), production → preview:

  | Page | First paint | Largest paint | Layout shift |
  |---|---|---|---|
  | Home | 4.7–5.7 s → 3.7 s | 4.7–5.7 s → 3.7 s | 0 → 0 |
  | Houston city | 4.3 s → 2.7 s | 5.5–5.7 s → 4.2–4.3 s | 0.168 → 0 |
  | Texas state | 4.3–4.5 s → 2.7–2.9 s | 6.2–6.4 s → 4.7–4.9 s | 0.061 → 0 |
  | Facility | 4.3–4.4 s → 2.7 s | 6.8 s → 5.5–5.6 s | 0 → 0 |
* GA on preview, with hits intercepted and not sent to GA:
  * The first `page_view` on Houston, a facility page, the homepage and Molina/Ohio carries each page's own title.
  * Each client navigation sends one more with the new title.

### Production (merged as `f5e50663cd`, live 2026-11-30 03:15 UTC)
* As Googlebot: the same results as the preview.
  * Shelby County, AL: 827 words, no statewide list (was 1,891 words with Montgomery and Huntsville programs).
  * Oscar/Texas and Cigna/Alabama: no list. Molina/Ohio: its Medicaid list.
  * All return 200, are indexable, self-canonical and served as snapshots.
* `/lastmod-ledger.json` is served with 2,850 pages.
  * `sitemap.xml` lastmods: 2,722 at 2026-11-30 (no previous ledger), 108 from article `dateModified`.
* As a visitor (same lab profile):
  * First paint 2.7–4.0 s, layout shift 0 on all four pages.
  * The hero preload and the `/search-results` prefetch are gone from the shell, and the GA loader is deferred.
  * GA `page_view` titles are correct on first load and on navigation (hits intercepted).
* IndexNow (api.indexnow.org, Bing, Yandex: 200 each): 1,019 URLs.
  * The county and insurer × state pages from `sitemap.xml`, plus `sitemap-index.xml`, `sitemap.xml` and `sitemap-extras.xml`.
  * Every URL returned 200 before the push.

### Known issues
* Listings remain thin in many counties, for example 3 in Jefferson County, AL. 101 county pages have no listing in or next to the county, and say so.
* Commercial-only insurer × state pages are shorter now (about 1,500 words), because they no longer carry a statewide list.
* The first deploy has no previous ledger, so every sitemap page gets that day's date once. Dates hold from the next deploy on.
* Lab timings are not field data. The CrUX/Search Console Core Web Vitals report needs about 28 days to reflect the change.

---

## 2026-11-30 · Header, footer and byline pages crawlable: authors, how-we-make-money, search-results, compare

Owner: "continue to next step" (audit finding 10: pages linked from most pages served to crawlers as the empty app shell).

### Changed
* **`robots.txt`.** `Disallow: /auth` is a prefix rule, so it also blocked `/authors` and `/authors/*`, the byline pages of every article (Googlebot and `*` groups).
  * Narrowed to `Disallow: /auth$` and `Disallow: /auth/` (`/auth/signup` is the only auth route, and it stays blocked).
  * The stale note claiming `/search-results` emits noindex is corrected.
* **Sitemap.**
  * `public/sitemap-extras.xml` now lists `/search-results`, `/how-we-make-money`, `/authors` and the three author pages. In the app they render 855–1,714 words, are indexable and self-canonical.
  * Being listed gives each a base HTML page (`generate-all-missing-html`) and a crawler snapshot of the app (new `authors` family in `_crawler-snapshot-routes.mjs`).
  * Removed the 14 legacy `/{type}-{state}` URLs (301s) from extras.
  * `generate-sitemaps` no longer strips `/authors` as robots-blocked.
* **`/search-results`.**
  * It had no H1; it now shows its title as the H1.
  * Crawler snapshots wait for the listings (`data-snapshot-wait`), because an empty result set marks the page noindex.

* **`/compare`** (owner 2026-11-30: "fix /compare, comparison ranks better on google"). It was a 71-word empty tool marked noindex.
  * It is now indexable and carries a "How to compare rehab centers" guide in every state (`src/components/compare/CompareGuide.tsx`, 839 words), with FAQPage JSON-LD and breadcrumbs. `?ids=` variants canonicalize to `/compare`.
  * The guide sticks to facts, with no rankings or statistics:
    * ASAM levels of care;
    * state licensing;
    * Joint Commission and CARF look-ups;
    * FDA-approved medications for opioid and alcohol use disorder;
    * a checklist of what to compare and questions to ask every program;
    * warning signs, including patient brokering under the Eliminating Kickbacks in Recovery Act of 2018;
    * how the listings work: a verified listing is claimed by the facility, unclaimed ones are labelled, and Pro and Featured are paid and labelled;
    * 988 and the SAMHSA helpline.
  * `/compare` is listed in `sitemap-extras.xml`.

### Not changed
* `/login` and `/provider/onboarding` are already disallowed in robots.txt.

### Tested
* vitest 1,322/1,322, including `crawlableToolPages.test.tsx`: the seven pages are in the sitemap, robots.txt does not block `/authors`, `/compare` is indexable with the guide.
* `validate:sitemap-robots` passes; it failed first on the `/auth` prefix rule, which is what found the robots block.
* `check:sitemap-coverage`, `check:trust-claims`, `check:public-navigation` and `check:internal-links` pass.

---

## 2026-11-29 · Fixes from the second production audit: legacy redirects, draft guides, bad links, 549 thin hubs deleted

Owner decision 2026-11-29: "go ahead with the fixes and delete thin pages". Findings from `SEO_TECHNICAL_AUDIT_2026-11-29_post-117.md`.

### Changed
* **Legacy treatment × state URLs (finding 1).**
  * `/{alcohol-rehabilitation, drug-rehabilitation, detox-programs, dual-diagnosis-treatment, inpatient-rehabilitation, outpatient-rehabilitation}-{state}` (300 URLs) now 301 in `middleware.ts` to `/treatment-types/{type}/{state}`, for every client. This is a true move.
  * Until now only the 14 with a prerendered copy did; the rest served the empty app shell to crawlers.
  * The prefix table moved to `src/lib/seo/legacyTreatmentState.mjs`, shared by `SmartCatchAll`, the middleware, `generate-spa-routes` and `check-sitemap-coverage`.
  * The state hubs' "Treatment Types" links (`SmartInternalLinks`) point at the canonical URLs.
* **Provider resource guides (finding 2).**
  * The 23 `/providers/resources/{slug}` guides are unpublished until their rewrites (`provider-guide-drafts/`) are approved, and answer 404: crawlers get it from the middleware via `spa-routes.ts`, visitors from the in-app not-found page.
  * The hub shows them as unlinked "Being updated" cards without descriptions. Related-guide links skip unpublished guides.
  * To publish a guide, add its slug to `src/data/publishedProviderResources.mjs`.
* **Links to redirects and 404s (finding 9).**
  * `/rehab-centers` → `/locations`: 84 source files, plus the prerendered nav in `sync-prerendered-shell.mjs`.
  * Simple retargets: `/outpatient-near-me` → `/outpatient-rehab-near-me`; `/provider-signup` → `/provider/onboarding`; `/outpatient-rehab` → `/treatment-types/outpatient-programs`; `/treatment-types/drug-addiction` and `/treatment-types/dual-diagnosis` → their `-treatment` hubs.
  * US-rehab category grid: "Holistic Programs" (no page) → `/treatment-types/holistic-therapy`; "Medical Detox" → `/treatment-types/detox-programs`.
  * The six "Apply for Treatment" / "Get Admitted Now" buttons on international pages linked the retired application flow. They now read "Search Treatment Centers" → `/search-results`.
  * Article `treatment-center-staff-training` linked the missing `/resources/trauma-informed-care-guide`; it now links `/resources/trauma-informed-care`.
    * Migration `20261129000400_staff_training_trauma_link.sql`.
    * Backup in `seo_recovery_backup.blog_articles_staff_training_link_20261129`.
    * `updated_at` kept.
* **Thin location hubs deleted (finding 3).**
  * 549 city (510) and county (39) hubs with no listing and outside the sitemap now answer 410 (`src/data/deletedLocationHubs.mjs`, `retired.mjs`). They had about 165–180 words and no listings. In the 2026-11-22 Search Console export they had 0 clicks and 223 impressions.
  * `/rehab-centers/new-york/new-york` is excluded: it is a `vercel.json` 301 to New York City.
  * Their HTML files are removed: 549 committed files, plus by `remove:retired-pages` at build.
* **Removing links to deleted pages.**
  * `remove:retired-pages` now also removes links to deleted pages from every generated page (`scripts/lib/unlink-retired.mjs`): a list item that only links a deleted page is dropped, other links are unwrapped. That removed 798 links in 185 committed pages.
  * Crawler snapshots get the same pass before they are written.
  * Visitor lists filter deleted hubs: state, county and city hubs, `/locations`, `CityLinkGrid`. City counts on state pages count kept hubs.
  * The facility-profile hub resolver (`cityHubs.mjs`) never returns a deleted hub.
* Committed build files filtered, not regenerated from a partial local build: `prerender-manifest.ts` and `public/prerender-manifest.json` (549 hubs removed). Neither sitemap listed any of them.

### Deployed and verified on production (rehablookup.com, as Googlebot), PR #120 (`0030730`)
* All 300 legacy URLs 301, and each lands on a 200 page. Both sampled drafts answer 404. All 549 deleted hubs answer 410.
* `/rehab-centers/new-york/new-york` is still a 301 to New York City.
* Sampled state, county, city, insurer, best-in-state and treatment pages have 0 links to deleted hubs, drafts or legacy URLs. Sitemap: 2,830 URLs.
* IndexNow: 3,702 URLs (549 deleted hubs, 300 legacy URLs, 23 drafts and the 2,830 sitemap URLs), 200 from api.indexnow.org, Bing and Yandex.
* Full re-crawl of 6,639 sitemap URLs: all 200. Off-sitemap link targets fell from 779 to 26. Three leftovers were fixed in a follow-up:
  * `/site-index` still listed 14 legacy URLs (it is built before the snapshot step drops redirects from the sitemap). `generate-sitemaps` now treats legacy URLs as redirect sources.
  * The insurer hubs' "View all" link pointed at `/rehab-centers?browseInsurance=…`, a 301. It now points at `/search-results?browseInsurance=…`.
  * Two articles linked `/international/apply`; they now link `/international`.
    * Migration `20261129000500_international_apply_links.sql`.
    * Backup in `seo_recovery_backup.blog_articles_intl_apply_links_20261129`.
    * `updated_at` kept.

### Not changed (still open)
* `/authors/*`, `/how-we-make-money`, `/compare` and `/search-results` still serve the shell to crawlers (finding 10).
* County and insurer fallback near-duplicates (finding 4), lastmod (5), visitor performance (6), image dimensions (7), host redirect chains (8), duplicate JSON-LD types (11), robots.txt (12).
* County fallback "verified facilities" wording (13).
* A deleted hub does not come back by itself when a listing appears there: remove it from `deletedLocationHubs.mjs` (review with each listings import).

### Tested
* vitest 1,313/1,313, including `auditFixes20261129.test.ts`:
  * every legacy prefix × state maps to a state page;
  * unpublished guides are not routable;
  * all 549 hubs are 410, have no HTML and are not in the sitemap;
  * `unlinkRetired` behaviour.
* Updated: middleware tests (legacy URLs 301; unpublished guides 404), hub resolver test, prerender count floor.
* `check:retired-pages --links` on `public/`, `check:trust-claims`, `check:redirect-targets`, `check:no-fake-inventory`, `check:public-navigation`, `check:sitemap-coverage` and `check:internal-links` all pass.

---

## 2026-11-29 · Duplicate pages: insurer × state pages deleted where the insurer sells no plan (225, 410); exact duplicates 301 (PRs #116, #117)

Owner decisions 2026-11-29: "fix the duplicate pages"; for insurer × state near-duplicates, "Delete where not offered".

### Exact duplicates (PR [ChikasHoldings/rehablookup-fee48b92#116](https://github.com/ChikasHoldings/rehablookup-fee48b92/pull/116))
* `/rehab-centers/{mississippi/county/jackson, mississippi/county/madison, ohio/county/hamilton, rhode-island/county/bristol}` 301 to their `-xx-co` canonical slugs (county alias rule now also strips `-xx-co`).
* `/how-to-pay-for-rehab-without-insurance` 301 to `/rehab-without-insurance` (same topic and H1).

### Insurer × state pages
* `src/data/insurerFootprints.mjs`: each commercial insurer's 2026 states by plan line (employer, marketplace, Medicare Advantage, Medicaid), with sources (CMS 2026 marketplace plan files, CMS Medicare Advantage contract service area file Nov 2026, insurers' own pages).
* `src/lib/seo/retired.mjs`: `/insurance/{insurer}/{state}` answers 410 Gone where the insurer sells no plan in the state; the page leaves the sitemap, the build and every link list. 225 pages: Highmark 46, Kaiser Permanente 41, Anthem 36, Oscar 30, Molina 29, Ambetter 21, WellCare 18, Humana 4. In the 2026-11-22 Search Console export they had 0 clicks and 117 impressions (all `/insurance/molina-rehab/colorado`; Molina sells no plan in Colorado).
* Kept: every state for Aetna, Blue Cross Blue Shield, Cigna and UnitedHealthcare (employer plans in all states), and for Medicare, Medicaid, TRICARE and Magellan Health (no footprint record).
* Kept pages gain "How {insurer} works in {state}" (`src/lib/seo/insurerInState.ts`): the plan lines sold there in 2026, the Medicaid brand where it differs, the behavioral health administrator where the insurer names one, and for each line who regulates it and where appeals go.
* Choices: Part D drug-only plans do not count; BCBS has no Medicaid line (the compiled list was incomplete); Kaiser Nevada counts Medicare Advantage only (2026 employer and marketplace plans there are still Hometown Health); no "does not sell" statements, since lists may be incomplete.
* Committed build files edited by filter, not regenerated from a partial local build: `public/sitemap.xml` (3,233 → 3,008 URLs, exactly the 225 removed), `public/prerender-manifest.json`, `prerender-manifest.ts`. `scripts/baselines/sitemap-coverage-baseline.json` total floor 3,140 → 2,830 (production sitemap 3,055 − 225).
* Review each plan year: Cigna ends individual plans on 2027-01-01; several marketplace footprints change for 2027.

### Tested
* vitest 1,286/1,286, including `insurerFootprints.test.ts` (records use real states and have sources; a page is deleted exactly where the insurer sells no plan; public programs keep every state; drug-only plans do not count; sitemap has no deleted page; section content per state).
* `remove-retired-pages --check --links`: no deleted page has an HTML file and no page links to one.
* First PR #117 preview build failed `check:retired-pages:dist`: 145 links to deleted pages from the "Coverage by State" lists on the Highmark, Oscar, Molina, Ambetter and WellCare hubs (`StateLinksSection`) and one from `/humana-rehab-near-me`. Fixed: state lists and near-me state links show only states whose page exists (`StateLinksSection.test.tsx`).

### Deployed and verified on production (rehablookup.com, as Googlebot)
* PR #116 (`7d82089`): the 5 duplicate URLs answer 301 to their canonical pages (200); sitemap lists none of them (3,055 URLs). IndexNow: 10 URLs, 200 from api.indexnow.org, Bing, Yandex.
* PR #117 (`3bc8801`): all 225 deleted pages answer 410; all 591 kept `/insurance/` sitemap URLs answer 200; sampled kept pages (Kaiser Oregon and Nevada, Highmark Pennsylvania, Aetna Ohio) show "How {insurer} works in {state}" and link no deleted page; Highmark hub lists its 4 states; sitemap 2,830 URLs. IndexNow: 817 URLs (225 deleted, 591 kept, `/humana-rehab-near-me`), 200 from all three endpoints.

---

## 2026-11-29 · Full technical audit and fixes (PR #114)

PR: [ChikasHoldings/rehablookup-fee48b92#114](https://github.com/ChikasHoldings/rehablookup-fee48b92/pull/114). Full report: `SEO_TECHNICAL_AUDIT_2026-11-29.md`.

### Changed
* All advertised families snapshotted for crawlers (best-in-state, near-me, insurer × state, /us-rehab, /providers/resources); near-me state links use `consolidatedHref`.
* New `/best-rehab-centers-in-usa` national page (`BestRehabCentersUSA.tsx`).
* County short slugs 301 to the canonical slug (`countySlugAliases.mjs`, middleware), dropped from the sitemap; 133 stale alias files removed.
* JSON-LD deduplicated in snapshots (`scripts/lib/dedupe-jsonld.mjs`).
* `/site-index` HTML sitemap (`scripts/generate-site-index.mjs`), footer links; state hubs link best-in-state.
* `fitDescription`; og tags on provider pages.
* Copy: count corrections (listing totals not labelled verified; invented figures removed), pricing corrections (Featured/Pro are paid), concierge/lead/seeker promises removed. Verification and trust wording kept (owner).

### Tested
* vitest 1,277/1,277; build checks green on the final head; production crawl of 6,869 URLs: 0 orphans, 0 duplicate FAQPage/BreadcrumbList, 4 pages under 250 words (788 before).
* IndexNow: 7,002 URLs accepted (200) by api.indexnow.org, Bing, Yandex.

### Known issues
* See the report's open items (insurer × state near-duplicates, 3 county pairs, image dimensions).

---

## 2026-11-29 · Provider guides: 157 deleted (410), unsourced figures stripped from the 97 kept; facility titles; provider FAQ

PR: [ChikasHoldings/rehablookup-fee48b92#112](https://github.com/ChikasHoldings/rehablookup-fee48b92/pull/112). Follows the owner decision "Delete the weakest pages" on the finding recorded in the entry below.

### Changed
* **157 of 254 `/provider-guides/*` pages deleted, 410.** Thin or near-duplicate template pages: 498 Google impressions and 2 clicks between them. List: `src/data/deletedProviderGuides.mjs`; matched by `src/lib/seo/retired.mjs`, so the middleware returns 410, sitemaps drop them and `isRetiredPath` hides in-app links (layout, conversion page, 43 template pages, resource hub). 157 `public/provider-guides/*.html` removed; `prerender-manifest` filtered (only those paths). Kept guides and their source files: `docs/seo-recovery/provider-guides-kept.md`.
* **Unsourced figures stripped from the 97 kept guides** (19 standalone pages, 78 config objects in 30 `src/data/provider*Configs.ts` files). No figure named a primary source; each was reworded without the number or removed. Stat cards keep four entries with a fact or term instead of a number. Kept only figures with a named source (statute, regulation, accrediting body's own rule, billing code), counts of items on the page, and worked examples labelled "For example".
* **Errors corrected in passing:** Mailchimp named as HIPAA-compliant; advice to pick the primary diagnosis for coverage; "permanent" DEA telehealth flexibilities; Part 2 "CARES Act 2024"; TRICARE described as part of VA; IMD exclusion called a Medicare rule; display ads said to work without LegitScript; NADCP said to certify interventionists; an incorrect SBA 504 maximum.
* **RehabLookup claims that are not true of the product removed** from guides: concierge network, pre-screened or verified patients/leads, outcome badges, Pro call tracking, alumni reviews, traffic figures.
* **`/provider-faq`** described the retired inquiry-unlock model (credits, 20% Pro discount on unlocks, licensing check in 2-3 days). Now matches `/for-providers`: free claim, inquiries delivered once claimed, no per-lead fees, Pro limits, listing data from SAMHSA and not independently verified.
* **Facility pages served to crawlers** (`scripts/generate-facility-profiles-html.mjs`) used "{name} — Addiction Treatment in {City}, {State} | RehabLookup": 3,665 of 3,796 over 70 characters. Now `facilityTitle` (the SPA rule): "{name} – {City}, {ST}". Siblings sharing name+city keep their street line; where two shortened titles collide both keep the full name. Simulated on the live inventory: 3,796 unique, 16 over 70.

### Tested
* vitest 1,265/1,265; eslint on changed files; `tsc` shows no errors in changed files (existing errors elsewhere unchanged); `check-trust-claims` clean.
* Preview and production checks: see the PR.

### Known issues
* Figures kept on legal grounds (Part 2 compliance date Feb 16, 2026; MATE Act 8 hours; Medicare IOP from 2024; G2086-G2088; IMD 16 beds / 21-64; CAQH 120 days; 32 CFR 199.6; 45 CFR 96.131) were checked against my knowledge, not re-read from the primary source in this session.
* "Best Rehab Marketing Platforms in 2026" keeps "Best" in its title because it is the search query; the page now explains how to choose.

---

## 2026-11-29 · Titles that fit, and the remaining "top-rated" and verification claims removed

The trigger was the Bing Webmaster Tools SEO analysis (`data/bing-2026-11-29/SEOAnalysisSummary.csv`): "Title too long" (high severity), "<h1> missing" (high), and 30 URLs "cannot appear in Copilot".

**Measured on production first, for all 7,158 sitemap URLs:**
* 5,402 titles were longer than 70 characters:
  * 3,665 facility pages ("{name} - Addiction Treatment in {City}, {State} | RehabLookup", up to 165 characters);
  * 741 city hubs ("… | Find Treatment | RehabLookup");
  * 526 insurance-by-state pages ("… — Find In-Network Treatment | RehabLookup").
* Every page has an `<h1>`. The 3 Bing flagged were old URLs.
* No page carries noarchive, nocache or nosnippet.

**Titles (`src/lib/seo/pageTitle.ts`):**
* `fitTitle` is applied in `SEO.tsx` and in the provider-guide layout. It keeps "{title} | RehabLookup" when that is at most 65 characters. Otherwise it drops trailing filler segments ("| Find Treatment", "— …"), then the suffix, then cuts at a word boundary. Every title ends up at most 70 characters.
* Facility pages use `facilityTitle`: "{name} – {City}, {ST}". The name is shortened, never the location.
* Generator pages served without a snapshot are shortened at the source:
  * insurance × state: "{Insurer} Rehab Coverage in {State} | RehabLookup";
  * best-in-state: "Best Rehab Centers in {State} 2026 | RehabLookup".
* Simulated on the live titles: 0 of 3,362 non-facility pages remain over 70 characters (67 are cut with "…").

**Claims removed:**
* **"Top-rated":** RehabLookup has no rating data behind it.
  * Removed from the best-in-state pages: titles, descriptions, the hero badge "Top-Rated & Verified" and the CTA.
  * Removed from the USA best-rehab and top-detox pages, which also said "proven outcomes" and "curated network includes only accredited…".
  * Removed from the Locations page, the Arizona hub, state articles and the homepage grid label.
  * `/rehab-centers` "Top Rated Programs" put **paid featured listings first**. It is now "Featured and Listed Programs".
* **"Verified listings":** removed from best-in-state descriptions. Listings are not independently verified.
* **"RehabLookup helps you verify your behavioral health benefits":** removed from 640 insurance-by-state pages. Insurance verification is a retired service.
* **Article `best-rehab-bcbs-2026`:** "top-rated" removed from its excerpt and meta description. Migration `20261129000100_bcbs_article_remove_top_rated.sql`; the backup is in `seo_recovery_backup.blog_articles_top_rated_20261129` and `updated_at` was kept.
* **`check-trust-claims`** now also rejects:
  * "top-rated {facilities|programs|…}";
  * "Top-Rated & Verified", "Top-Rated Centers" and "Top Rated Programs";
  * "Verified listings";
  * "proven outcomes" and "curated network includes only";
  * "RehabLookup helps you verify … benefits".

**Dead facility websites (from the first nightly link check, 2026-11-29):**
* 182 external links were flagged. I rechecked them with a browser user agent:
  * 15 return 404;
  * 24 domains no longer resolve in DNS.
* Those 39 URLs were on 45 listings, all SAMHSA-imported and unclaimed. `website` is now NULL on those 45 rows.
  * Migration `20261129000200_remove_dead_facility_websites.sql`; the backup is in `seo_recovery_backup.facilities_dead_website_20261129`.
  * A facility can add a working website by claiming its listing.
  * Re-running a SAMHSA import with the same data would restore these URLs; the nightly link check would flag them again.
* The other failures were left alone because they cannot be confirmed dead: bot blocking (403), timeouts, and domains that still resolve.

**CEO note excerpt:**
* The body and meta description were already rewritten at render time (`directoryArticleOverride.ts`). The excerpt, used in Article JSON-LD and on cards, still said "the most trusted rehab discovery platform in America".
* Fixed by migration `20261129000300_ceo_note_excerpt_without_most_trusted.sql`; the backup is in `seo_recovery_backup.blog_articles_ceo_excerpt_20261129` and `updated_at` was kept.
* `check-trust-claims` now rejects "most trusted {rehab|name|platform|…}".

**Found, not fixed here (owner decision): unsourced statistics on `/provider-guides/`.** There are about 1,146 percentage figures in 74 provider-guide source files, mostly written as fact with no source. Examples:
* "78% of treatment admissions go to the facility that responds first";
* "45% of new treatment centers close within 3 years";
* "Interventionist referrals convert at 70-90%".

**Not changed:**
* The review-based "Top Rated" badge (4.5+ stars with 10+ reviews), which is backed by data.
* The CEO article's "most trusted" claim. That is the owner's content to edit.

---

## 2026-11-29 · Launch: search engine submission and AI crawler access

**AI crawler access, verified on production:**
* **robots.txt** allows every major search and AI crawler and lists the sitemap index:
  * OpenAI: GPTBot, OAI-SearchBot, ChatGPT-User;
  * Anthropic: ClaudeBot, Claude-SearchBot, Claude-User;
  * Perplexity: PerplexityBot, Perplexity-User;
  * Applebot and Applebot-Extended, Google-Extended, Meta-ExternalAgent, Amazonbot, DuckAssistBot, MistralAI-User, YouBot and others.
* **Fetching as each crawler:** 16 user agents fetched the home page, a city hub, a facility, an article and a MAT state page. All got 200 and the full prerendered page (1,200 to 4,000 words, with an `<h1>`).
* **Real traffic, Vercel logs for the 24 hours to 03:30 UTC:**
  * Amazonbot 3,586 pages, GPTBot 1,851, PerplexityBot 1,425, Bingbot 1,266, OAI-SearchBot 286, Googlebot 233.
  * No 403 or 429 responses for any crawler.
  * The 404s and 410s crawlers got were deleted template URLs.
* **`/llms-full.txt` (PR #109):**
  * It used to return the SPA shell as HTML. It is now generated at build time: 550 links (states, treatment pages by state including MAT, insurance, 108 articles), all checked against the sitemap.
  * Live as `text/plain`, and all 544 distinct URLs return 200.
  * `llms.txt` now links the MAT pages, `llms-full.txt` and the sitemap index.

**IndexNow submissions** (key file `/b5d6ae91829b4bfc8d8035d42e67c804.txt`):
* All 7,158 live sitemap URLs:
  * to `api.indexnow.org` (200), which shares with Bing, Yandex, Naver, Seznam and Yep;
  * directly to Bing (200) and Yandex (202).
* The 29,144 deleted URLs (410), so engines drop them sooner:
  * taken from `SEO_URL_INVENTORY.csv` through the deleted-page matcher;
  * before sending, a sample of 300 all returned 410 and a sample of 200 live URLs all returned 200;
  * sent to `api.indexnow.org`, Bing and Yandex in 3 batches each, all 200.
* Do not resubmit unchanged lists. Engines throttle repeats, and new articles already ping IndexNow on publish.

**Sitemaps.** `sitemap-index.xml` lists:

| Sitemap | URLs |
|---|---|
| `sitemap.xml` | 3,349 |
| `sitemap-facilities.xml` | 3,796 |
| `sitemap-extras.xml` | 13 |
| **Total** | **7,158** |

* The owner resubmitted the index in Bing Webmaster Tools. Bing first showed 3, the count of child sitemaps, before processing them. The old 34K count included the deleted template pages.
* Google Search Console resubmission is the owner's step (no API access here). Submit `sitemap-index.xml`.

---

## 2026-11-29 · Article addresses with no article are a 404 for crawlers

**Problem.** For a crawler, an article address that was not prerendered still got the SPA shell: HTTP 200, the homepage `<title>` and `index, follow`.
* For `/resources/{slug}`, this was the known issue in GUIDE_DRAFTS_FOR_REVIEW.md: an unknown slug was a soft 404.
* For `/providers/resources/{slug}`, any made-up slug did the same.

**Fix (`middleware.ts`).** For crawlers, on a not-prerendered article address:
* `/resources/{slug}` asks the database whether a published article has that slug. It uses the same public key the browser app uses, row-level security returns published rows only, and the timeout is 2 seconds.
  * Published (since the last deploy): the shell, as before, so a new article is never a 404.
  * Not published: 404 noindex.
  * No answer (timeout, error, missing configuration): the shell, so an outage never turns a real article into a 404.
* `/providers/resources/{slug}`: the 23 provider guides are static data, so `generate-spa-routes.mjs` writes their slugs to `spa-routes.ts`. Any other slug is a 404.
* Unchanged:
  * prerendered articles, which are all 108 published articles, are served without a lookup;
  * old article slugs still 301 via `vercel.json`, before the middleware runs;
  * humans always get the SPA;
  * social crawlers still get the share card.

**Deployment record.** PR #107 squash-merged as `e0f3224`; live on production 2026-11-29. Verified on production as Googlebot:
* Made-up `/resources/...` and `/providers/resources/...` addresses return 404 with `noindex, nofollow`.
* All 108 live sitemap articles still return 200 and pass the indexability check (smallest 1,410 words, median 1,553).
* Old slugs still 301 (`/resources/php-vs-iop`). A real provider guide returns 200.
* Humans get the app for an unknown slug. Facebook's crawler still gets articles.
* No runtime errors after deploy.

**Owner decision (2026-11-29): rebuild the 23 provider guides.** Drafts for review are in `docs/seo-recovery/provider-guide-drafts/` (PR #108). They ship only after approval.

**Open, owner decision needed: the 23 provider guides (`/providers/resources/{slug}`).**
* They have no prerendered page and are not in the sitemap. Crawlers get the SPA shell, with the homepage `<title>` until JavaScript runs.
* They are short (130 to 450 words, B2B marketing) and overlap the 254 `/provider-guides/` pages that are in the sitemap.
* Some titles promise numbers no source backs ("Reduce AMA Discharge Rates by 50%").
* Under the build-or-delete rule they need a decision:
  * either rewrite them as full original guides, and then prerender them and list them in the sitemap;
  * or delete them (410) and link the matching `/provider-guides/` pages instead.

---

## 2026-11-29 · MAT pages: 50 state pages and 66 city pages

Owner decision 2026-11-29 ("YES"): build medication-assisted treatment pages for the states and for cities where they are distinct.

**State pages: `/treatment-types/medication-assisted-treatment/{state}`, all 50 states** (`src/pages/treatment-types/StateMATPrograms.tsx`).
* Content:
  * the programs whose records list MAT, with the real count;
  * where they are, linking each city's MAT page where one is built, else the city hub;
  * what those programs offer and accept, counted over their own records (`LocationFacts`, e.g. "54 of 74 accept Medicaid" in Texas);
  * the state's substance use agency;
  * how the three medications for opioid use disorder differ in where you can get them, and questions to ask a program.
* States with no MAT listing yet show an honest empty state and neighbouring states. Every page fills in as programs join.
* The national page stays `/mat-programs`. It now lists all 50 state pages.
* State, city and county hubs link the state's MAT page, as do the other state treatment pages.

**City pages: `/treatment-types/medication-assisted-treatment/{state}/{city}`.** MAT was added to `CITY_CARE` (`src/lib/seo/treatmentCity.mjs`) under the same distinct rule: at least 3 programs, and no more than 80% of the city's listings. That gives 66 pages today; the rule is re-applied from live listings on every build. Every other MAT city combination answers 410.

**Bug fixed: the MAT search filter matched Trauma Therapy.** The filter matches text with spaces removed, so the bare pattern "MAT" also matched "traumatherapy". It affected `/search-results?treatment=mat` and would have inflated these pages. The pattern is now "(MAT)". Live data has exactly one MAT service, "Medication-Assisted Treatment (MAT)", on 1,953 approved listings.

**Article category pages were thin for crawlers.**
* The 8 `/resources/category/{slug}` pages are in the sitemap, but crawlers got an old stub of about 200 words titled "Category in Treatment".
* They are now in the crawler snapshot family, so crawlers get the app's render: the real title and the article lists, about 1,500 words.

**Deployment record.** PR #105 squash-merged as `d763a9a`; live on production 2026-11-29. Verified on production as Googlebot:
* Every live sitemap URL in these families passes: 1,211 of 1,211.
  * They are 116 articles, 8 category pages, 585 state and city hubs, 50 state MAT pages, and 159 treatment x city pages (93 detox and dual diagnosis, 66 MAT), plus the other state treatment pages and `/mat-programs`.
  * Each returns 200, `index, follow`, a self canonical and an `<h1>`.
  * The smallest has 780 words; the median is 1,853.
* The sitemap has 7,158 URLs and no duplicates.
* MAT city combinations that are not built return 410. `/treatment-types/medication-assisted-treatment` returns 301 to `/mat-programs`, which links all 50 state pages. The Texas state hub links its MAT page.
* No runtime errors after deploy.

**Indexability check on production before this change (all live sitemap URLs in these families, as Googlebot):**
* 116 articles, 585 state and city hubs and 93 treatment x city pages: 786 of 794 return 200, `index, follow` and a self canonical, with an `<h1>` and at least 250 words (median 1,636).
* The 8 exceptions were the category pages above.

---

## 2026-11-29 · Crawlers get 404 for URLs the app cannot render (PR #103)

**Problem.** A crawler request that was neither prerendered nor in a 404 family (`/rehab-centers`, `/center`, `/treatment-types`, …) got the SPA shell: HTTP 200, the homepage `<title>` and `index, follow`. Any URL the app has no route for was therefore a soft 404 that read as a copy of the homepage, for example `/this-page-does-not-exist-xyz` and `/mat-programs/texas`. Any stray inbound link created one.

**Fix.**
* `scripts/generate-spa-routes.mjs` runs in `build:vercel` after the prerender manifest and writes `spa-routes.ts`:
  * every explicit `<Route>` in `App.tsx` except `*` (829 routes);
  * the catch-all prefixes SmartCatchAll turns into a page or a redirect: legacy hyphenated state URLs and `best-rehab-centers-in-`.
* `middleware.ts`: crawler, not prerendered and not renderable → 404 noindex.
* Unchanged:
  * app routes that are not prerendered still get the shell (`/compare`, `/search-results`, `/login`, a newly published article before the next deploy);
  * humans are unaffected;
  * deleted families answer 410 first;
  * static files are outside the middleware matcher.
* Before shipping, all 7,042 live sitemap URLs were checked against the route list: 0 would 404.

**Deployment record.** PR #103 squash-merged as `7505053`; production was live at 01:22 UTC on 2026-11-29. Verified on production:
* Made-up URLs return 404 with `noindex, nofollow` for Googlebot, and 200 for browsers (the app renders its not-found page).
* These return 200 for Googlebot: `/`, `/compare`, `/search-results`, `/login`, `/detox-programs-texas`, an article, a city hub and a treatment x city page.
* 392 sampled sitemap URLs, out of 7,042, all return 200 for Googlebot.
* No runtime errors after deploy.

---

## 2026-11-28 · Build phase 2 · treatment x city pages where distinct, guide drafts (PR #101; migration 20261128000200)

**Owner decision:** build treatment x city pages only "where distinct".

### Treatment x city pages (93)
* **Rule** (`src/lib/seo/treatmentCity.mjs`, shared by the build, the deleted-page matcher, the SPA and the tests): a page exists when the city has ≥ 3 programs whose records list the care, and they are ≤ 80% of the city's listings. Above that share, the city hub is already that page.
  * Matching reads recorded services and facility type only.
  * Result: detox in 27 cities and dual diagnosis in 66.
  * Residential has 0 qualifying cities. Outpatient is skipped because it would duplicate the hubs. MAT (83 cities) has no state page at this path yet.
* **Build step** `generate:treatment-city-pages` runs before `remove-retired-pages`. It writes `src/data/treatmentCityPages.mjs` and the prerendered HTML: matching programs, counts, links to the city hub and the state page, and the state agency. Pages appear and disappear with the listings.
* **Routing:** `retired.mjs` keeps exactly the built pages; every other `/treatment-types/{type}/{state}/{city}` stays 410. There are SPA routes for the detox and dual diagnosis city pages; anything not built renders not-found.
* **Linking:** the sitemap lists them, and the state treatment pages' city breakdown links a city's own page.
* **CI fix:** `locationSeoData` lists Winston-Salem and Mansfield twice, which produced duplicate sitemap URLs. The generator and the sitemap step now dedupe.

### Guide drafts for medical review (not published)
Three drafts are in `blog_articles` with `status = 'draft'`: ASAM levels of care, Medicare coverage of substance use treatment, and state-funded treatment.
* They fill gaps; the roadmap's comparison guides already exist as published articles.
* Row-level security and every reader expose only published articles. The anonymous API returns nothing for the three slugs.
* Reviewer, review date and `published_at` are empty.
* Claims to verify and the review steps: `GUIDE_DRAFTS_FOR_REVIEW.md`.

### Deployment record (PR #101)
* PR #101 squash-merged as `d184d34`; production was live at 23:39 UTC.
* Verified on production:
  * all 93 built pages return 200 for Googlebot and a browser, each with an h1 and its listings (≥ 3 `/center/` links);
  * combinations that are not built return 410 for both: Bakersfield detox, Houston outpatient, Houston residential, an unknown city, luxury × state;
  * the live `sitemap.xml` lists all 93 with no duplicate URLs;
  * the Texas detox state page links the Houston detox page.
* No runtime errors after deploy.

## 2026-11-28 · Build phase 1 · original content for hubs and state treatment pages; crawler fixes (PR #100)

**Owner decisions:**
* State treatment pages stay, carry original content, and fill in as facilities join.
* "Most rehab centers … accept major insurance plans" stays: it is true for the industry, and SAMHSA records simply lack per-facility carrier data.

### What shipped
* **City and county hubs:** "What the N listed programs in X offer". These are counts over the hub's own listings from the facility services, insurance, age-group and accreditation tables, e.g. Houston "14 of 20 accept Medicaid". Nothing shows below 2 listings, and commercial carriers are never summarised.
* **State treatment pages:**
  * no fallback to unrelated facilities; it had listed non-matching programs on 98 pages;
  * canonical matching;
  * a real count and a city breakdown;
  * an honest empty state listing neighbouring states that have the care;
  * the alcohol and drug pages list every program in the state and say so.
* **State agency on every hub and state treatment page:** SAMHSA's State Agencies directory (`src/data/stateSubstanceAgencies.json`, refreshed with `npm run fetch:state-agencies`). It covers 50 states plus DC: agency, website, phone, helpline and crisis page. The SPA component and `inject-state-resources` cover all 1,767 prerendered hubs.
* **Broken-route crawler workflow** (re-enabled by the owner):
  * Node 22 (`.nvmrc`), because the generators need `--experimental-strip-types`;
  * the live crawl reads the deployed sitemaps, because the committed copies listed deleted pages;
  * the committed generator output is refreshed (1,260 files) so the offline PR gate reads what ships.
* **Trust wording:** "Verified Programs" badges and "Browse verified … facilities" are removed, and `check:trust-claims` now flags both.

### Deployment record
* PR #100 squash-merged as `ce095c7`; production was live at 20:56 UTC.
* Verified as Googlebot on production:
  * Houston and Harris County show the facts block and the Texas agency;
  * Ketchikan shows the Alaska agency and no facts block (1 listing);
  * Alabama residential shows the honest empty state, the neighbouring states and the Alabama agency;
  * Texas detox shows the count and city breakdown;
  * Texas alcohol shows "Every substance use treatment program listed in Texas";
  * Spokane (no listings) shows the restored insurance sentence;
  * deleted pages still return 410.
* No runtime errors after deploy.

---

## 2026-11-28 · Phase 1 batch 9 · delete the thin pages: 410 Gone, no redirects, no noindex

**Owner decision (2026-11-28):** "the point of these fixes is not to redirect, we have to delete the pages that are not useful … then build others that are useful with original contents. So no redirect, no noindex. It's either we build them correctly or delete them." Follow-up answers: keep redirects only where the same content moved to a new address; build the hubs with listings, the empty hubs, the state treatment pages, treatment × city pages where the listings are distinct, and original guides (drafts for the medical reviewer). This replaces the 301 approach of batches 5–8.

### Why deleting costs nothing measurable
Of the 42,628 consolidated URLs (16-month GSC): 458 had any impression, **37 had a click (38 clicks in total)**.

### What is deleted (one list: `src/lib/seo/retired.mjs`)
* The 15 thin template families of batch 6 (near-me state/county/city, insurance × county/city, county × service, specialty × state/city, provider-marketing pages, provider landings, treatment × city combos).
* Treatment × city and specialty × location under `/treatment-types/` (batches 4–5) and their legacy aliases (`/detox/{state}/{city}`, `/treatment/iop/{state}`, …).
* 92 `/resources/*` URLs with no article of their own (the 79 doorway stubs of batch 8, the 5 of batch 4, and old slugs that pointed at a different article), and `/rehab-score`.
* **42,936 of the 46,674 prerendered paths; 42,801 committed HTML files removed.** Kept: all 1,767 location hubs, the 300 state treatment pages, insurance, provider guides, published articles, national pages (checked: no kept page matches).

### How deletion is served
* **410 Gone for everyone** (middleware), with a short page linking search, locations and resources. No redirect, no noindex.
* **No file:** `remove-retired-pages` runs in the build after the last generator; the build fails if a deleted page has a file in the committed `public/` (`check:retired-pages`, in `validate:blocking`) or in `dist/` after vite and the crawler snapshots (`check:retired-pages:dist`). `generate-seo-html` no longer writes the combo pages (1,510 → 810 pages).
* **No route renders one:** `<RetiredRoutes>` wraps the app's routes and renders the not-found page for a deleted path; 39 SPA redirect routes into deleted pages removed; SmartCatchAll renders not-found for combos.
* **Sitemaps:** deleted pages are excluded (`generate-sitemaps`); `sitemap.xml` stays at 3,140 URLs.
* **vercel.json: 338 → 153 rules**, only true moves (aliases and renames: `/insurance/aetna` → `/insurance/aetna-rehab`, `/alcohol-rehabilitation/{state}` → `/treatment-types/alcohol-rehabilitation/{state}`, `/rehab-centers/new-york/new-york` → `…/new-york-city`, `/privacy` → `/privacy-policy`) and app flows (account, login, ads, retired service links from old emails and bookmarks, which are not SEO pages). 185 rules that sent a page to a different page are gone; 0 dead, 0 chained.
* The batch 8 missing-hub fallback is removed: a city with no hub is an ordinary not-found (cities with listings get hubs in the build phase).

### No kept page links to a deleted page
Running the build's generators with production data found 52 shipped pages still linking to deleted ones. All are fixed at the source:
* **50 state hubs** listed the 8 deleted specialty × state pages under "Related Pages". `generate-seo-html` now links only the 6 state treatment pages that exist, as the city hubs already did.
* **`SmartInternalLinks` (SPA)** built treatment × city combo links. It now links state treatment pages and city hubs, and drops any link to a deleted page.
* **2 published articles** (`english-speaking-rehab-america`, `best-rehab-usa-foreigners`) linked to the deleted `/resources/medical-visa-addiction-usa`. They now link the "Visa Requirements" section of `/resources/international-patients-usa-rehab`, and "Our visa guide provides detailed information" is reworded so it does not promise a guide that does not exist.
  * Migration: `20261128000100_articles_link_visa_section_not_deleted_page.sql`, applied 2026-11-28.
  * Backup: `seo_recovery_backup.blog_articles_visa_link_20261128` (id, slug, content, updated_at).
  * `updated_at` is unchanged, because a link correction is not an editorial update. Rollback is in the migration header.
* **Guard:** `check:retired-pages:dist` (`--links`) also fails the build if any page in `dist/` links to a deleted page. This covers the generated HTML and the SPA snapshots alike. `SmartInternalLinks.test.tsx` covers every page type.

### Validation (local)
`vitest run` 65 files / 1,210 passed (new `retired.test.ts`: every deleted family matched, every prerendered page kept, true moves kept, no vercel.json rule starts from or points at a deleted page, links on kept pages reach kept pages; the middleware suite checks 17 deleted paths → 410 for a browser and Googlebot with no Location, and that kept paths are neither deleted nor redirected). `check:redirect-targets`, `check:redirect-parity`, `check:internal-links`, `check:public-navigation`, `check:undefined-identifiers`, `check-sitemap-coverage`, eslint and tsc on changed files: pass.

### Found by the dist link check in the preview build (fixed before merge)
The first preview with `check:retired-pages:dist --links` failed on 493 links in the SPA crawler snapshots. Fixed at the source:
* **National pages** (`/30-day-rehab-programs`, `/ptsd-and-addiction-treatment` and 14 more) linked their deleted per-state children. `SEOLandingTemplate` (24 pages) and `InternalLinkingSection` (32 pages) now drop links to deleted pages.
* **Article sidebars** (`ArticleInterlinks`, about 110 articles) linked 5 deleted doorway slugs. Their topic map and pillar list also held 84 slugs with no article at all, which were broken links. Both lists now hold only published articles, and `ArticleInterlinks.test.ts` fails if a slug is not a prerendered article.
* **"Verified Programs"** hero badges (3 templates) and "verified, accredited programs" are replaced; 5 of 3,796 listings are verified. `check:trust-claims` now flags both phrases.

### Deployment record
* PR #98 squash-merged 2026-11-28 as `6934abd`. Production deployment `dpl_Ebueff6oy9jp6VidW4FtyeBgjMpR` was READY and serving at 18:10 UTC.
* Build: every check passed, including `check:retired-pages:dist` ("no deleted page has an HTML file in dist/, and no page links to one", about 2,360 SPA snapshots included), `check:trust-claims`, `check:redirect-targets` (153 rules, 0 dead, 0 chained) and `check:internal-links`.
* **Production, verified 18:10–18:20 UTC against rehablookup.com:**
  * **Deleted:** up to 50 URLs per family across 99 families, sampled from the pre-deletion manifest. All 5,834 requests (2,917 URLs, browser and Googlebot) answered **410 with no Location**.
  * **Kept:** 300 sampled prerendered pages × 2 user agents gave 584 × 200. The other 16 requests are 8 prerendered true-move sources (e.g. `/detox-centers/arizona` → `/treatment-types/detox-programs/arizona`), each a single 301 to a 200.
  * **True moves:** 80 literal vercel.json rules, each a single 301/308 to a 200.
  * **Sitemaps:** `sitemap.xml` 3,140, `sitemap-facilities.xml` 3,796, `sitemap-extras.xml` 13. 0 deleted URLs, and 148 sampled URLs all 200.
  * **Spot checks as Googlebot:** `/30-day-rehab-programs`, `/rehab-centers/texas`, `/rehab-centers/texas/houston`, `/iop-near-me` and two articles link 0 deleted pages and carry no "Verified Programs". `best-rehab-usa-foreigners` links the international-patients visa section.
  * **Runtime errors after deploy:** none.

### Next (owner-approved build phase)
City/county hubs with listings (computed facts), hubs for the empty locations (original local content), state treatment pages, treatment × city pages where the listings are distinct, guide drafts for medical review.

---

## 2026-11-28 · Phase 1 batch 8 · crawler 404s and doorway pages: missing hubs and empty resource pages 301 to real pages

**Owner request:** "continue fixing".

### What production showed (Vercel observability, 404s on `/rehab-centers/{state}/{city}`)
ClaudeBot 2,139 (11-25), Amazonbot 705 (11-28, still going), PerplexityBot 101, and others: requests for city hubs that do not exist. Facility profiles linked `/rehab-centers/{state}/{city}` for every facility city until batch 5, but hubs exist only for the cities in `locationSeoData`; batch 5 stopped the links, but crawlers keep the URLs and every request is a 404 that throws the link away.

### Change
`consolidation.mjs` gains `nearestHub()`, used by the middleware after the consolidation rules: a `/rehab-centers/{state}/{city}` or `/rehab-centers/{state}/county/{c}` path **with no page of its own** answers with a 301 to the city's hub under its real slug (`arlington` → `arlington-tx`, `saint-petersburg` → `st-petersburg`), else the state hub (a missing county → the state hub). It never fires for a path that has a page (all 1,103 SPA city hubs and 465 SPA county hubs are prerendered, checked), and it is not part of `target()`/`matches()`, so the sitemap and the SPA are unaffected. Of the 2,030 city URLs the profiles used to link: 478 are real hubs (untouched), **107 → their city hub, 1,444 → the state hub**, 1 (no state hub) unchanged.

### Also: 79 empty `/resources/*` doorway pages → their real page (301)
Found while auditing prerendered pages that are in no sitemap: **86 `/resources/{slug}` HTML files with no article** (0 of them among the 108 published `blog_articles`). `generate-all-missing-html` had written a generic fallback for each slug when an old sitemap listed it: the title made from the slug ("Best Rehab Aetna 2026 — Resources") and one sentence ("… on RehabLookup. Our directory lists treatment centers across all 50 states."). Crawlers got them as **200, indexable** (8 had 11–91 GSC impressions); visitors got the app's not-found page. 7 were already 301s (batch 4); the other **79 now 301 to the closest real page**, mapped by hand: state/city guides → the state or city hub (`atlanta-drug-rehab-guide` → `/rehab-centers/georgia/atlanta`), insurer pages → the carrier page (`best-rehab-aetna-2026` → `/insurance/aetna-rehab`), topic pages → the published article or national page on the same subject (`relapse-prevention-plan-template` → `/resources/relapse-prevention`, `teen-adolescent-drug-rehab` → `/teen-rehab-programs`), otherwise `/resources`. Every target checked: a real page, not a redirect source, not consolidated, no chain (`check-redirect-targets`: 338 rules, 0 dead, 0 chained). The 79 stub files are deleted, and the homepage's no-script block, which linked 10 of them, links the target pages instead.

### Also: county hubs with listings join the sitemap
The same audit: **202 county hubs in no sitemap, 163 of them listing facilities** (checked live as Googlebot; all 200, indexable). The batch 7 sitemap step now also adds every county hub whose page lists facilities (`generate:county-pages` writes them with their listings before the sitemap step). Local build run: 968 city and county hubs list facilities; 714 were missing (555 city, 159 county); **sitemap 3,140 URLs**, coverage floor raised to match.

### Also: city names with an apostrophe match their listings everywhere
Batch 7's live check: `/rehab-centers/idaho/coeur-d-alene` still showed "No facilities listed yet" to visitors and crawlers. The facility records the city as "Coeur D Alene", the hub as "Coeur d'Alene", and `normalizeCityName` keeps apostrophes, so the SPA's `citiesMatch` failed (the build's injector only matched through its slug fallback). `citiesMatch`, `cityInList` and `cityMatchKey` now compare names with apostrophes and spaces ignored ("Coeur d'Alene" = "Coeur D Alene", "Lee's Summit" = "Lees Summit"); `normalizeCityName` itself is unchanged. Live data, all 1,103 hubs: **591 list facilities (585), and the facilities the build puts on each hub's crawler page equal the ones the SPA shows on every hub (0 mismatches).**

### Validation (local)
`vitest run` 64 files / 1,188 passed (new apostrophe/space cases in `locationTruth.test.ts`): new cases for missing city/county hubs and alternate spellings, and a check that no existing hub (1,500+) is ever redirected; the middleware suite's "non-prerendered dynamic slug" examples moved to a non-location path. `check:internal-links`, `check:redirect-parity`, `check:public-navigation`: pass.

### Deployment record
* **Merged:** PR #96, squash `94ec582ab3` (SEO Validators green; preview `dpl_BrGfizWNwCLDLF4ELZ2aZNBs74Zs`; the previous preview `dpl_GmWAKVP2vU6NgHuPU1FfMikbqKhF` rendered 2,361/2,375 snapshots, county hubs 582 (438), city hubs 585, same 14 mirrored client redirects, every guard passed).
* **Production** READY 2026-11-28 ~16:43 UTC. Live check as Googlebot: **79/79** stub resource URLs → one 301 → a 200 page; `/rehab-centers/california/lodi` → `/rehab-centers/california`, `/rehab-centers/missouri/saint-charles` → `/rehab-centers/missouri/st-charles`, a missing county → the state hub; 60 sampled old profile city URLs: 15 real hubs (200), 45 one 301 → a 200 hub (5 city hub, 40 state hub), 0 failures; real hubs untouched; `/rehab-centers/idaho/coeur-d-alene` lists its facility; `sitemap.xml` **3,140 URLs** (578 county hubs). Runtime errors (1 h): none.

---

## 2026-11-28 · Phase 1 batch 7 · city hubs: show their listings to crawlers, list them in the sitemap

**Owner request:** "continue fixing". Found while checking batch 6's redirect targets.

### What was wrong (checked live as Googlebot, 2026-11-28)
* **102 city hubs showed 0 listings to crawlers although their city has listings.** Their slug carries a state suffix where a city name repeats across states (`madison-al`, `aurora-co`, `peoria-il`, `gainesville-ga`) or differs from the name (`coeur-d-alene`). `inject-city-facility-inventory` keyed the page by its slug, so it found no facility; visitors saw the listings (CityPage matches the hub's city name), crawlers saw an empty page, and the snapshot step skipped those hubs because their crawler page listed nothing.
* **The sitemap listed 30 city hubs** (a hard-coded list in the `sitemap-facilities` edge function); 555 other hubs with listings, now also the targets of the consolidated city combos, were reachable only by links.

### Changes
* `inject-city-facility-inventory`: a hub page is matched by its own city name from `locationSeoData` (the same matching core the SPA uses), falling back to the slug as before. Live data: **585 hubs list facilities (484 before, +101), 1,656 facility links (1,459)**; the 484 that matched before get the identical set; none lost or changed.
* `generate-sitemaps`: every city hub whose page lists facilities is added to `sitemap.xml` (read from the page itself after injection, the rule the snapshot step uses). Hubs without a listing stay out. **2,426 → 2,981 URLs** (+555 hubs); coverage floor raised to 2,981 so losing them fails the build.
* New `city-hub-inventory-match` test (state-suffixed slug, punctuation, plain slug, no listings).
* **No two-hop chain through a vercel.json redirect.** Batch 6's production check found 48 consolidated URLs (`/{topic}-near-me/new-york/new-york`, …) that pointed at `/rehab-centers/new-york/new-york`, itself a vercel.json 301 to `…/new-york-city`: its `.html` still exists, so it counted as a page. `generate-prerender-manifest` now also writes `prerender-redirects.ts` (prerendered paths that vercel.json redirects: 672, with the literal destination, or null for pattern rules); the middleware follows a literal rule to its destination and never targets a redirected path. Covered in `consolidation.test.ts` (no target is a redirect source) and the middleware suite.

### Validation (local)
* `vitest run` 64 files / 1,178 passed. Local inject + sitemap run: 585 hubs, 555 added; `madison-al` listed, `allen` (no listing) not; `check-sitemap-coverage` passes; the `validate-sitemap-robots` orphan warning drops from 1,755 to 1,200.

### Deployment record
* **Merged:** PR #95, squash `01bb541f2b` (SEO Validators green; preview `dpl_E1m3TMaMsvfhk5ch1fTBc9fiq81h`; `dpl_26xxrFtvn1XkeuyZRDQwabcUBBKP` rendered city hubs 585/585 (484), 2,217/2,231 snapshots, every guard passed).
* **Production** READY 2026-11-28 ~16:10 UTC. Live: `/rehab-centers/alabama/madison-al` and `/colorado/aurora-co` list their facilities (0 before); `/drug-rehab-near-me/new-york/new-york` → `/rehab-centers/new-york/new-york-city` in one hop; `sitemap.xml` 2,981 URLs. Re-run of batch 6's check (20 URLs per family): 300 single 301s, 146 targets all 200 + indexable + self-canonical, 0 failures.

---

## 2026-11-28 · Phase 1 batch 6 · 301 consolidation of the thin template families

**Owner decision (2026-11-28):** "301-consolidate all" — every thin template family in `SEO_REMOVAL_PLAN.md` waves A–C is answered with a 301 to its real equivalent and removed from the sitemaps. No 404/410. Reversible by reverting the PR. Wave D (city/county hub merges) is not part of it.

### What is consolidated (one rule set, `src/lib/seo/consolidation.mjs`)
| Family | URLs (CSV) | 301 target |
|---|---:|---|
| `/rehab-marketing`, `/rehab-marketing/**` (state, topic, county, county × service, county × insurance) | 6,704 | `/provider-guides/rehab-marketing-strategies` |
| `/for-providers-in-*`, `/list-your-facility-in-*`, `/get-more-patients-in-*`, `/get-more-{x}-patients-in-*` | 206 | `/for-providers` |
| `/{topic}-near-me/{state}` | 2,910 | the state topic page (detox, outpatient, residential, alcohol, drug, dual diagnosis, Medicaid, Medicare, TRICARE, Aetna, BCBS, Cigna, Humana, UHC), else the state hub |
| `/{topic}-near-me/{state}/county/{c}` · `/{topic}-near-me/{state}/{city}` | 7,126 · 60 | the county hub · the city hub (else the state hub) |
| `/insurance/{carrier}/{state}/county/{c}` · `/insurance/{carrier}/{state}/{city}` | 6,704 · 27 | `/insurance/{carrier}/{state}` (else the carrier page) |
| `/rehab-centers/{state}/county/{c}/{service}` | 2,514 | the county hub (else the state hub) |
| `/{specialty}/{state}` · `/{specialty}/{state}/{city}` (43 specialty segments) | 2,150 · 84 | the state topic page or state hub · the city hub |
| `/{treatment}-in-{city}` (48 treatment prefixes × 288 combo cities) | 13,831 | the city hub; a combo for a city outside the combo list goes to that city's hub when exactly one exists |

**42,241 of the 46,674 prerendered paths** are consolidated. Validated against `SEO_PAGE_DECISIONS.csv`: every row of the 15 approved families matches (the 4 unmatched city-combo rows are the `/…-in-usa` content pages, which stay); **0** rows of any kept family match; **0** targets missing from the prerendered list; **0** chains (no target is itself consolidated).

### How it is served
* **Middleware** (`middleware.ts`): the 301 is answered before any crawler/visitor branch, for every user agent. Targets are checked against the build's prerendered list, so a redirect never points at a page that does not exist. The page files and SPA routes stay in place (that is what makes a revert restore everything).
* **`vercel.json`:** 39 rules removed because they ran before the middleware and sent these families to the noindexed `/search-results` (11 `/{treatment}-in-:city`, 24 `/{topic}-near-me/:state/:city`, 4 near-me aliases that would have formed a chain); 5 `st.-louis`/`st.-paul` alias rules now point at the final page. 298 → 259 redirect rules; `check-redirect-targets` 0 dead, 0 chained.
* **In-app navigation** (`ConsolidationGate`): a click on a stale link to a consolidated URL hands the URL to the server (production builds, not on first load, so it cannot loop where no middleware runs).
* **Sitemaps:** `generate-sitemaps` treats consolidated paths as redirect sources (`node --experimental-strip-types` for the combo city list). Compared with the live `sitemap.xml` (30,376 URLs): **2,426 URLs**; every kept family has the same count as before; the only other drop is 13 treatment × city URLs that batch 5 made 301s. `sitemap-coverage-baseline.json` re-recorded with `--update-baseline` (the combo, provider-landing and total floors drop on purpose); `/rehab-marketing` removed from the required-hub lists of `validate-sitemap-robots` and `check-gsc-indexing`.

### Internal links on kept pages
Before: 1,082 links on kept pages' crawler HTML pointed into these families. Fixed at the source, not by rewriting HTML after the fact:
* City hubs (`generate-seo-html`): 14 combo links → the 6 state treatment pages. 61 older static city pages (written by the manual `generate-all-city-pages`, which the build does not rerun) had 10 combo pills each; patched to the same 6 links, and that script's template changed.
* National near-me pages (`generate-seo-html`, `generate-remaining-nearme`, 29 SPA pages): "by state" links now go to each state's target directly, one per state, under a "Browse by State" heading.
* 47 provider guides: breadcrumb "Rehab Marketing" and the "Rehab Marketing Hub" related link → `/providers/resources` (Provider Resource Hub); the duplicate category crumb that also pointed at `/rehab-marketing` is dropped.
* National treatment hubs, best-in-state, substance and demographic pages: "Explore Nearby Cities" links the city hubs (`cityHubLinks`, existing hubs only) instead of combos.

### Validation (local)
* `vitest run` 63 files / 1,168 passed (new `consolidation.test.ts` checks every prerendered path against the real manifest; the middleware suite checks 15 families → 301 for a browser and for Googlebot, and that kept pages and `-in-usa` pages are untouched). `tsc`: no errors in any changed file. `check:redirect-targets`, `check:internal-links`, `check:redirect-parity` (108/108), `check:undefined-identifiers`, `check:public-navigation`, `check:sitemap-coverage`, eslint on changed files: pass.
* Local build + render of 18 kept pages from every affected template (home, state/city/county hubs, two national near-me pages, two treatment hubs, best-in-state, substance and demographic pages, two provider guides, the provider hub, state treatment and insurance pages, `/for-providers`): **0 links into a consolidated family, 0 links to a missing hub**. Generated HTML of all 4,425 kept pages: 0 links into a consolidated family.

### Batch 5 deployment record
* **Merged:** PR #93, squash `ae7a755902` (preview `dpl_ExBpWWxwBM7MGotzq7Sb7dtZ2sk3`: 2,116/2,130 snapshots, 14 client redirects mirrored, all guards pass).
* **Production** READY 2026-11-28. Live checks as Googlebot: `/treatment-types/detox-programs/texas/arlington` → 301 `/rehab-centers/texas/arlington-tx`; `…/alcohol-rehabilitation/new-york/brooklyn` → `/rehab-centers/new-york/new-york-city`; `…/outpatient-programs/california/los-angeles` and `…/drug-addiction/ohio/columbus` → their city hubs; `/treatment-types/detox-programs/texas` links city hubs and 0 treatment × city pages; the Calistoga profile links only `/rehab-centers/california`. Runtime errors (1 h): none.

### Deployment record
* **Merged:** PR #94, squash `ef209f56c5` (SEO Validators green; previews `dpl_3pJzrc4SvMAi5mz1vBVTVappZtxp` and `dpl_BeXeBEs1EfFKaWudB3cAL2bk3jhH`: 2,116/2,130 snapshots, 14 client redirects mirrored, same per-family counts as batch 5, every guard passed, 259 redirect rules 0 dead / 0 chained).
* **Production** READY 2026-11-28 ~15:36 UTC. Live check (`rehablookup.com`, 25 URLs from each of the 15 families, Googlebot UA plus a browser UA on about one in five): **449 requests, all 301**, single hop. 172 distinct targets: 171 return 200, indexable, canonical = itself; 1 (`/rehab-centers/new-york/new-york`) is a vercel.json 301, fixed in batch 7.

### Not done
* The sitemap edge function lists only 30 city hubs (a hard-coded list); about 1,070 city hubs, now the targets of the city combos, are reachable by links and redirects but not listed. Fixed in batch 7 for the hubs with listings.
* Wave D (city/county hub merges) waits for the SAMHSA decision.

---

## 2026-11-28 · Phase 1 batch 5 · crawler 404s from internal links

**Owner request:** "continue fixing".

### What production showed (Vercel observability, 2026-11-24 → 11-28, search and AI crawlers)
* Googlebot: ~810 × 200 in four days (low crawl rate), almost no errors. AI crawlers: GPTBot 5,390 × 404 and PerplexityBot 2,504 × 404, almost all on 11-24 (the first day after the firewall change), one or two hits per URL across thousands of URLs.
* Two sources, both **internal links to pages that do not exist for crawlers**:
  1. **Facility profiles → missing city hubs.** Every profile linked `/rehab-centers/{state}/{lowercased city}` (breadcrumb, BreadcrumbList schema, "Rehab centers in {city}"). City hubs exist only for the 1,103 cities in `locationSeoData`, so **2,165 of 3,796 profiles** (1,551 cities) linked a 404, some with the wrong slug (`arlington` vs `arlington-tx`); 18 DC profiles linked a non-existent DC state hub.
  2. **State treatment pages → treatment × city pages.** The state pages linked ~1,750 `/treatment-types/{type}/{state}/{city}` pages; ~1,680 had no crawler page (404 for crawlers, a working SPA page for visitors). Measured against the city hub, these pages listed **92% (drug addiction; 120 of 183 identical), 84% (outpatient), 74% (dual diagnosis)** of the same facilities; only detox (38%) and alcohol (37%) were distinct subsets, 29 pages with ≥ 3 listings.

### Changes
* **One resolver for location links** (`src/lib/seo/cityHubs.mjs`, shared by the SPA and `generate-facility-profiles-html.mjs`): link a city hub only when it exists, using its real slug; otherwise show the city as plain text and link the state hub; states without a hub (DC) likewise. Applied to profile breadcrumbs, BreadcrumbList schema, related links and the "Search other rehab centers" block; "Find Rehab" now links `/locations` instead of the `/rehab-centers` redirect. Regenerated locally: **11,154 location/treatment links in 3,796 profiles, 0 broken** (2,165 profiles had a broken city link before).
* **Treatment × city pages consolidated into the city hubs (301).** `/treatment-types/{alcohol-rehabilitation|detox-programs|drug-addiction|dual-diagnosis-treatment|residential-inpatient|outpatient-programs}/:state/:city` → `/rehab-centers/:state/:city`, with 26 explicit rules for slugs whose hub differs (e.g. `texas/arlington` → `arlington-tx`, NYC boroughs → `new-york-city`, no hub → state hub) and 23 legacy alias rules re-pointed so no chain forms. App routes navigate the same way; the six city components and `TreatmentCityHero` are deleted. State treatment pages keep the "by city" list (cities with matching listings) but link each city hub. State-level treatment pages are unchanged. This supersedes batch 4's data-driven city redirect.

### Validation (local)
* `vitest run` 62 files / 1,107 passed (new `locationHubs` tests: real hub, alternate slug, no-hub town, every resolvable hub has a prerendered page); lint, `check:undefined-identifiers`, `check:redirect-parity` (0 missing), `check-redirect-targets` (0 dead, 0 chained), internal links: pass.
* Local render: `/treatment-types/outpatient-programs/texas` links 20 city hubs and 0 treatment × city pages; `/treatment-types/outpatient-programs/texas/dallas` → `/rehab-centers/texas/dallas`; the Calistoga facility profile links no missing hub.

---

## 2026-11-24 · Phase 1 batch 4 · consolidation of the app-noindexed pages, international opt-in

**Owner request:** "International patients: add it so providers can opt in." "About 520 noindex pages: consolidate, fix thin, duplicate, template pages. We want to ensure all remaining pages are fully indexable and rank correctly." Firewall AI Bots change done by the owner. Then: "when done, merge and deploy".

### Firewall (owner change) — verified
Vercel observability, 2026-11-23 20:30 → 2026-11-24 06:00 UTC, AI bot categories: every request `waf_action = allow` (PerplexityBot 11,817; GPTBot 4,623; OAI-SearchBot 239; Applebot 11; no deny or challenge rows). Note: `shapbot` made 224,502 requests in the same window (allowed).

### What the ~520 noindex pages were (local render of every treatment/resource/content route + production build reports)
| Group | URLs | Why noindex | Evidence (GSC 16 months, top-1,000 export) |
|---|---:|---|---|
| Specialty × state: faith-based, fentanyl, free, luxury, men's, sober living, veterans, women's (+ holistic route) | 400 (+9 city variants) | Always noindex: template text over the same listings as `/rehab-centers/{state}` (the substring "filter" fell back to every facility in the state) | 13–662 impressions per specialty across 50 states |
| Treatment × city (residential, outpatient, dual diagnosis, alcohol, detox, drug) | ~95–120 of 210 | noindex when 0 listings in the city match the treatment, **and** while facility data was still loading, which is why the count varied 498–576 between builds | outpatient-city 4,225 impressions / 9 clicks across 120 URLs; others less |
| Resource overlap articles (3) | 0 reachable | The three slugs no longer exist; no HTML, sitemap entry or link | — |

**Data check (2026-11-24):** facility services record CBT, aftercare, trauma, MAT (1,955), dual diagnosis (1,853), outpatient (1,437), 12-step, IOP, detox (723), PHP, family therapy; gender "Men Only" 140. **Nothing records faith-based, veterans, women's, luxury, sober living, free/sliding-scale or holistic. 0 of 3,796 public listings are `verified`.**

### Changes
* **Specialty × location → location hubs (301).** `vercel.json`: `/treatment-types/{specialty}/:state[/:city]` → `/rehab-centers/:state[/:city]` for the 9 specialty slugs (and the old `/treatment-types/holistic/:state` rule now points at the state hub, no chain). App routes navigate the same way; `StateTreatmentExpandedPage` / `CityTreatmentExpandedPage` deleted. The national specialty guides stay; their state grid now links the state hubs and says the listings do not record the specialty. The sitemap generator drops redirect sources automatically.
* **Thin treatment × city pages → state treatment page.** When the live directory has loaded and no listing in the city matches the treatment, the page redirects to `/treatment-types/{type}/{state}`; the snapshot step mirrors that as a crawler 301 and removes the URL from the built sitemaps. Decided per build from live data, never on cached or failed data (≥ 500 facilities required). Pages with matching listings stay and are indexable for visitors and crawlers alike (no noindex is ever rendered while data loads).
* **State treatment pages** list (grid and hero chips) only the cities whose page stays; the hero no longer says "Verified … programs" and counts "cities with listings".
* **"Verified" claims removed from public copy** (62 phrases in 38 files: "Compare verified programs", "connects you with verified treatment facilities", "largest verified rehab directory in the U.S.", "Each facility verified for licensing, accreditation, and quality of care", "Verified facilities receive 3× more inquiries"). `check:trust-claims` now blocks them.
* **Article bodies (data correction, with backup).** The new trust rule failed the first preview build on 9 resource guides generated from `blog_articles`. Migration `20261124000200_articles_remove_verified_listing_claims.sql` (applied): backed up 15 affected rows to `seo_recovery_backup.blog_articles_verified_copy_20261124` (RLS-locked, not readable by anon), then rewrote only the matched phrases ("find verified treatment centers" → "find treatment centers"; Philadelphia's "contacting our team for personalized guidance" → "contacting the facilities directly"). Verified: 15 changed, 0 remaining, valid JSON; published_at and medical-review dates untouched. Rollback in the file.
* **International patients: provider opt-in.** Migration `20261124000100_international_patients_provider_opt_in.sql` (applied; drops the Concierge-only trigger; 0 rows changed; rollback in the file). Listing editor and Add Location offer the switch to every owner; the public profile badge, the crawler profile page and a new "Facilities that accept international patients" list on `/us-rehab` and `/us-rehab/international-patients` show opted-in listings (renders nothing until one opts in). Also removed "1,000+ vetted facilities" and "We've helped thousands of international clients" from the international pages.

* **Last divergences found by the preview build** (the snapshot step now names every kept route):
  * 5 retired article slugs (`aftercare-planning`, `luxury-vs-standard-rehab`, `recovery-support-groups`, `understanding-levels-of-care`, `holistic-recovery-approaches`) had no article record, but the `sitemap-facilities` edge function's static list still advertised them and stale HTML files remained. They now 301 to the closest live guide, and the files are deleted.
  * A timing gap: when a snapshot retried with a cold page load, a thin city page could be captured before the directory data arrived (29 pages in one preview build). Pages that decide from the live directory now render a hidden `data-snapshot-wait` marker until it loads, and the snapshot step waits for it (20 s) before judging the page.
  * `/rehab-centers/new-york/new-york` (a batch 3 301 source) is no longer picked up from city-hub files.
  * `sitemap-extras.xml` still advertised 10 URLs that now 301 (the `/*-rehab-centers` aliases, `/near-me`, NYC `new-york`, a specialty city page). Removed, and `generate-sitemaps` now drops redirect sources from extras on every build.
* **Final preview** (`dpl_7g8hhhzpTJvSyS2Cmtq2pRDzW4Us`): 2,188/2,341 snapshots; **0** "SPA noindex vs indexable generator page" (519 before); 152 client redirects mirrored as crawler 301s; resources 109/109; all guards pass.

### Validation (local)
* `vitest run` 61 files / 1,103 passed; `check:undefined-identifiers`, `check:redirect-parity` (103/103), `check-redirect-targets` (0 dead, 0 chained), internal links, trust claims, fake inventory, retired-concierge shell: pass.
* Local render (fresh build, live data): specialty state/city pages → state/city hub; `/treatment-types/residential-inpatient/texas/dallas`, `/…/alaska/fairbanks`, `/outpatient-programs/hawaii/kailua` → state treatment page; `/outpatient-programs/texas/dallas`, `/dual-diagnosis-treatment/texas/dallas` snapshot as indexable pages; residential Texas lists 0 cities (no Texas listing records residential care), outpatient Texas lists 20.

### Deployment record
* **Merged:** PR #92, squash `391f60f2b5` (SEO Validators green; final preview `dpl_3ySLvwd23kmJ2vKW28SZo7GaCJgg` clean).
* **Production:** `dpl_7SyeddSRvkKnKTZDUpNHhgTveM25` READY 2026-11-24 ~08:20 UTC (aliases rehablookup.com, www). Build log: 2,331 routes selected (2,754 before the batch), 2,188 snapshots, **0 routes where the app is noindex but crawler HTML was indexable (519 in batch 3's production build)**, 143 client-side redirects mirrored as crawler 301s, resources 109/109, city hubs 484/484, no other divergent route. Runtime errors (1 h): none.
* **Database (applied earlier, live before the deploy):** `20261124000100` (international opt-in), `20261124000200` (article copy, backup in `seo_recovery_backup`).
* **Not verified from here:** live HTTP on rehablookup.com (Vercel Security Checkpoint). Owner checks in Search Console: URL Inspection on `/treatment-types/faith-based-rehab/texas` (expect 301 → `/rehab-centers/texas`), `/treatment-types/residential-inpatient/texas/dallas` (expect 301 → `/treatment-types/residential-inpatient/texas`), `/treatment-types/outpatient-programs/texas/dallas` (expect 200, indexable); resubmit `sitemap-index.xml`.

### Not in this batch (owner approval still required)
The removal waves A–D in `SEO_REMOVAL_PLAN.md` (~37,000 near-me, city-combo, insurance × county, county × service and provider-marketing URLs) are a separate decision: they are excluded from crawler snapshots and keep their generator pages.

---

## 2026-11-23 · Phase 1 batch 3 (remaining problems) · code + one edge function

**Owner request:** "continue fixing the remaining problems" — the items left open after batch 2.

### Commits (branch `henry/zealous-lovelace-83d834`, PR #91)
| Commit | What |
|---|---|
| `b499d7c072` | 14 `/us-rehab` pages: removed claims that RehabLookup runs intake forms, matches patients, coordinates visas/flights/airport transfers, verifies insurance, negotiates with facilities or pre-vets its network. The step flows now say: define your needs → compare programs → contact the facility (admission letter, arrival; you book travel) → begin treatment. |
| `dfdf306ef9` | **Concierge Partner add-on retired in the provider portal.** It was still sold at $1,000/month with "advisor-matched introductions" from a service that no longer exists; 0 facilities ever held it, 0 introductions were ever made, 0 active subscriptions of any kind. `/provider/marketing/concierge` now explains the retirement; hub cards, dashboard tile, mobile nav, plan table, listing-editor upsell, Help and Knowledge Base no longer offer it; `create-checkout-session` returns 410 `PRODUCT_RETIRED` for `concierge`. ROI widget "Verified Leads" → "Direct Inquiries". |
| `a4b9406783` | Visitors and crawlers now land on the same page: (1) the 50 "best cities" state articles — the app used a different slug from the prerendered page/sitemap; aligned, old app slug 301s; (2) 12 dead-end or duplicate routes 301 (edge + app) to their true equivalents (`/*-rehab-centers` → hub, `/near-me` → `/rehab-near-me`, 3 `/treatment-types` aliases, NYC `new-york` → `new-york-city`); (3) routes whose React page redirects visitors client-side are mirrored as 301s for crawlers via a build-generated `crawler-redirects.ts`, and removed from the built sitemaps. |

### Validation
* `vitest run`: 61 files, 1,103 passed. `check:undefined-identifiers` passes. `check:redirect-parity`: every SPA redirect mirrored; `check-redirect-targets`: all resolve. Lint clean on changed files.
* Local snapshot test: both sampled "best cities" articles now render for visitors and snapshot; client redirects recorded only when the destination exists in the build.

### Deployment record
* **Merged:** PR #91, squash `49bdce4bca`. SEO Validators passed on the final head. The final preview (`dpl_8CtGgLsLHUxGiqPp5pysamj8JyEJ`) wrote 2,183/2,754 snapshots and mirrored 59 client-side redirects, and every build guard passed (retired-concierge scan of 100,935 artifacts, trust claims, analytics, redirect targets, internal links).
* **Production:** `dpl_J3w58ZCDVeqB6M5Cn6GPJvWHCVer` READY at 2026-11-23 20:16 UTC (aliases rehablookup.com and www). Build log: 2,175/2,754 snapshots via Playwright's Chromium; all 150 state articles snapshot (0 kept); **59 client-side redirects mirrored as 301s for crawlers**. Vercel runtime errors (last hour): none.
* **Edge function:** `create-checkout-session` deployed from `main` by workflow run 45253901305 (success). The live version 21 contains the `PRODUCT_RETIRED` guard.
* **Not verified from here:** live HTTP responses on rehablookup.com. This environment is challenged by the Vercel Security Checkpoint, so the owner's URL Inspection is the production check, for example `/drug-rehabilitation-ohio` with a Googlebot UA should return 301 → `/treatment-types/drug-addiction/ohio`.
* **Observation:** the "SPA noindex vs indexable generator page" count varies between builds (498 / 511 / 519). Some treatment × state pages decide indexability from live data at render time. Those routes keep their generator page, so the variation cannot regress anything. It is part of the noindex alignment decision.

### Known issues / not done
* **International acceptance on listings** stays locked behind the retired add-on (UI + a DB trigger), so no listing can mark "accepts international patients". Unlocking it for every claimed listing is a schema change for the owner to approve.
* Fixed in a follow-up commit: `/drug-rehabilitation-{state}` URLs (3 are in `sitemap-extras.xml`) redirected visitors to `/treatment-types/drug-addiction-treatment/{state}`, which has no page. They now go to `/treatment-types/drug-addiction/{state}` (which exists for every state), so the crawler mirror picks them up too.
* 511 routes the app marks noindex still serve indexable generator HTML to crawlers; aligning them is part of the removal decisions.
* Vercel Firewall AI Bots setting: owner action.

---

## 2026-11-23 · Phase 1 batch 2 · deployment record

* **Final preview (head `603daff1d8`):** build green in 21 min. `[crawler-snapshots] 2133/2754 snapshots written in 908s` — home 1, state hubs 50/50, **city hubs 484/485**, county hubs 438/438, provider guides 254/254, insurance hubs 17/17, government-payer state pages 150/150, resources 109/114, state articles 100/150, content pages 147/169, treatment types 383/926. Kept on generator HTML: 511 the app marks noindex, 59 that 404 for visitors, ~30 the app redirects. Every guard passed on the snapshot output (`check:directory-public-shell`, `check:no-fake-inventory`, `check:trust-claims`, `check:crawler-analytics` on 100,923 files, `check:canonical-ga` 0 errors on 50,461 pages, 0 dead redirects).
* **Merged:** PR #90 squash-merged as `b2cecafd5b`.
* **Production:** Vercel `dpl_Cc7TdhMdaYVKVweFRBTcxyQm3dg1`, **READY 2026-11-23 18:31:54 UTC**, aliased to `rehablookup.com` / `www`. Production build: `[crawler-snapshots] 2147/2754 snapshots written in 1070s`; all guards passed. Runtime errors in the following hour: none.
* **Edge functions (10):** the first dispatch of "Deploy all stale edge functions" failed for every function — the workflow installs the latest Supabase CLI, which now refuses non-interactive deploys without `--yes` ("Nothing was changed"). Fixed in the workflows (`--yes`), re-dispatched; that run hit a GitHub API rate limit while installing the CLI and was re-run once. **Result: 10/10 deployed** (`placement-monitor`, `send-concierge-notifications`, `send-lead-message`, `send-marketing-followup`, `send-message-notifications`, `send-review-notification`, `send-tour-notifications`, `submit-marketing-lead`, `support-ticket-reply`, `support-ticket-status`). Verified: live `send-lead-message` v5 links `/contact`.
* **Database:** `20261123000200` applied earlier the same day (see batch 2 entry).
* **Not verified — production HTTP**: this environment is still challenged by the Vercel Security Checkpoint. Owner: GSC URL Inspection → *Test live URL* on `/`, `/rehab-centers/texas`, `/rehab-centers/texas/houston`, `/treatment-types` and `/for-providers` — the rendered HTML should now match what a visitor sees, and `/rehab-centers/texas` should contain links to `/center/…` pages.
* **Still owner-only:** Vercel Firewall → AI Bots → Off/Log (AI search crawlers are still denied until then).

---

## 2026-11-23 · Phase 1 batch 2 (owner-requested fixes) · code, one schema change, edge functions

**Owner request (2026-11-23):** allow AI search engines; fix crawler/visitor parity; remove GA from crawler-only HTML; fix every listed remaining problem (facility sitemap, thin hubs and homepage, facility-card links, seeker emails, `/ads` `/lp/convert` `/insurance-verification`, the CEO "65,000 users" claim, `/rehab-centers?…`); document the SAMHSA expansion as deferred. Owner also reported the May 29 GA tag switch (checked; see root-cause doc).

### Commits (branch `henry/zealous-lovelace-83d834`, PR #90)
| Commit | What |
|---|---|
| `127cca65ef` | 9 public pages + provider Settings no longer crash (missing `Search` imports; removed setters still called). New `check:undefined-identifiers`. |
| `dc212732fd` | Crawler snapshots of the live SPA (`render-crawler-snapshots.mjs`, route selection, fail-soft browser provisioning); homepage snapshot for crawlers; AI agents in middleware + robots.txt; facility cards are real links; comparison pages render; privacy notice served; trust guard scans snapshots. |
| `6dfc6843cf` | GA removed from 46,665 committed crawler-only pages; `backfill-ga-snippet` replaced by `strip-crawler-analytics` (+ `--check`). |
| `794308c223` | Seeker emails/SMS in 10 edge functions: no `/account/*`, `/seeker-auth`, `/concierge` links. |
| `185687960e` | `/ads/:slug`, `/lp/convert` → `/`; `/insurance-verification`, `/vob`, `/verify-insurance` → `/insurance` (0 submissions ever recorded); honest insurance CTAs; `/rehab-centers?<query>` → `/search-results`. |
| `77ae92dd43` | April 2026 traffic post rewritten as a correction (headline overridden); CEO note claims removed. |
| `c971005138` | Migration `20261123000200_facilities_updated_at_ignores_ranking_scores.sql`. |
| `da07059edb` | Build and CI wiring. |

### Data / platform changes
* **Applied 2026-11-23** (Supabase `mldbxpntzcjalgjmwnqa`): trigger `update_facilities_updated_at` now runs `facilities_touch_updated_at()`. Verified in two rolled-back transactions: a score-only update keeps `updated_at`; a description edit bumps it. No rows changed. Rollback SQL in the migration header. (The first attempt timed out waiting for confirmation and applied nothing; the retry succeeded.)
* **Not changed:** the Vercel Firewall (this integration returns "access denied" for firewall settings). Owner steps are in the handoff.
* **Edge functions:** source changed; deployment via the existing "Deploy all stale edge functions" workflow after merge (see the deployment record below).

### Validation
* `vitest run`: 61 files, 1,103 tests passed.
* `tsc`: 108 errors (was 121; **0 undefined-identifier errors**, was 13). `check:undefined-identifiers` passes.
* ESLint on changed files: 0 new errors (4 pre-existing `require()` errors in `seeker-account-retirement.test.ts`, untouched lines).
* `check:redirect-parity`: 92 SPA redirects ↔ 92 vercel.json 301s, 0 missing. `check-redirect-targets`: 0 dead. `check:crawler-analytics`: 0 files with GA.
* Snapshot renderer, local production-equivalent `dist/` (dry run, 3,630 routes): 2,910 snapshots in 21 min on 4 cores; failures were the crashes and not-found pages since fixed, plus the parity gaps listed in ADR-001.
* After the fixes, local full run: 2,941 of 3,630 routes snapshotted in 1,284 s (2,803 via in-app navigation); `check:trust-claims` clean across all 2,941 snapshots.
* **Vercel preview builds.** Chromium launched on Vercel's build image (`[snapshot-browser] chromium-headless-shell ready`, `[crawler-snapshots] browser via playwright`) and rendered the 2,300-route production set in about 7 minutes. Two previews then **failed on purpose**: the existing retired-product guard (`check:directory-public-shell`) now sees the live pages, and found concierge copy that visitors had been shown all along — about 330 city pages ("our concierge team can help"), 300 treatment × state pages ("Our concierge team can help verify your benefits"), the `/for-providers` Concierge add-on, Concierge Partner section and FAQ, plus homepage and `/insurance` lines. All were rewritten (commits after `da07059edb`), and the guard passes on a re-rendered sample.
* SEO Validators CI initially failed `check:crawler-analytics` because 13 generators inlined the GA tag (the build strips it later; CI regenerated facility profiles without stripping). The tag was removed from the generators; CI passes.

### Known issues / not done
* **International pages (`/us-rehab/*`, `/international`, `/travel-to-usa-for-rehab`)** still describe a retired international placement service in about 22 places ("We coordinate visa documents, flights, and airport transfers", "Our team helps verify your coverage and negotiate with facilities"). The guard does not catch this wording. Keeping, rewriting or retiring these pages is an open owner decision.
* Provider-only screens (Knowledge Base, ROI widget) still describe concierge placements and "Verified Leads". They are not public pages, but they misdescribe the product to providers.
* Parity gaps kept on generator HTML pending the removal decisions: 575 routes the app itself marks noindex, 63 that 404 for visitors (50 "best cities" state articles and about 13 others), and treatment × city pages that the app redirects to the state page.
* The Vercel Firewall still denies AI search crawlers until the owner changes the AI Bots setting.

---

## 2026-11-23 · Phase 1 batch 1 · deployment record

* **CI on PR #89 (head `e1a6401a43`):** SEO Validators passed; Vercel preview `dpl_4dDVmV1sxriEbFCfRb33Muv27sbZ` built and deployed.
* **Merged:** PR #89 squash-merged to `main` as `a81a79a294`. SEO Validators passed again on the push to `main`.
* **Production:** Vercel deployment `dpl_ByWrZ5ruxRQJKUtLjqXt3zFZxfJU`, target production, **READY at 2026-11-23 03:51:30 UTC**, aliased to `rehablookup.com` and `www.rehablookup.com`.
* **Production build log (Vercel's own build, live database):**
  * `check-trust-claims`: 50,466 public files, 3,796 facility schema nodes, 1,109 source files, clean.
  * `check-redirect-targets`: 219 redirects, 0 dead, 0 chained.
  * `check-canonical-ga`: 50,461 pages, 0 canonical errors.
  * `check-public-directory-truth`, `check-public-navigation`, `check-inquiry-routing-prerender` and `check-pro-phone-visibility` all passed.
* **Runtime errors:** none reported for the project in the hour after deploy.
* **Not verified — production HTTP responses.** Every request from this environment (browser UA and Googlebot UA, plus Vercel's authenticated fetch of the preview) receives the Vercel Security Checkpoint (`429`, `x-vercel-mitigated: challenge`). This is the challenge for unclassified automation, not evidence about Googlebot. **Owner action:** GSC → URL Inspection → *Test live URL* on `/locations` (expect 200, indexable), `/rehab-centers` (expect 301 → `/locations`), and one `/center/*` page (expect JSON-LD without opening hours, Psychiatry or `knowsAbout`, and a provenance notice); then resubmit `sitemap.xml`. Weekly, check Vercel observability for `googlebot` / `allow` / 200.
* **Rollback:** Vercel → Deployments → promote `dpl_DqE67ckwyDbUsZGPT5cSatbQmTMv` (previous production, `f31fd7dbf6`), or revert `a81a79a294`. The database change is independent; see the migration header for its rollback SQL.

## 2026-11-23 · Phase 1 (Critical SEO recovery, batch 1) · code + one data migration

**Owner approval (2026-11-23):** the first safe repair batch, covering structured data, medical-review claims, misleading statements, account/service messaging, crawler/visitor consistency, confirmed technical defects, validation, and SAMHSA pipeline *preparation*. **Not approved:** bulk deletion, mass redirects, publishing staged facilities, or merging `seo/content-uniqueness-audit` (open PR #88).

### Commits (branch `henry/zealous-lovelace-83d834`, PR #89)
| Commit | What |
|---|---|
| `6b91555cbd` | Facility schema truth + provenance (`src/lib/seo/facilityTruth.mjs` shared by `generate-facility-profiles-html.mjs` and `SEO.tsx`/`CenterProfile.tsx`); Organization/MedicalWebPage schema corrected; 7 unit tests |
| `0078190e0e` | Migration `20261123000100_seo_recovery_clear_bulk_medical_review_stamps.sql` (backup + clear the bulk "medically reviewed" stamp); Authors copy |
| `b0c8f25f74` | `/rehab-centers` 301 → `/locations` (was → noindexed `/search-results`); crawler `/locations` hub generator; robots.txt unblocks retired 301 sources; stray `public/vercel.json` deleted |
| `d7b4495607` | `scripts/check-trust-claims.mjs` blocking guard in `build:vercel`, `validate:blocking` and the SEO Validators workflow |
| `15d4a0339c` | Source copy corrections (React, data configs, generator templates) plus two crash fixes (`<Search />` without import in `About.tsx` and `MidArticleCTA.tsx`) |
| `3eb81a5210` | Same rules applied to the committed prerendered corpus (32,664 files), plus `/locations` breadcrumb links |

### Data change (production database)
* Applied `seo_recovery_clear_bulk_medical_review_stamps` on 2026-11-23, Supabase project `mldbxpntzcjalgjmwnqa`, via MCP `apply_migration`.
* **Backup:** `seo_recovery_backup.blog_articles_medical_review_20261123` (40 rows) and `seo_recovery_backup.blog_authors_20261123` (1 row). The schema is RLS-enabled, with privileges revoked from anon/authenticated.
* **Verified after applying:** 40 rows backed up; 0 articles still carry `medical_reviewer_id` / `last_medically_reviewed_at`; the author row reads "RehabLookup Health Content Team" with credentials NULL.
* **Rollback:** SQL in the migration header.
* This change is live immediately, with no deploy needed: the SPA reads these columns at runtime, so the "Medically reviewed by" bylines and article `reviewedBy` schema disappear now.

### Validation
* `vitest run`: 61 files, 1,103 tests passed, including the new `facilityTruth` tests and an updated `directoryArticleOverride` expectation.
* `tsc -p tsconfig.app.json`: 121 errors, against 123 on `main`. All are pre-existing; the two removed were real `<Search />` crashes. No new errors in changed files.
* ESLint on all changed files: 0 errors.
* `check:trust-claims`: clean on the committed tree (46,670 public files, 1,109 source files).
* Production-equivalent `prebuild:vercel` + `build:vercel` in a throwaway worktree of the branch, against the live database (read-only): **exit 0.** The post-generation `check:trust-claims` covered 50,466 public files, 3,796 facility JSON-LD nodes and 1,109 source files, all clean. `check-redirect-targets`: 0 dead targets. `/locations` rendered with 1,824 words and 1,170 links.
* Crawler/visitor parity on that build (`tools/render_parity.mjs`; local reproduction, not production): results in `ADR-001-single-document-rendering.md`. `/locations` titles, H1 and canonical now match; other templates still diverge (Phase 3).
* **Not verified:** production HTTP responses. Every request from this environment receives the Vercel Security Checkpoint (unclassified automation), so live checks must come from GSC URL Inspection or an allowlisted network.

### Documents added or updated in Phase 1
* New: `SEO_ROOT_CAUSE_INVESTIGATION.md`, `SEO_SAMHSA_IMPORT_PLAN.md`, `SEO_SAMHSA_VALIDATION_APPENDIX.md`, `SEO_REMOVAL_PLAN.md`, `ADR-001-single-document-rendering.md`, `tools/reassess_decisions.py`, `tools/render_parity.mjs`.
* Replaced: `SEO_PAGE_DECISIONS.csv` (adds `phase1_class`, `destination_check`, `evidence_gaps`; still every destructive row `PENDING_OWNER_APPROVAL`).
* Updated: master audit (status per finding, F-26–F-29), baseline (count reconciliation, revised §7), handoff, content roadmap, monitoring plan.

### Known issues / not done in this batch
* The paid landing pages `/ads/:slug` and `/lp/convert` still collect leads for a flow that has no concierge behind it. False claims were removed, but whether to keep them is a **product decision**.
* `/insurance-verification` is live and noindexed, and still promises an "admissions team" check. **Product decision.**
* Seeker-facing edge-function emails (`send-concierge-notifications`, `send-tour-notifications`, `placement-monitor`) still link to retired `/account/*` URLs. They are not redeployed in this batch (backend scope).
* The CEO article override still claims "65,000 users we served in April". It is flagged for editorial review.
* The 40 previously "reviewed" articles are now shown as unreviewed, pending real clinical review.
* gtag is still injected into crawler-only HTML (F-15); the live `sitemap-facilities` function may still differ from source (F-14). Both are batch 2.
* Firewall denies Applebot and AI search crawlers (F-26): owner decision.

---

## 2026-11-22 · Phase 0 (Baseline and system discovery) · documentation only

**Production code, routes, redirects, sitemaps, templates and data: NO CHANGES.**

### Added
* `docs/seo-recovery/`:
  * `SEO_MASTER_AUDIT.md`
  * `SEO_PERFORMANCE_BASELINE.md`
  * `SEO_URL_INVENTORY.csv` (50,607 rows)
  * `SEO_PAGE_DECISIONS.csv` (50,607 rows; every destructive row `PENDING_OWNER_APPROVAL`)
  * `SEO_KEYWORD_MAP.csv` (308 clusters)
  * `SEO_CONTENT_ROADMAP.md`
  * `SEO_MONITORING_PLAN.md`
  * `SEO_PHASE_HANDOFF.md`
  * this log
* `docs/seo-recovery/data/gsc-2026-11-22/`: CSV conversions of the GSC exports supplied on 2026-11-22 (Performance, Generative AI features, Page indexing, Indexed list).
* `docs/seo-recovery/data/ga4-2026-11-22/`: the GA4 Reports snapshot as supplied.
* `docs/seo-recovery/tools/`: reproducible analysis scripts (Python 3 stdlib only; no repo dependencies). See `tools/README.md`.

### How the evidence was produced
* **Production-equivalent build:** in a throwaway git worktree of `main@f31fd7dbf6`, ran the `build:vercel` generator steps against the live Supabase project, read-only via the anon key: `generate:seo-html`, `generate:county-pages`, `generate:missing-html`, `generate:gsc-recovery-html`, `generate:facility-profiles-html`, `generate:resources-html`, `generate:all-missing-html` (**failed locally: `xml2js` not installed; not a site defect**), `generate:remaining-nearme`, `generate:missing-nearme`, `sync:prerendered-shell`, `patch:og-image`, `backfill:ga-snippet`, `inject:city-inventory`, `inline:directory-stats`, `generate:sitemaps`, `generate:prerender-manifest`. Result: 50,380 prerendered routes; sitemaps 30,793 + 233 + 3,796. The worktree was discarded and nothing was committed from it.
* **Committed-corpus scan:** 46,668 files. `scripts/check-content-uniqueness.mjs` (from unmerged commit `7782620896`) was run read-only: 97.1% duplicate bodies, 98.7% thin.
* **Read-only SQL** against Supabase `mldbxpntzcjalgjmwnqa` (facility counts, child-table coverage, staged SAMHSA facets).
* **Vercel API:** project, domains, deployments, audit events. Firewall config read was denied.
* **Live HTTP:** blocked by the Vercel Security Checkpoint (429) for every request from this environment.

### Known issues / limits recorded
* No live HTTP verification was possible (F-06).
* GSC Pages and Queries exports are 16-month totals capped at 1,000 rows, about 99% from before the collapse.
* GA4 has no key events; it is only available as the snapshot.
* Backlink data unavailable.
