/**
 * Deleted pages (owner decision 2026-11-28: "no redirect, no noindex - it's
 * either we build them correctly or delete them").
 *
 * Every path here answers 410 Gone for everyone (middleware.ts), is never in
 * a sitemap, has no HTML file in the build (scripts/remove-retired-pages.mjs)
 * and is linked from nowhere. Redirects remain only where the same content
 * moved to a new address (vercel.json).
 *
 * Families:
 *   - the thin template families of src/lib/seo/consolidation.mjs
 *     (near-me state/county/city, insurance x county/city, county x service,
 *     specialty x state/city, provider-marketing pages, provider landings,
 *     treatment x city combos);
 *   - treatment x city (except the distinct ones that are built again, see
 *     src/data/treatmentCityPages.mjs) and specialty x location under
 *     /treatment-types/ and their legacy aliases (/detox/{state}/{city}, /treatment/iop/{state}, ...);
 *   - resource URLs with no article of their own (doorway stubs, and old
 *     slugs that pointed at a different article);
 *   - provider guides deleted as weak or duplicate (src/data/deletedProviderGuides.mjs);
 *   - city and county hubs with no listing (src/data/deletedLocationHubs.mjs);
 *   - insurer x state pages for states where the insurer sells no plan
 *     (src/data/insurerFootprints.mjs);
 *   - single retired pages.
 * A page is built again by removing its family here and generating it with
 * original content (see SEO_IMPLEMENTATION_LOG.md).
 *
 * @param {{ comboCities?: ReadonlyMap<string, { stateSlug: string }> }} [opts]
 * @returns {(path: string) => boolean}
 */
import { createConsolidator } from "./consolidation.mjs";
import { TREATMENT_CITY_PAGES } from "../../data/treatmentCityPages.mjs";
import { DELETED_PROVIDER_GUIDES } from "../../data/deletedProviderGuides.mjs";
import { insurerSoldIn } from "../../data/insurerFootprints.mjs";
import { DELETED_LOCATION_HUBS } from "../../data/deletedLocationHubs.mjs";

/** Treatment x city pages built because they are distinct (src/lib/seo/treatmentCity.mjs). */
const BUILT_TREATMENT_CITY = new Set(TREATMENT_CITY_PAGES);
/** Provider guides deleted as weak or duplicate (src/data/deletedProviderGuides.mjs). */
const DELETED_GUIDES = new Set(DELETED_PROVIDER_GUIDES);
/** City and county hubs with no listing, deleted as thin (src/data/deletedLocationHubs.mjs). */
const DELETED_HUBS = new Set(DELETED_LOCATION_HUBS);

export function createRetiredMatcher(opts = {}) {
  const consolidator = createConsolidator({ comboCities: opts.comboCities });
  return (rawPath) => {
    const p = String(rawPath || "").toLowerCase().replace(/\/+$/, "") || "/";
    // True moves answered by vercel.json, not deletions: /detox-centers/{state}
    // is the state's detox page under an older address.
    if (/^\/detox-centers\/[a-z-]+$/.test(p)) return false;
    // Treatment x city pages rebuilt with original content where distinct.
    if (BUILT_TREATMENT_CITY.has(p)) return false;
    if (consolidator.matches(p)) return true;
    if (RETIRED_LITERALS.has(p)) return true;
    if (p.startsWith("/rehab-centers/") && DELETED_HUBS.has(p)) return true;
    if (p.startsWith("/provider-guides/") && DELETED_GUIDES.has(p.slice(17))) return true;
    if (p.startsWith("/resources/") && RETIRED_RESOURCES.has(p.slice(11))) return true;
    let m;
    // /treatment-types/{type}/{state}/{city}: treatment x city, specialty x city
    if ((m = /^\/treatment-types\/[a-z0-9-]+\/([a-z-]+)\/[a-z0-9.-]+$/.exec(p)) && isState(m[1])) return true;
    // /treatment-types/{specialty}/{state}
    if ((m = /^\/treatment-types\/([a-z0-9-]+)\/([a-z-]+)$/.exec(p)) && SPECIALTY.has(m[1]) && isState(m[2])) return true;
    // Legacy aliases of the above: /{alias}/{state}/{city}, /{specialty-alias}/{state}
    if ((m = /^\/([a-z0-9-]+)\/([a-z-]+)\/[a-z0-9.-]+$/.exec(p)) && CITY_ALIASES.has(m[1]) && isState(m[2])) return true;
    if ((m = /^\/([a-z0-9-]+)\/([a-z-]+)$/.exec(p)) && STATE_ALIASES.has(m[1]) && isState(m[2])) return true;
    if ((m = /^\/treatment\/([a-z0-9-]+)\/([a-z-]+)\/[a-z0-9.-]+$/.exec(p)) && TREATMENT_CITY.has(m[1]) && isState(m[2])) return true;
    if ((m = /^\/treatment\/([a-z0-9-]+)\/([a-z-]+)$/.exec(p)) && TREATMENT_STATE.has(m[1]) && isState(m[2])) return true;
    // Dotted variants of retired families (/alcohol-rehab-in-st.-louis, /insurance/x/missouri/st.-louis)
    if (/^\/[a-z0-9-]+-in-st\.-[a-z0-9-]+$/.test(p)) return true;
    if ((m = /^\/insurance\/[a-z0-9-]+\/([a-z-]+)\/st\.-[a-z0-9-]+$/.exec(p)) && isState(m[1])) return true;
    // /insurance/{insurer}/{state} where the insurer sells no plan (src/data/insurerFootprints.mjs)
    if ((m = /^\/insurance\/([a-z0-9-]+)\/([a-z-]+)$/.exec(p)) && isState(m[2]) && !insurerSoldIn(m[1], m[2])) return true;
    return false;
  };
}

export const STATES = new Set([
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware",
  "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky",
  "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota", "mississippi",
  "missouri", "montana", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-mexico",
  "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania",
  "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah", "vermont",
  "virginia", "washington", "west-virginia", "wisconsin", "wyoming",
]);
const isState = (s) => STATES.has(s);

/** Specialty x state under /treatment-types/ (no listing attribute records the specialty). */
const SPECIALTY = new Set([
  "faith-based-rehab", "fentanyl-rehab", "free-rehab", "luxury-rehab", "mens-rehab",
  "sober-living", "veterans-rehab", "womens-rehab", "holistic-therapy", "holistic",
]);

/** Legacy first segments whose /{state}/{city} pages were treatment x city aliases. */
const CITY_ALIASES = new Set([
  "drug-addiction-treatment", "drug-addiction", "drug-rehab", "alcohol-rehabilitation", "alcohol-rehab",
  "dual-diagnosis-treatment", "dual-diagnosis", "residential-inpatient", "inpatient-rehab",
  "outpatient-programs", "outpatient-rehab", "detox-programs", "detox-centers", "detox",
  "holistic-therapy", "luxury-rehab", "free-rehab",
]);

/** Legacy first segments whose /{state} pages were specialty x state aliases. */
const STATE_ALIASES = new Set(["holistic-therapy", "luxury-rehab", "free-rehab"]);

/** /treatment/{x}/{state}/{city} and /treatment/{x}/{state} legacy aliases of deleted pages. */
const TREATMENT_CITY = new Set(["outpatient", "inpatient", "detox", "affordable-rehab"]);
const TREATMENT_STATE = new Set(["affordable-rehab", "iop", "php", "holistic-rehab", "christian-rehab"]);

/** Single retired pages. */
const RETIRED_LITERALS = new Set(["/rehab-score"]);

/** /resources/{slug} with no article of its own (no published blog_articles row). */
const RETIRED_RESOURCES = new Set([
  "addiction-and-chronic-pain-treatment", "addiction-recovery-success-stories", "aftercare-planning",
  "alcohol-detox-timeline-what-to-expect", "arizona-drug-rehab-guide", "art-music-therapy-addiction",
  "atlanta-drug-rehab-guide", "best-rehab-aetna-2026", "best-rehab-unitedhealthcare-2026", "best-states-for-rehab",
  "best-therapy-for-addiction", "california-drug-rehab-guide", "california-drug-rehab-resources-guide",
  "can-you-force-someone-into-rehab", "can-you-use-your-phone-in-rehab", "celebrities-who-went-to-rehab",
  "chicago-drug-rehab-guide", "cocaine-meth-stimulant-addiction", "day-1-in-rehab", "denver-drug-rehab-guide",
  "does-cigna-cover-rehab-2026", "does-insurance-cover-detox", "does-insurance-cover-rehab", "does-rehab-actually-work",
  "first-week-treatment", "free-low-cost-rehab-options", "free-low-cost-rehab-texas-2026", "georgia-drug-rehab-guide",
  "georgia-drug-rehab-resources-guide", "heroin-opioid-addiction", "holistic-recovery-approaches",
  "how-long-does-alcohol-detox-take", "how-much-does-rehab-cost-complete-guide", "how-to-find-free-rehab-near-me",
  "how-to-get-fmla-for-rehab", "how-to-get-someone-into-rehab", "illinois-drug-rehab-guide", "inpatient-vs-outpatient-rehab",
  "insurance-coverage-guide", "involuntary-rehab-guide", "is-loved-one-alcoholic", "leaving-rehab-early-ama",
  "lgbtq-friendly-rehab-centers", "los-angeles-drug-rehab", "los-angeles-drug-rehab-guide", "luxury-rehab-usa-international",
  "luxury-vs-standard-rehab", "marijuana-addiction-is-it-real", "marijuana-addiction-treatment", "medical-visa-addiction-usa",
  "men-addiction-treatment", "michigan-drug-rehab-resources-guide", "mindfulness-meditation-recovery",
  "new-york-drug-rehab-guide", "new-york-state-drug-rehab-resources-guide", "non-12-step-alternatives",
  "ohio-drug-rehab-guide", "online-vs-inperson-addiction-treatment", "pay-for-rehab-without-insurance",
  "paying-for-rehab", "phoenix-drug-rehab-guide", "questions-to-ask-before-choosing-rehab", "recovery-support-groups",
  "rehab-compliance-regulations", "rehab-cost-usa-vs-europe", "rehab-for-anxiety-and-addiction", "rehab-for-couples-addiction-treatment",
  "rehab-for-functioning-alcoholics", "rehab-for-nurses-and-doctors", "rehab-for-spanish-speakers",
  "rehab-program-length-30-60-90-days", "rehab-success-rates", "rehab-success-rates-by-program-type",
  "relapse-prevention-plan-template", "san-diego-drug-rehab-guide", "san-jose-drug-rehab-guide", "seattle-drug-rehab-guide",
  "signs-of-addiction", "signs-of-drug-addiction-in-a-loved-one", "signs-you-need-rehab", "sober-living-vs-halfway-house",
  "teen-adolescent-drug-rehab", "texas-drug-rehab-resources-guide", "types-of-addiction-treatment",
  "understanding-levels-of-care", "us-treatment-guide-non-citizens", "what-happens-after-rehab", "what-is-a-sober-living-house",
  "what-to-expect-in-rehab", "what-to-pack-for-rehab", "wilderness-adventure-therapy", "women-addiction-treatment",
]);
