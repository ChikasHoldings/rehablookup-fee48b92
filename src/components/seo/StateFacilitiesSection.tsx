import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Building2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { treatmentCenters } from "@/data/treatmentCenters";
// Use the same SearchResultCard as /search-results so the listing
// design on the state/city SEO pages matches the canonical card
// design seekers see everywhere else. Previously this section used
// `TreatmentCenterCard variant="compact"` in a 3-column grid — a
// different visual treatment that broke cross-page consistency.
import { SearchResultCard } from "@/components/cards/SearchResultCard";
import { SearchResultCardSkeleton } from "@/components/skeletons/SearchResultSkeleton";
import { cityBreakdown, neighbourStatesWithCare, stateListings } from "@/lib/seo/stateTreatmentListings";
import { getNearbyStates } from "@/data/locationSeoData";
import { locationHubs } from "@/lib/seo/locationHubs";
import { StateResources } from "@/components/seo/StateResources";
import { TREATMENT_CITY_PAGES } from "@/data/treatmentCityPages.mjs";

const BUILT_TREATMENT_CITY = new Set(TREATMENT_CITY_PAGES);

interface StateFacilitiesSectionProps {
  stateName: string;
  stateSlug: string;
  abbreviation: string;
  /**
   * Canonical treatment filter (src/lib/searchFilters.ts TREATMENT_FILTERS:
   * "detox", "inpatient", "outpatient", "dual-diagnosis"). Omit to list every
   * program in the state.
   */
  careFilter?: string;
  /** The care in words, for the empty state ("medical detox"). */
  careLabel: string;
  /** /treatment-types/{typeSlug}/{state}: links to neighbouring states. */
  typeSlug: string;
  /** Section heading override */
  heading?: string;
  /** Subheading override */
  subheading?: string;
}

/**
 * Programs on a state treatment page (src/lib/seo/stateTreatmentListings.ts):
 * only programs whose records list the care, the real count, where they are,
 * and, when there are none yet, the neighbouring states that have them. All
 * live data, so the page fills in as facilities join.
 */
export function StateFacilitiesSection({
  stateName,
  stateSlug,
  abbreviation,
  careFilter,
  careLabel,
  typeSlug,
  heading,
  subheading,
}: StateFacilitiesSectionProps) {
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const { listings, cities, neighbours, stateTotal } = useMemo(() => {
    const all = [...treatmentCenters, ...approvedFacilities];
    const matched = stateListings(all, stateName, careFilter, abbreviation).sort((a, b) =>
      a.featured === b.featured ? 0 : a.featured ? -1 : 1,
    );
    return {
      listings: matched,
      cities: cityBreakdown(matched),
      neighbours: matched.length === 0 ? neighbourStatesWithCare(all, getNearbyStates(stateSlug, 6), careFilter) : [],
      stateTotal: matched.length === 0 ? stateListings(all, stateName, undefined, abbreviation).length : 0,
    };
  }, [approvedFacilities, stateName, stateSlug, abbreviation, careFilter]);
  const facilities = listings.slice(0, 8);
  const total = listings.length;

  return (
    <section className="py-12 bg-muted/30">
      <div className="container">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 mb-3">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">
              {isLoading ? "Loading..." : `${total} listed ${total === 1 ? "program" : "programs"}`}
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            {heading || `Treatment Centers in ${stateName}`}
          </h2>
          <p className="mt-2 text-muted-foreground max-w-2xl mx-auto">
            {subheading ||
              `Browse the rehab facilities listed in ${stateName}. Confirm licensing, accreditation and programs directly with each facility.`}
          </p>
        </div>

        {isLoading ? (
          // Vertical list of full-width SearchResultCard skeletons
          // matches the live list below, no layout shift on hydration.
          <div className="flex flex-col gap-4 max-w-5xl mx-auto">
            {[1, 2, 3].map((i) => <SearchResultCardSkeleton key={i} />)}
          </div>
        ) : facilities.length > 0 ? (
          // Vertical list layout (matches /search-results) — each
          // SearchResultCard is horizontal on desktop (image left,
          // content right) and stacks vertically internally on mobile.
          // max-w-5xl gives the cards room to breathe without going
          // edge-to-edge on large displays.
          <div className="flex flex-col gap-4 max-w-5xl mx-auto">
            {facilities.map((facility) => (
              <SearchResultCard
                key={facility.id}
                center={facility}
                featured={facility.featured}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border bg-card max-w-3xl mx-auto p-6 md:p-8">
            <h3 className="text-lg font-semibold text-foreground">
              No program in {stateName} lists {careLabel} in our directory yet
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This page fills in on its own as {stateName} programs that offer {careLabel} join the directory.
              {stateTotal > 0 ? ` ${stateTotal} other ${stateTotal === 1 ? "program is" : "programs are"} listed in ${stateName}; they may be able to refer you.` : ""}
            </p>
            {neighbours.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-foreground">Listed in neighboring states</p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {neighbours.map((n) => (
                    <li key={n.slug}>
                      <Link to={`/treatment-types/${typeSlug}/${n.slug}`} className="text-sm text-primary hover:underline">
                        {n.name}: {n.count} {n.count === 1 ? "program" : "programs"}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 mt-6">
              {stateTotal > 0 && (
                <Button asChild variant="default">
                  <Link to={`/rehab-centers/${stateSlug}`}>All {stateName} programs</Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link to="/search-results">Search nationwide</Link>
              </Button>
            </div>
          </div>
        )}

        {cities.length > 1 && (
          <div className="max-w-5xl mx-auto mt-8 rounded-2xl border bg-card p-6">
            <h3 className="text-base font-semibold text-foreground">
              Where the {total} {total === 1 ? "program is" : "programs are"}
            </h3>
            <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 md:grid-cols-3">
              {cities.slice(0, 18).map((c) => {
                // The city's own treatment page where one is built, else the city hub.
                const hub = locationHubs.cityPath(stateSlug, c.city);
                const careCity = hub ? `/treatment-types/${typeSlug}/${hub.split("/").slice(2).join("/")}` : null;
                const href = careCity && BUILT_TREATMENT_CITY.has(careCity) ? careCity : hub;
                const label = `${c.city}: ${c.count}`;
                return (
                  <li key={c.city} className="text-muted-foreground">
                    {href ? <Link to={href} className="text-primary hover:underline">{label}</Link> : label}
                  </li>
                );
              })}
            </ul>
            {cities.length > 18 && (
              <p className="mt-2 text-xs text-muted-foreground">and {cities.length - 18} more {cities.length - 18 === 1 ? "city" : "cities"}</p>
            )}
          </div>
        )}

        {facilities.length > 0 && (
          <div className="text-center mt-8">
            <Button asChild variant="outline" size="lg">
              <Link to={`/rehab-centers/${stateSlug}`}>
                View All {stateName} Centers
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>
        )}
      </div>
      <StateResources stateName={stateName} />
    </section>
  );
}
