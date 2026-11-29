// Where each commercial insurer sells plans, by plan line (2026-11-29).
//
// Decides which /insurance/{insurer}/{state} pages exist (owner decision
// 2026-11-29 "Delete where not offered"): a page for a state outside the
// insurer's footprint answers 410 Gone (src/lib/seo/retired.mjs), leaves the
// sitemap and is linked from nowhere. Kept pages show "How {insurer} works in
// {state}" from the same record (src/lib/seo/insurerInState.ts).
//
// Insurers without a record (Medicare, Medicaid, TRICARE: public programs in
// every state) keep every state. Records are added with their sources; see
// SEO_IMPLEMENTATION_LOG.md.

/** @type {Record<string, import("./insurerFootprints.d.mts").InsurerFootprint>} */
export const INSURER_FOOTPRINTS = {};

export function insurerLinesIn(insurerSlug, stateSlug) {
  const fp = INSURER_FOOTPRINTS[insurerSlug];
  if (!fp) return [];
  return Object.entries(fp.lines)
    .filter(([, states]) => states.includes(stateSlug))
    .map(([line]) => line);
}

export function insurerSoldIn(insurerSlug, stateSlug) {
  return !INSURER_FOOTPRINTS[insurerSlug] || insurerLinesIn(insurerSlug, stateSlug).length > 0;
}
