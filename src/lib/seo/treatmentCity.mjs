/**
 * Treatment x city pages (/treatment-types/{type}/{state}/{city}).
 *
 * Owner decision 2026-11-28: build a treatment x city page only where it is
 * distinct, i.e. where the city has enough programs offering that care, and
 * those programs are not simply the whole city (then the city hub already is
 * that page). Everything else stays deleted (410, src/lib/seo/retired.mjs).
 *
 * One definition, shared by the build step that decides which pages exist
 * (scripts/generate-treatment-city-pages.mjs), the deleted-page matcher, the
 * SPA page and the tests, so they can never disagree.
 *
 * Matching reads recorded services and facility type only (no free-text
 * description), so a count here is a count of programs whose records list
 * the care.
 */

/** At least this many programs in the city must offer the care. */
export const MIN_PROGRAMS = 3;
/** …and they may be at most this share of the city's listings. */
export const MAX_SHARE = 0.8;

export const CITY_CARE = [
  {
    key: "detox",
    typeSlug: "detox-programs",
    title: "Detox Programs",
    careLabel: "detox or withdrawal management",
    serviceRe: /detox|withdrawal/i,
    typeRe: /detox/i,
  },
  {
    key: "dual-diagnosis",
    typeSlug: "dual-diagnosis-treatment",
    title: "Dual Diagnosis Treatment",
    careLabel: "dual diagnosis (co-occurring mental health and substance use) treatment",
    serviceRe: /dual diagnosis|co-occurring/i,
    typeRe: /dual diagnosis/i,
  },
  {
    key: "mat",
    typeSlug: "medication-assisted-treatment",
    title: "Medication-Assisted Treatment (MAT)",
    careLabel: "medication-assisted treatment (MAT)",
    // The national page lives at /mat-programs (/treatment-types/medication-assisted-treatment redirects there).
    nationalUrl: "/mat-programs",
    serviceRe: /medication[- ]assisted|\(MAT\)|suboxone|methadone|vivitrol|buprenorphine|naltrexone/i,
    typeRe: /opioid treatment program/i,
  },
];

/** The national page for a care: /treatment-types/{typeSlug} unless it lives elsewhere. */
export function careNationalUrl(care) {
  return care.nationalUrl ?? `/treatment-types/${care.typeSlug}`;
}

export function careByTypeSlug(typeSlug) {
  return CITY_CARE.find((c) => c.typeSlug === typeSlug) ?? null;
}

/** Does a program with these services / facility type offer the care? */
export function offersCityCare(care, services, facilityType) {
  return (services ?? []).some((s) => care.serviceRe.test(s)) || care.typeRe.test(facilityType ?? "");
}

/** Is a city with `count` matching programs out of `total` listings a distinct page? */
export function isDistinct(count, total) {
  return count >= MIN_PROGRAMS && total > 0 && count / total <= MAX_SHARE;
}

export function treatmentCityPath(typeSlug, stateSlug, citySlug) {
  return `/treatment-types/${typeSlug}/${stateSlug}/${citySlug}`;
}
