import { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import NotFound from "@/pages/NotFound";
import { getStateBySlug } from "@/data/locationSeoData";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { citiesMatch, statesMatch } from "@/lib/location/core.mjs";
import { careByTypeSlug, careNationalUrl, offersCityCare, treatmentCityPath } from "@/lib/seo/treatmentCity.mjs";
import { TREATMENT_CITY_PAGES } from "@/data/treatmentCityPages.mjs";
import { SearchResultCard } from "@/components/cards/SearchResultCard";
import { SearchResultCardSkeleton } from "@/components/skeletons/SearchResultSkeleton";
import { StateResources } from "@/components/seo/StateResources";

const BUILT = new Set(TREATMENT_CITY_PAGES);

/**
 * /treatment-types/{detox-programs|dual-diagnosis-treatment}/{state}/{city}:
 * built only where distinct (src/lib/seo/treatmentCity.mjs); the same
 * content is prerendered by scripts/generate-treatment-city-pages.mjs.
 * Lists the city's programs whose records list the care, with counts, links
 * up to the city hub and the state page, and the state's agency.
 */
export default function TreatmentCityPage() {
  const { pathname } = useLocation();
  const { stateSlug = "", citySlug = "" } = useParams<{ stateSlug: string; citySlug: string }>();
  const typeSlug = pathname.split("/")[2] ?? "";
  const care = careByTypeSlug(typeSlug);
  const stateData = getStateBySlug(stateSlug);
  const city = stateData?.cities.find((c) => c.slug === citySlug);
  const { data: facilities = [], isLoading } = useStaticFacilities();

  const { matching, total } = useMemo(() => {
    if (!care || !stateData || !city) return { matching: [], total: 0 };
    const inCity = facilities.filter((f) => statesMatch(f.state, stateData.name) && citiesMatch(f.city, city.name));
    return { matching: inCity.filter((f) => offersCityCare(care, f.treatmentTypes, f.facilityType)), total: inCity.length };
  }, [facilities, care, stateData, city]);

  if (!care || !stateData || !city || !BUILT.has(treatmentCityPath(care.typeSlug, stateData.slug, city.slug))) {
    return <NotFound />;
  }

  const place = `${city.name}, ${stateData.abbreviation}`;
  const title = `${care.title} in ${place}`;
  const canonical = `https://rehablookup.com${treatmentCityPath(care.typeSlug, stateData.slug, city.slug)}`;
  const description = `${matching.length || "Several"} of the treatment programs listed in ${city.name}, ${stateData.name} list ${care.careLabel} in their records. Compare them and contact each program directly.`;

  return (
    <Layout>
      <SEO
        title={`${title} — RehabLookup`}
        description={description}
        canonical={canonical}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: care.title, url: careNationalUrl(care) },
          { name: stateData.name, url: `/treatment-types/${care.typeSlug}/${stateData.slug}` },
          { name: city.name, url: canonical },
        ]}
      />
      <section className="border-b bg-secondary/40 py-10">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link to={`/treatment-types/${care.typeSlug}/${stateData.slug}`} className="hover:underline">
              {care.title} in {stateData.name}
            </Link>{" "}
            › {city.name}
          </nav>
          <h1 className="mt-2 font-display text-3xl font-bold text-foreground md:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-muted-foreground">
            {isLoading
              ? "Loading listings…"
              : `${matching.length} of the ${total} treatment programs listed in ${city.name}, ${stateData.name} list ${care.careLabel} in their records. Confirm availability, admission criteria and payment with each program before you go.`}
          </p>
        </div>
      </section>

      <section className="py-10">
        <div className="container flex max-w-5xl flex-col gap-4">
          {isLoading
            ? [1, 2, 3].map((i) => <SearchResultCardSkeleton key={i} />)
            : matching.map((f) => <SearchResultCard key={f.id} center={f} featured={f.featured} />)}
          <p className="mt-4 text-sm text-muted-foreground">
            <Link to={`/rehab-centers/${stateData.slug}/${city.slug}`} className="text-primary hover:underline">
              All {total || ""} programs listed in {city.name}
            </Link>{" "}
            ·{" "}
            <Link to={`/treatment-types/${care.typeSlug}/${stateData.slug}`} className="text-primary hover:underline">
              {care.title} across {stateData.name}
            </Link>
          </p>
        </div>
      </section>

      <StateResources stateName={stateData.name} place={city.name} />
    </Layout>
  );
}
