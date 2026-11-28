export interface Consolidator {
  /** The 301 destination for a path in a consolidated family, or null. */
  target(path: string): string | null;
  /** True when the path belongs to a consolidated family. */
  matches(path: string): boolean;
  /** For a /rehab-centers/{state}/{city|county/c} path with no page: the hub to 301 to, else null. */
  nearestHub(path: string): string | null;
}
export function createConsolidator(opts?: {
  exists?: (path: string) => boolean;
  comboCities?: ReadonlyMap<string, { stateSlug: string }>;
  cityHubFor?: (citySlug: string) => string | null;
  alias?: (path: string) => string;
}): Consolidator;
/** City slug → its city hub from a list of page paths; null when missing or ambiguous. */
export function createCityHubIndex(paths: Iterable<string>): (citySlug: string) => string | null;
