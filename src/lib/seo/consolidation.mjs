/**
 * Consolidation of thin template families (owner-approved 2026-11-28:
 * "301-consolidate all").
 *
 * Every URL in these families is answered with a 301 to the best page that
 * actually exists (checked against the build's prerendered page list), and is
 * never advertised in a sitemap. No 404/410: link value carries over, and the
 * change is reverted by reverting the PR.
 *
 * Families (SEO_REMOVAL_PLAN.md / SEO_PAGE_DECISIONS.csv, 16-month GSC):
 *   /rehab-marketing/**                               provider-marketing pages (~6,650 + state/topic)
 *   /for-providers-in-{state}                         provider state landings (200)
 *   /{topic}-near-me/{state}[/county/{c} | /{city}]   near-me state/county/city (~10,000)
 *   /insurance/{carrier}/{state}/county/{c}           insurance × county (~6,700)
 *   /insurance/{carrier}/{state}/{city}               insurance × city (27)
 *   /rehab-centers/{state}/county/{c}/{service}       county × service (~2,500)
 *   /{specialty}/{state}[/{city}]                     specialty × state/city (~2,200)
 *   /{treatment}-in-{city}                            city combos (only for known combo cities)
 *   /{for-providers|list-your-facility|get-more-*-patients}-in-{place}   provider landings (206)
 *
 * Shared by middleware.ts (the redirect), scripts/generate-sitemaps.mjs
 * (exclusion) and the SPA (in-app navigation falls through to the server).
 * Pure: callers inject the data, so no caller pulls a large dataset it
 * does not need.
 *
 * @param {{
 *   exists?: (path: string) => boolean,
 *   comboCities?: ReadonlyMap<string, { stateSlug: string }>,
 *   cityHubFor?: (citySlug: string) => string | null,
 *   alias?: (path: string) => string,
 * }} [opts]
 *   exists       true when a path is a real page (middleware: the prerender list).
 *   comboCities  the cities city combos were generated for (seoPageConfig topCities).
 *                A combo is consolidated for these cities, so content pages
 *                such as /affordable-rehab-in-usa are never caught.
 *   cityHubFor   optional: the one city hub for a city slug outside comboCities
 *                (old static pages linked combos for those cities too), or null.
 *   alias        optional: where a candidate path itself redirects (a literal
 *                vercel.json rule), so a target is always the final page.
 */
export function createConsolidator(opts = {}) {
  const exists = opts.exists ?? (() => true);
  const comboCities = opts.comboCities ?? new Map();
  const cityHubFor = opts.cityHubFor ?? (() => null);
  const alias = opts.alias ?? ((p) => p);

  const firstExisting = (...paths) => paths.map((p) => p && alias(p)).find((p) => p && exists(p)) ?? null;
  const stateHub = (s) => firstExisting(`/rehab-centers/${s}`) ?? "/locations";
  const cityHub = (s, c) =>
    firstExisting(`/rehab-centers/${s}/${c}`, `/rehab-centers/${s}/${c}-${STATE_ABBR[s]}`) ?? stateHub(s);
  const countyHub = (s, c) => firstExisting(`/rehab-centers/${s}/county/${c}`) ?? stateHub(s);
  // The topic's state page, else its national page, else the state hub.
  const topicState = (kind, s) => {
    const base = TOPIC_BASE[kind];
    if (!base) return stateHub(s);
    return firstExisting(base.replace("{s}", s), base.replace("/{s}", "")) ?? stateHub(s);
  };
  const insuranceState = (carrier, s) =>
    firstExisting(`/insurance/${carrier}/${s}`, `/insurance/${carrier}`) ?? "/insurance";

  /** The consolidation target for a path, or null when the path is not in a consolidated family. */
  function target(rawPath) {
    const p = String(rawPath || "").toLowerCase().replace(/\/+$/, "") || "/";
    let m;

    if (p === "/rehab-marketing" || p.startsWith("/rehab-marketing/")) {
      return firstExisting("/provider-guides/rehab-marketing-strategies") ?? "/for-providers";
    }
    if ((m = /^\/for-providers-in-([a-z-]+)$/.exec(p)) && isState(m[1])) {
      return "/for-providers";
    }
    if ((m = /^\/([a-z0-9-]+-near-me)\/([a-z-]+)(?:\/(county)\/([a-z0-9-]+)|\/([a-z0-9-]+))?$/.exec(p)) && isState(m[2])) {
      const [, topic, s, isCounty, county, city] = m;
      if (isCounty) return countyHub(s, county);
      if (city) return cityHub(s, city);
      return topicState(NEAR_ME_TOPIC[topic], s);
    }
    if ((m = /^\/insurance\/([a-z0-9-]+)\/([a-z-]+)\/(?:county\/[a-z0-9-]+|[a-z0-9-]+)$/.exec(p)) && isState(m[2])) {
      return insuranceState(m[1], m[2]);
    }
    if ((m = /^\/rehab-centers\/([a-z-]+)\/county\/([a-z0-9-]+)\/[a-z0-9-]+$/.exec(p)) && isState(m[1])) {
      return countyHub(m[1], m[2]);
    }
    if ((m = /^\/([a-z0-9-]+)\/([a-z-]+)(?:\/([a-z0-9-]+))?$/.exec(p)) && SPECIALTY_TOPIC[m[1]] !== undefined && isState(m[2])) {
      const [, seg, s, city] = m;
      if (city) return cityHub(s, city);
      return topicState(SPECIALTY_TOPIC[seg], s);
    }
    if (/^\/(?:for-providers|list-your-facility|get-more-patients|get-more-[a-z0-9-]+-patients)-in-[a-z0-9-]+$/.test(p)) {
      return "/for-providers";
    }
    if ((m = /^\/([a-z0-9-]+?)-in-([a-z0-9-]+)$/.exec(p)) && COMBO_TREATMENTS.has(m[1])) {
      const city = comboCities.get(m[2]);
      if (city) return cityHub(city.stateSlug, m[2]);
      const hub = cityHubFor(m[2]);
      if (hub) return hub;
    }
    return null;
  }

  /**
   * The hub to send a request for a location hub that does not exist to, or
   * null. Facility profiles linked /rehab-centers/{state}/{city} for every
   * city until 2026-11-28 (batch 5), but hubs exist only for the cities in
   * locationSeoData, so crawlers keep requesting ~1,550 missing ones.
   * Tries the city's hub under its real slug (`arlington` → `arlington-tx`,
   * `saint-charles` → `st-charles`), else the state hub; a missing county hub
   * goes to the state hub. Only for paths with no page of their own, so it
   * never shadows a real hub, and it is NOT part of target()/matches(): the
   * sitemap and the SPA are unaffected. Needs a real `exists`.
   */
  function nearestHub(rawPath) {
    const p = String(rawPath || "").toLowerCase().replace(/\/+$/, "") || "/";
    const m = /^\/rehab-centers\/([a-z-]+)\/(?:county\/([a-z0-9-]+)|([a-z0-9-]+))$/.exec(p);
    if (!m || !isState(m[1]) || m[3] === "county" || m[3] === "articles" || exists(p)) return null;
    const [, s, county, city] = m;
    const t = county
      ? countyHub(s, county)
      : firstExisting(...spellingVariants(city).flatMap((c) => [`/rehab-centers/${s}/${c}`, `/rehab-centers/${s}/${c}-${STATE_ABBR[s]}`])) ?? stateHub(s);
    return t && t !== p ? t : null;
  }

  return {
    target,
    /** True when the path belongs to a consolidated family (never list it in a sitemap). */
    matches: (path) => target(path) !== null,
    nearestHub,
  };
}

/** A city slug and its common alternate spellings (saint/st, mount/mt, fort/ft). */
function spellingVariants(slug) {
  const out = new Set([slug]);
  for (const [a, b] of [["saint-", "st-"], ["mount-", "mt-"], ["fort-", "ft-"]]) {
    if (slug.startsWith(a)) out.add(b + slug.slice(a.length));
    if (slug.startsWith(b)) out.add(a + slug.slice(b.length));
  }
  return [...out];
}

/**
 * Seeker city-combo treatment prefixes (/{treatment}-in-{city}), as routed by
 * SmartCatchAll's CITY_TREATMENT_PREFIXES. None of them contains "-in-", so the
 * lazy match in target() splits every combo correctly.
 */
const COMBO_TREATMENTS = new Set([
  "alcohol-rehab", "drug-rehab", "detox-centers", "detox", "inpatient-rehab", "outpatient-rehab",
  "dual-diagnosis-treatment", "luxury-rehab", "sober-living", "free-rehab", "faith-based-rehab",
  "fentanyl-rehab", "veterans-rehab", "womens-rehab", "mens-rehab", "holistic-rehab", "mat-clinic",
  "iop", "php", "affordable-rehab", "low-cost-rehab", "teen-rehab", "christian-rehab", "couples-rehab",
  "executive-rehab", "court-ordered-rehab", "lgbtq-rehab", "young-adult-rehab", "seniors-rehab",
  "first-responder-rehab", "opioid-rehab", "heroin-rehab", "cocaine-rehab", "meth-rehab", "benzo-rehab",
  "xanax-rehab", "marijuana-rehab", "medicaid-rehab", "medicare-rehab", "long-term-rehab",
  "short-term-rehab", "30-day-rehab", "60-day-rehab", "90-day-rehab", "emergency-rehab",
  "same-day-rehab", "suboxone-clinic", "methadone-clinic",
]);

/**
 * City slug → its city hub (/rehab-centers/{state}/{city}) from a list of page
 * paths. A slug with a hub in more than one state is ambiguous: null.
 *
 * @param {Iterable<string>} paths
 * @returns {(citySlug: string) => string | null}
 */
export function createCityHubIndex(paths) {
  const hubs = new Map();
  for (const p of paths) {
    const m = /^\/rehab-centers\/([a-z-]+)\/([a-z0-9-]+)$/.exec(p);
    if (!m || !isState(m[1]) || m[2] === "county" || m[2] === "articles") continue;
    hubs.set(m[2], hubs.has(m[2]) ? null : p);
  }
  return (citySlug) => hubs.get(citySlug) ?? null;
}

const STATE_ABBR = {
  alabama: "al", alaska: "ak", arizona: "az", arkansas: "ar", california: "ca", colorado: "co",
  connecticut: "ct", delaware: "de", florida: "fl", georgia: "ga", hawaii: "hi", idaho: "id",
  illinois: "il", indiana: "in", iowa: "ia", kansas: "ks", kentucky: "ky", louisiana: "la",
  maine: "me", maryland: "md", massachusetts: "ma", michigan: "mi", minnesota: "mn",
  mississippi: "ms", missouri: "mo", montana: "mt", nebraska: "ne", nevada: "nv",
  "new-hampshire": "nh", "new-jersey": "nj", "new-mexico": "nm", "new-york": "ny",
  "north-carolina": "nc", "north-dakota": "nd", ohio: "oh", oklahoma: "ok", oregon: "or",
  pennsylvania: "pa", "rhode-island": "ri", "south-carolina": "sc", "south-dakota": "sd",
  tennessee: "tn", texas: "tx", utah: "ut", vermont: "vt", virginia: "va", washington: "wa",
  "west-virginia": "wv", wisconsin: "wi", wyoming: "wy",
};
const isState = (s) => Object.prototype.hasOwnProperty.call(STATE_ABBR, s);

/** State-level destination per topic; anything unmapped goes to the state hub. */
const TOPIC_BASE = {
  detox: "/treatment-types/detox-programs/{s}",
  outpatient: "/treatment-types/outpatient-programs/{s}",
  residential: "/treatment-types/residential-inpatient/{s}",
  alcohol: "/treatment-types/alcohol-rehabilitation/{s}",
  drug: "/treatment-types/drug-addiction/{s}",
  dual: "/treatment-types/dual-diagnosis-treatment/{s}",
  medicaid: "/insurance/medicaid-rehab/{s}",
  medicare: "/insurance/medicare-rehab/{s}",
  tricare: "/insurance/tricare-rehab/{s}",
  aetna: "/insurance/aetna-rehab/{s}",
  bcbs: "/insurance/bcbs-treatment/{s}",
  cigna: "/insurance/cigna-rehab/{s}",
  humana: "/insurance/humana-rehab/{s}",
  uhc: "/insurance/united-healthcare-rehab/{s}",
};

const NEAR_ME_TOPIC = {
  "detox-near-me": "detox", "24-7-detox-near-me": "detox",
  "outpatient-rehab-near-me": "outpatient", "outpatient-near-me": "outpatient", "iop-near-me": "outpatient", "php-near-me": "outpatient",
  "inpatient-rehab-near-me": "residential",
  "alcohol-rehab-near-me": "alcohol",
  "drug-rehab-near-me": "drug", "opioid-rehab-near-me": "drug", "heroin-rehab-near-me": "drug", "meth-rehab-near-me": "drug",
  "cocaine-rehab-near-me": "drug", "fentanyl-rehab-near-me": "drug", "prescription-drug-rehab-near-me": "drug",
  "benzo-rehab-near-me": "drug", "xanax-rehab-near-me": "drug", "marijuana-rehab-near-me": "drug", "kratom-rehab-near-me": "drug",
  "dual-diagnosis-near-me": "dual", "dual-diagnosis-rehab-near-me": "dual",
  "medicaid-rehab-near-me": "medicaid", "medicare-rehab-near-me": "medicare", "tricare-rehab-near-me": "tricare",
  "aetna-rehab-near-me": "aetna", "blue-cross-rehab-near-me": "bcbs", "cigna-rehab-near-me": "cigna",
  "humana-rehab-near-me": "humana", "united-healthcare-rehab-near-me": "uhc",
};

/** Specialty × state first segments (SEO_PAGE_DECISIONS.csv), mapped to a state topic; null = state hub. */
const SPECIALTY_TOPIC = {
  "medicaid-rehab": "medicaid", "medicare-rehab": "medicare", "detox-centers": "detox",
  "alcohol-addiction-treatment": "alcohol",
  "opioid-addiction-treatment": "drug", "heroin-addiction-treatment": "drug", "fentanyl-addiction-treatment": "drug",
  "cocaine-addiction-treatment": "drug", "meth-addiction-treatment": "drug", "benzodiazepine-addiction-treatment": "drug",
  "xanax-addiction-treatment": "drug", "adderall-addiction-treatment": "drug", "gabapentin-addiction-treatment": "drug",
  "kratom-addiction-treatment": "drug", "marijuana-addiction-treatment": "drug", "tramadol-addiction-treatment": "drug",
  "prescription-drug-rehab": "drug",
  "adhd-and-addiction-treatment": "dual", "anxiety-and-addiction-treatment": "dual", "bipolar-and-addiction-treatment": "dual",
  "bpd-and-addiction-treatment": "dual", "chronic-pain-and-addiction-treatment": "dual", "depression-and-addiction-treatment": "dual",
  "eating-disorders-and-addiction-treatment": "dual", "ocd-and-addiction-treatment": "dual", "ptsd-and-addiction-treatment": "dual",
  "schizophrenia-and-addiction-treatment": "dual",
  "30-day-rehab-programs": null, "60-day-rehab-programs": null, "90-day-rehab-programs": null, "long-term-rehab-programs": null,
  "beach-rehab-programs": null, "mountain-rehab-programs": null, "executive-rehab-programs": null,
  "college-student-addiction-treatment": null, "first-responders-rehab": null, "healthcare-professionals-rehab": null,
  "lgbtq-rehab-programs": null, "pregnant-women-addiction-treatment": null, "senior-addiction-treatment": null,
  "teachers-rehab-programs": null, "teen-rehab-programs": null, "young-adult-rehab": null,
};
