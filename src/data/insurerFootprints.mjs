// Where each commercial insurer sells health plans in 2026, by plan line.
//
// Decides which /insurance/{insurer}/{state} pages exist (owner decision
// 2026-11-29 "Delete where not offered"): a page for a state where the
// insurer sells no plan answers 410 Gone (src/lib/seo/retired.mjs), leaves
// the sitemap and is linked from nowhere. Kept pages show "How {insurer}
// works in {state}" from the same record (src/lib/seo/insurerInState.ts).
//
// Compiled 2026-11-29 from CMS's 2026 marketplace plan files (HealthCare.gov
// and state-based exchanges), the CMS Medicare Advantage contract service
// area file (Nov 2026, individual plans only; employer-group-only service
// areas left out) and the insurers' own state pages; each record lists its
// sources. Medicare Advantage lists include plans that cover only part of a
// state. Drug-only (Part D) plans do not count: they do not cover treatment.
//
// Choices (see SEO_IMPLEMENTATION_LOG.md):
//   - Insurers without a record keep every state: Medicare, Medicaid and
//     TRICARE (public programs), and Magellan Health (a behavioral health
//     manager, not a plan; no reliable state list).
//   - Blue Cross Blue Shield: no Medicaid line (the compiled list was
//     incomplete). Behavioral health varies by Blue company, so none is named.
//   - Kaiser Permanente Nevada: Medicare Advantage only; its 2026 employer and
//     marketplace plans there are still sold as Hometown Health.
//   - A behavioral health administrator is named only where the insurer's own
//     pages name it.
// Review each plan year: Cigna ends individual plans on 2027-01-01, and
// several marketplace footprints change for 2027.

/** Every state (the 50 states and DC). */
const ALL = [
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware",
  "district-of-columbia", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa",
  "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota",
  "mississippi", "missouri", "montana", "nebraska", "nevada", "new-hampshire", "new-jersey",
  "new-mexico", "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon",
  "pennsylvania", "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah",
  "vermont", "virginia", "washington", "west-virginia", "wisconsin", "wyoming",
];

/** @type {Record<string, import("./insurerFootprints.d.mts").InsurerFootprint>} */
export const INSURER_FOOTPRINTS = {
  "aetna-rehab": {
    lines: {
      employer: ALL,
      medicare_advantage: ["alabama", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "district-of-columbia", "florida", "georgia", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "mississippi", "missouri", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah", "virginia", "washington", "west-virginia", "wisconsin"],
      medicaid: ["arizona", "florida", "illinois", "kentucky", "louisiana", "maryland", "michigan", "new-jersey", "new-york", "ohio", "oklahoma", "pennsylvania", "texas", "virginia", "west-virginia"],
    },
    behavioralHealth: "Aetna Behavioral Health",
    medicaidBrands: {"arizona": "Mercy Care, which Aetna administers", "ohio": "OhioRISE, a behavioral health program for children and youth"},
    sources: [
      "https://www.aetna.com/employers-organizations.html",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.aetna.com/insights/news/aetna-2026-medicare-advantage-plans-deliver-access-to-affordable-personalized-care.html",
      "https://www.cvshealth.com/news/medicaid/aetna-better-health-of-missouri-collaborates-with-local-organizations.html",
      "https://www.aetnabetterhealth.com/",
      "https://www.fiercehealthcare.com/payers/aetna-exit-aca-exchanges-2026",
      "https://www.aetna.com/services/behavioral-health.html",
      "https://www.aetna.com/document-library/healthcare-professionals/documents-forms/bh-provider-manual.pdf",
    ],
  },
  "bcbs-treatment": {
    lines: {
      employer: ALL,
      marketplace: ["alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "district-of-columbia", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota", "missouri", "montana", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-mexico", "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah", "vermont", "virginia", "washington", "west-virginia", "wisconsin", "wyoming"],
      medicare_advantage: ["alabama", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "district-of-columbia", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota", "missouri", "montana", "nebraska", "nevada", "new-jersey", "new-mexico", "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah", "virginia", "washington", "west-virginia", "wisconsin", "wyoming"],
    },
    sources: [
      "https://www.bcbs.com/about-us/blue-cross-blue-shield-system",
      "https://bcbs.com/news/state-by-state",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.kff.org/other/state-indicator/medicaid-enrollment-by-mco/",
      "https://www.bcbstx.com/provider/education/education/news/2025/7-23-2025-behavioral-health-services-no-longer-administered-by-magellan-healthcare",
    ],
  },
  "cigna-rehab": {
    lines: {
      employer: ALL,
      marketplace: ["arizona", "colorado", "florida", "georgia", "illinois", "indiana", "mississippi", "north-carolina", "tennessee", "texas", "virginia"],
    },
    behavioralHealth: "Evernorth Behavioral Health",
    sources: [
      "https://www.cigna.com/employers/",
      "https://www.cigna.com/individuals-families/plans-services",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://getcovered.illinois.gov/plans-and-cost/2026-plan-changes.html",
      "https://www.hcsc.com/newsroom/news-releases/2025/hcsc-expands-national-medicare-advantage-footprint-30-states",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://secure.cigna.com/employers-brokers/behavioral/mental-health",
    ],
  },
  "united-healthcare-rehab": {
    lines: {
      employer: ALL,
      marketplace: ["alabama", "arizona", "colorado", "florida", "georgia", "illinois", "indiana", "iowa", "kansas", "louisiana", "maryland", "massachusetts", "michigan", "mississippi", "missouri", "nebraska", "nevada", "new-jersey", "new-mexico", "new-york", "north-carolina", "ohio", "oklahoma", "south-carolina", "tennessee", "texas", "virginia", "washington", "wisconsin", "wyoming"],
      medicare_advantage: ["alabama", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "district-of-columbia", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota", "mississippi", "missouri", "montana", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-mexico", "new-york", "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode-island", "south-carolina", "south-dakota", "tennessee", "texas", "utah", "virginia", "washington", "west-virginia", "wisconsin", "wyoming"],
      medicaid: ["arizona", "colorado", "florida", "hawaii", "idaho", "indiana", "kansas", "kentucky", "louisiana", "maryland", "michigan", "minnesota", "mississippi", "missouri", "nebraska", "nevada", "new-jersey", "new-mexico", "new-york", "north-carolina", "ohio", "pennsylvania", "rhode-island", "tennessee", "texas", "virginia", "washington", "wisconsin"],
    },
    behavioralHealth: "Optum Behavioral Health",
    sources: [
      "https://www.uhc.com/employer",
      "https://www.uhcprovider.com/en/resource-library/news/2025/individual-exchange-plan-2026-info.html",
      "https://www.uhcprovider.com/en/resource-library/news/2026/individual-exchange-2027-info.html",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.uhc.com/communityplan/medicaid/faq",
      "https://www.kff.org/other/state-indicator/medicaid-enrollment-by-mco/",
      "https://www.uhcprovider.com/en/resource-library/behavioral-health-resources.html",
      "https://public.providerexpress.com/content/dam/ope-provexpr/us/pdfs/adminResourcesMain/optumexchangebusiness/2026_IFP_QRG.pdf",
    ],
  },
  "humana-rehab": {
    lines: {
      medicare_advantage: ["alabama", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware", "district-of-columbia", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota", "mississippi", "missouri", "montana", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-mexico", "new-york", "north-carolina", "ohio", "oklahoma", "oregon", "pennsylvania", "south-carolina", "tennessee", "texas", "utah", "vermont", "virginia", "washington", "west-virginia", "wisconsin", "wyoming"],
      medicaid: ["florida", "illinois", "indiana", "kentucky", "louisiana", "ohio", "oklahoma", "south-carolina", "virginia"],
    },
    sources: [
      "https://www.sec.gov/Archives/edgar/data/49071/000004907126000009/hum-20251231.htm",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/pdp-contract-service-area-state/county/pdp-contract-service-area-2026-11",
      "https://www.humana.com/medicaid",
      "https://assets.humana.com/is/content/humana/FINAL_773902ALL0725-B_2026_ProviderManual-NonDelegated_formattedpdf",
    ],
  },
  "kaiser-rehab": {
    lines: {
      employer: ["california", "colorado", "district-of-columbia", "georgia", "hawaii", "maryland", "oregon", "virginia", "washington"],
      marketplace: ["california", "colorado", "district-of-columbia", "georgia", "hawaii", "maryland", "oregon", "virginia", "washington"],
      medicare_advantage: ["california", "colorado", "district-of-columbia", "georgia", "hawaii", "maryland", "nevada", "oregon", "virginia", "washington"],
      medicaid: ["california", "colorado", "georgia", "hawaii", "maryland", "oregon", "virginia", "washington"],
    },
    note: "Kaiser Permanente members are usually treated by its own mental health and addiction medicine departments, and care at an outside program generally needs a Kaiser referral and authorization.",
    sources: [
      "https://healthy.kaiserpermanente.org/",
      "https://about.kaiserpermanente.org/news/press-release-archive/kaiser-permanente-renown-health-complete-joint-venture-serve-northern-nevada",
      "https://healthy.kaiserpermanente.org/learn/nevada",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://about.kaiserpermanente.org/expertise-and-impact/public-policy/medicaid-makes-good-health-possible",
    ],
  },
  "anthem-rehab": {
    lines: {
      employer: ["california", "colorado", "connecticut", "georgia", "indiana", "kentucky", "maine", "missouri", "nevada", "new-hampshire", "new-york", "ohio", "virginia", "wisconsin"],
      marketplace: ["california", "colorado", "connecticut", "georgia", "indiana", "kentucky", "maine", "missouri", "nevada", "new-hampshire", "new-york", "ohio", "virginia", "wisconsin"],
      medicare_advantage: ["california", "colorado", "connecticut", "georgia", "indiana", "kentucky", "maine", "missouri", "nevada", "new-york", "ohio", "virginia", "wisconsin"],
      medicaid: ["california", "indiana", "nevada", "new-york", "ohio", "virginia", "wisconsin"],
    },
    behavioralHealth: "Carelon Behavioral Health",
    sources: [
      "https://www.anthem.com/",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://providernews.anthem.com/maine/articles/maine-2025-medicare-advantage-plan-changes-23042",
      "https://www.anthem.com/medicaid",
      "https://chfs.ky.gov/agencies/dms/dhpo/Pages/mco-contracts.aspx",
      "https://www.carelonbehavioralhealth.com/",
    ],
  },
  "molina-rehab": {
    lines: {
      marketplace: ["california", "connecticut", "florida", "idaho", "illinois", "kentucky", "mississippi", "nevada", "new-mexico", "ohio", "south-carolina", "texas", "utah", "washington"],
      medicare_advantage: ["arizona", "california", "connecticut", "idaho", "illinois", "iowa", "kentucky", "massachusetts", "michigan", "mississippi", "nebraska", "nevada", "new-mexico", "new-york", "ohio", "south-carolina", "texas", "utah", "washington", "wisconsin"],
      medicaid: ["arizona", "california", "florida", "idaho", "illinois", "iowa", "kentucky", "massachusetts", "michigan", "mississippi", "nebraska", "nevada", "new-mexico", "new-york", "ohio", "south-carolina", "texas", "utah", "washington", "wisconsin"],
    },
    stateNotes: {"connecticut": "Its marketplace plans in Connecticut are sold as ConnectiCare, which Molina owns."},
    sources: [
      "https://www.molinahealthcare.com/",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.healthcaredive.com/news/molina-plans-aca-cuts-q2-2026-moh/825934/",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.kff.org/other/state-indicator/medicaid-enrollment-by-mco/",
      "https://www.businesswire.com/news/home/20260422812502/en/Molina-Healthcare-Reports-First-Quarter-2026-Financial-Results",
    ],
  },
  "wellcare-rehab": {
    lines: {
      medicare_advantage: ["arizona", "arkansas", "california", "connecticut", "delaware", "florida", "georgia", "hawaii", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "michigan", "mississippi", "missouri", "nebraska", "nevada", "new-jersey", "new-york", "north-carolina", "ohio", "oklahoma", "oregon", "pennsylvania", "south-carolina", "tennessee", "texas", "washington", "wisconsin"],
    },
    sources: [
      "https://www.wellcare.com/",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/pdp-contract-service-area-state/county/pdp-contract-service-area-2026-11",
    ],
  },
  "ambetter-rehab": {
    lines: {
      marketplace: ["alabama", "arizona", "arkansas", "california", "delaware", "florida", "georgia", "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "michigan", "mississippi", "missouri", "nebraska", "nevada", "new-hampshire", "new-jersey", "new-york", "north-carolina", "ohio", "oklahoma", "pennsylvania", "south-carolina", "tennessee", "texas", "washington"],
    },
    sources: [
      "https://www.ambetterhealth.com/en/enroll/",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://investors.centene.com/2025-11-07-Ambetter-of-Illinois-Offers-Health-Insurance-in-Illinois-in-2026",
      "https://www.ambetterhealth.com/en/nh/provider-resources/provider-news/discontinue-marketplace-coverage-effective-december-2026/",
    ],
  },
  "oscar-rehab": {
    lines: {
      marketplace: ["alabama", "arizona", "florida", "georgia", "illinois", "iowa", "kansas", "michigan", "mississippi", "missouri", "nebraska", "new-jersey", "new-york", "north-carolina", "ohio", "oklahoma", "pennsylvania", "tennessee", "texas", "virginia"],
    },
    sources: [
      "https://www.hioscar.com/press/open-enrollment-alabama-2026",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://getcovered.illinois.gov/plans-and-cost/2026-plan-changes.html",
      "https://www.insurancebusinessmag.com/us/news/benefits/oscar-health-pushes-deeper-into-ohio-and-enters-south-carolina-for-2027-596849.aspx",
      "https://www.hioscar.com/providers/resources",
    ],
  },
  "highmark-rehab": {
    lines: {
      employer: ["delaware", "new-york", "pennsylvania", "west-virginia"],
      marketplace: ["delaware", "new-york", "pennsylvania", "west-virginia"],
      medicare_advantage: ["delaware", "new-york", "pennsylvania", "west-virginia"],
      medicaid: ["delaware", "new-york", "pennsylvania", "west-virginia"],
    },
    sources: [
      "https://www.highmark.com/",
      "https://www.cms.gov/marketplace/resources/data/public-use-files",
      "https://www.cms.gov/marketplace/resources/data/state-based-public-use-files",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/ma-contract-service-area-state/county/ma-contract-service-area-2026-11",
      "https://www.cms.gov/data-research/statistics-trends-and-reports/medicare-advantagepart-d-contract-and-enrollment-data/monthly-enrollment-contract/enrollment-contract-2026-11",
      "https://www.kff.org/other/state-indicator/medicaid-enrollment-by-mco/",
      "https://www.highmark.com/health-options-wv/medicaid-chip/benefits-services/mtn-trust-benefits",
    ],
  },
};

export function insurerLinesIn(insurerSlug, stateSlug) {
  const fp = INSURER_FOOTPRINTS[insurerSlug];
  if (!fp) return [];
  return Object.entries(fp.lines)
    .filter(([, states]) => states.includes(stateSlug))
    .map(([line]) => line);
}

export function insurerSoldIn(insurerSlug, stateSlug) {
  return !INSURER_FOOTPRINTS[insurerSlug] || insurerLinesIn(insurerSlug, stateSlug).length > 0;
}
