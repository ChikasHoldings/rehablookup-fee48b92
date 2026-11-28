import { createConsolidator } from "@/lib/seo/consolidation.mjs";

/**
 * Link destinations for deleted page families (src/lib/seo/consolidation.mjs):
 * the page that covers the same topic (e.g. /detox-near-me/texas →
 * /treatment-types/detox-programs/texas). Kept pages link there directly;
 * the deleted URLs themselves answer 410 Gone.
 */
const consolidator = createConsolidator();

/** Where an internal link should point: the consolidation target, or the path itself. */
export function consolidatedHref(path: string): string {
  return consolidator.target(path) ?? path;
}
