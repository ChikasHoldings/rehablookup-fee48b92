# Guide drafts for medical review

2026-11-28. Owner decision: build original guides as **drafts for the medical reviewer before publishing**.

The three drafts are in `blog_articles` with `status = 'draft'`. Migration: `supabase/migrations/20261128000200_guide_drafts_for_medical_review.sql`.

**They are not public.**
- Row-level security exposes only published articles.
- Every reader filters on `published`: the resources generator, prerender, sitemap and share cards.
- The anonymous API returns nothing for these slugs (checked 2026-11-28).

`medical_reviewer_id`, `last_medically_reviewed_at` and `published_at` are empty. No page claims a review that has not happened.

## Why these three topics
The content roadmap (§3.1–3.2) listed eight guides, and five of its topics are already covered by published articles:
- IOP vs PHP: `php-vs-iop-vs-outpatient`.
- Sober living vs halfway house: `sober-living-guide`, which cites NARR.
- Medicaid vs private insurance: `does-medicaid-cover-drug-rehab` and `private-pay-vs-insurance-rehab`.

The drafts fill gaps no published article covers:

| Draft (slug) | Gap it fills | Links into the site |
|---|---|---|
| `asam-levels-of-care-explained` | No published article mentions ASAM, the framework programs, states and insurers use to set the level of care | Treatment type pages; insurance appeal guide |
| `medicare-coverage-addiction-treatment` | Medicare is on record for about 48% of listings, but no article explains what Medicare covers | Payment facts on hubs; seniors |
| `state-funded-addiction-treatment` | People without insurance, and the state agency block now on every hub | State agency block; Medicaid article; 988 |

## How to review
Each draft opens with a "DRAFT FOR MEDICAL REVIEW" paragraph and marks every specific claim with **[Reviewer: …]**, naming the source to check. Before publishing:

1. Check each marked claim against the cited source. Edit it, or delete it if it cannot be confirmed.
2. Remove the draft note paragraph and every `[Reviewer: …]` marker.
3. Set `medical_reviewer_id` (a reviewer with a license on file) and `last_medically_reviewed_at`.
4. Set `status = 'published'`. The publish trigger sets `published_at` and pings IndexNow.
5. Redeploy, or wait for the next deploy, so the article is prerendered for crawlers and listed in the sitemap.

### Claims flagged for verification
* **ASAM:**
  * the 4th edition year (2023) and its level names and numbers (2.5 renamed, 2.7, 3.x);
  * the IOP and PHP hour thresholds (≥9 / ≥20 hours a week; 6 for adolescents);
  * the six dimensions (4th vs 3rd edition names);
  * the withdrawal-risk wording (alcohol and benzodiazepines vs opioids), against SAMHSA TIP 45 and NIAAA.
* **Medicare:**
  * the 190-day psychiatric hospital limit;
  * the OTP bundled benefit (SUPPORT Act, 2020);
  * the IOP benefit and MFT/MHC billing (from 1 January 2024);
  * Part D vs Part B for buprenorphine, naltrexone and methadone;
  * the exclusion of non-hospital residential stays;
  * Medicare Advantage supplemental benefits.
* **State-funded:**
  * the block grant's current name (SUPTRS, formerly SABG);
  * that state agencies administer it in every state;
  * the statutory priority populations (pregnant women and women with dependent children; people who inject drugs).

## Not done here
* Images, and the `author_id` link to an author profile.
* Known issue (pre-existing): an unknown `/resources/{slug}` answers 200 with the generic app shell, a soft 404, for crawlers and visitors alike.
  * Returning 404 for unknown slugs needs care. A newly published article is not prerendered until the next deploy, so it would answer 404 to crawlers until then.
  * The fix should pair the 404 with a deploy hook on publish.
