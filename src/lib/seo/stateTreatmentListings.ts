/**
 * Listings for a state treatment page (/treatment-types/{type}/{state}).
 *
 * Owner decision 2026-11-28: these pages stay, list only programs that offer
 * the care, and fill in on their own as facilities join. So:
 *   - no fallback: a filter that matches nothing yields nothing (the page says
 *     so) instead of listing unrelated facilities;
 *   - the count is the real number of matching programs, not the cards shown;
 *   - a city breakdown and, when the state has none, the neighbouring states
 *     that do, all computed from live listings.
 * Matching uses the canonical search filters (recorded services and facility
 * type), the same rules as /search-results.
 */
import { matchesTreatmentFilter, type SearchableFacility } from "@/lib/searchFilters";

type Facility = SearchableFacility & { id: string; city: string; state: string };

export interface CityCount {
  city: string;
  count: number;
}

function inState(f: { state: string }, stateName: string, abbreviation?: string): boolean {
  const s = f.state.trim().toLowerCase();
  return s === stateName.toLowerCase() || (!!abbreviation && s === abbreviation.toLowerCase());
}

/** Does the facility offer the care? No filter = every listed program. */
export function offersCare(f: Facility, filter: string | undefined): boolean {
  if (!filter) return true;
  return matchesTreatmentFilter(f, filter);
}

/** All matching programs in the state (deduplicated by id). */
export function stateListings<T extends Facility>(all: readonly T[], stateName: string, filter?: string, abbreviation?: string): T[] {
  const seen = new Set<string>();
  return all.filter((f) => {
    if (seen.has(f.id) || !inState(f, stateName, abbreviation) || !offersCare(f, filter)) return false;
    seen.add(f.id);
    return true;
  });
}

/** Matching programs per city, most first (ties by name). */
export function cityBreakdown(listings: readonly { city: string }[]): CityCount[] {
  const byCity = new Map<string, CityCount>();
  for (const l of listings) {
    const name = l.city.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const row = byCity.get(key) ?? { city: name, count: 0 };
    row.count++;
    byCity.set(key, row);
  }
  return [...byCity.values()].sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

/** Neighbouring states with at least one matching program, most first. */
export function neighbourStatesWithCare<T extends Facility>(
  all: readonly T[],
  neighbours: readonly { name: string; slug: string; abbreviation: string }[],
  filter?: string,
): { name: string; slug: string; count: number }[] {
  return neighbours
    .map((n) => ({ name: n.name, slug: n.slug, count: stateListings(all, n.name, filter, n.abbreviation).length }))
    .filter((n) => n.count > 0)
    .sort((a, b) => b.count - a.count);
}
