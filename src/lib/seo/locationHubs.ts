import { statesData } from "@/data/locationSeoData";
import { createLocationHubResolver } from "@/lib/seo/cityHubs.mjs";

/** Shared resolver: links only to location hubs that exist. */
export const locationHubs = createLocationHubResolver(statesData);

/**
 * "Explore nearby cities" links to the city hubs of the given cities, in order,
 * skipping cities that have no hub. Treatment × city combo pages were
 * consolidated into the city hubs (301, 2026-11-28), so link the hub directly.
 */
export function cityHubLinks(
  cities: ReadonlyArray<{ city: string; stateSlug: string; stateAbbr: string }>,
  limit: number,
): { title: string; href: string }[] {
  const links: { title: string; href: string }[] = [];
  for (const c of cities) {
    if (links.length >= limit) break;
    const href = locationHubs.cityPath(c.stateSlug, c.city);
    if (href && !links.some((l) => l.href === href)) {
      links.push({ title: `Rehab centers in ${c.city}, ${c.stateAbbr}`, href });
    }
  }
  return links;
}
