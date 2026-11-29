import { Link } from "react-router-dom";
import { isRetiredPath } from "@/lib/seo/retiredPaths";
import { statesData } from "@/data/locationSeoData";
import { ArrowRight } from "lucide-react";
import { treatmentStateHref } from "@/lib/seo/consolidatedTreatments";

interface CityLinkGridProps {
  stateSlug: string;
  treatmentType?: "detox" | "inpatient" | "outpatient" | "dual-diagnosis" | "general";
  title?: string;
  className?: string;
}

export function CityLinkGrid({
  stateSlug,
  treatmentType = "general",
  title,
  className = "",
}: CityLinkGridProps) {
  const state = statesData.find((s) => s.slug === stateSlug);
  
  const hubCities = state ? state.cities.filter((c) => !isRetiredPath(`/rehab-centers/${stateSlug}/${c.slug}`)) : [];
  if (!state || !hubCities.length) return null;

  // Treatment × city pages were consolidated into the city hubs (2026-11-28),
  // so every variant links the hub; treatmentType only changes the labels.
  const getHref = (citySlug: string) => `/rehab-centers/${stateSlug}/${citySlug}`;

  const getTreatmentLabel = () => {
    switch (treatmentType) {
      case "detox":
        return "Detox Centers";
      case "inpatient":
        return "Inpatient Rehab";
      case "outpatient":
        return "Outpatient Programs";
      case "dual-diagnosis":
        return "Dual Diagnosis Treatment";
      default:
        return "Rehab Centers";
    }
  };

  return (
    <section className={`py-8 ${className}`}>
      <h3 className="text-xl font-semibold text-foreground mb-6">
        {title || `${getTreatmentLabel()} in ${state.name} Cities`}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {hubCities.map((city) => (
          <Link
            key={city.slug}
            to={getHref(city.slug)}
            className="group flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <span>{city.name}</span>
            <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        ))}
      </div>
    </section>
  );
}

// Cross-linking component for other states
interface NearbyStatesProps {
  currentStateSlug: string;
  treatmentType?: string;
  className?: string;
}

export function NearbyStatesLinks({
  currentStateSlug,
  treatmentType,
  className = "",
}: NearbyStatesProps) {
  // Map of neighboring states
  const neighboringStates: Record<string, string[]> = {
    california: ["arizona", "nevada", "oregon"],
    texas: ["louisiana", "new-mexico", "oklahoma", "arkansas"],
    florida: ["georgia", "alabama"],
    "new-york": ["new-jersey", "connecticut", "pennsylvania", "massachusetts"],
    arizona: ["california", "nevada", "new-mexico", "colorado"],
    colorado: ["arizona", "new-mexico", "utah", "wyoming", "kansas", "nebraska"],
    illinois: ["indiana", "wisconsin", "iowa", "missouri"],
    pennsylvania: ["new-york", "new-jersey", "ohio", "maryland"],
    ohio: ["pennsylvania", "michigan", "indiana", "kentucky"],
    georgia: ["florida", "alabama", "tennessee", "south-carolina"],
    "new-jersey": ["new-york", "pennsylvania", "delaware"],
    massachusetts: ["new-york", "connecticut", "rhode-island", "new-hampshire"],
    washington: ["oregon", "idaho"],
    michigan: ["ohio", "indiana", "wisconsin"],
    virginia: ["maryland", "north-carolina", "west-virginia", "kentucky"],
  };

  const neighbors = neighboringStates[currentStateSlug] || [];
  const nearbyStates = statesData.filter((s) => neighbors.includes(s.slug)).slice(0, 5);

  if (nearbyStates.length === 0) return null;

  const getHref = (stateSlug: string) => {
    if (treatmentType) {
      return treatmentStateHref(treatmentType, stateSlug);
    }
    return `/rehab-centers/${stateSlug}`;
  };

  return (
    <div className={`${className}`}>
      <h4 className="text-sm font-semibold text-foreground mb-3">
        Treatment in Nearby States
      </h4>
      <ul className="space-y-2">
        {nearbyStates.map((state) => (
          <li key={state.slug}>
            <Link
              to={getHref(state.slug)}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {state.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
