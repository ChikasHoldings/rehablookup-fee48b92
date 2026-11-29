// Provider resource guides (/providers/resources/{slug}) that are published.
//
// Owner decision 2026-11-29: rebuild the 23 guides; the rewrites are in
// docs/seo-recovery/provider-guide-drafts/ and ship only after owner approval.
// Until then the old versions are unpublished (owner decision 2026-11-29, "go
// ahead with the fixes"): the 2026-11-29 production audit found crawlers got
// the empty app shell for them (homepage title, no canonical) and their text
// carried unsourced figures. An unpublished guide answers 404 (crawlers:
// middleware.ts via spa-routes.ts; visitors: ProviderResourceArticle), and the
// hub shows it as an unlinked card. Add a slug here when its approved rewrite
// ships; see SEO_IMPLEMENTATION_LOG.md.
export const PUBLISHED_PROVIDER_RESOURCES = [];
