/** True for a path in a deleted family (answers 410 Gone, never in a sitemap, no HTML file). */
export function createRetiredMatcher(opts?: {
  comboCities?: ReadonlyMap<string, { stateSlug: string }>;
}): (path: string) => boolean;
/** The 50 state slugs. */
export const STATES: ReadonlySet<string>;
