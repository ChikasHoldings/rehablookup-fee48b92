# Provider guide drafts for owner review

2026-11-29. Owner decision: **rebuild** the 23 provider guides at `/providers/resources/{slug}` as full original guides, with drafts reviewed before publishing.

These drafts are **not live**. The pages on the site still show the old short versions. Until these drafts are approved and shipped, the old pages have no prerender and no sitemap entry.

## Why they needed rebuilding
* The old versions are short (130 to 450 words).
* Several promise numbers that no source backs, for example "Reduce AMA Discharge Rates by 50%" and "The Data You Need to See".
* Almost every topic already has one or more `/provider-guides/` pages, for example `rehab-email-marketing`, `rehab-center-seo` and `addiction-treatment-industry-trends-2026`. Rebuilt on the same angle, they would compete with those pages.

## The angle that makes them distinct
`/provider-guides/` pages are marketing pages: why and what to buy.

These guides are **operator handbooks**: how to run the process day to day. Each one includes:
* step-by-step procedures, scripts, checklists and worked examples a team can use on Monday;
* the compliance guardrails for that activity, from primary sources:
  * HIPAA;
  * 42 CFR Part 2;
  * EKRA (18 U.S.C. § 220) and state patient-brokering laws;
  * the federal Anti-Kickback Statute;
  * the FTC Endorsement Guides and the 2024 rule on consumer reviews;
  * CAN-SPAM and the TCPA;
  * Google's healthcare ad policy and LegitScript certification;
* no statistic without a named source. Every specific number, date or legal claim is marked **[Reviewer: …]** with the source to check.

## Each draft file contains
* the slug, a proposed title (old titles with unsupported promises are replaced) and a meta description;
* the overlapping `/provider-guides/` pages, and what this guide does differently;
* the body: sections with headings, prose and lists, 1,200 to 2,000 words;
* key takeaways;
* sources: the primary sources cited;
* review notes: every claim that needs checking, collected in one list.

## How to review and publish
1. Read each draft. Edit, or delete any claim marked [Reviewer: …] that cannot be confirmed.
2. Remove the [Reviewer: …] markers.
3. Approve it. I then:
   * convert it into `src/data/providerResourceArticles.ts`;
   * update the title and description in `providerResourcesData.ts` and set `publishedDate`;
   * prerender `/providers/resources/{slug}` for crawlers and add it to the sitemap;
   * link it from the matching `/provider-guides/` pages.
