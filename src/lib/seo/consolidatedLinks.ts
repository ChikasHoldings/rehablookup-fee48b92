import { createConsolidator } from "@/lib/seo/consolidation.mjs";

/**
 * SPA view of the 301 consolidation (src/lib/seo/consolidation.mjs).
 *
 * The SPA has no prerendered-page list, so targets are the consolidator's
 * first choice; the middleware remains the authority for the redirect itself.
 * City combos (/{treatment}-in-{city}) are not covered here: matching them
 * needs the combo city list, which lives in a lazy chunk.
 */
const consolidator = createConsolidator();

/** Where an internal link should point: the consolidation target, or the path itself. */
export function consolidatedHref(path: string): string {
  return consolidator.target(path) ?? path;
}

/** True when a path belongs to a consolidated family (excluding city combos). */
export function isConsolidatedPath(path: string): boolean {
  return consolidator.matches(path);
}
