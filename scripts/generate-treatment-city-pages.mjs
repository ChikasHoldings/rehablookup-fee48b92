#!/usr/bin/env node
/**
 * Treatment x city pages, built only where they are distinct
 * (src/lib/seo/treatmentCity.mjs: >= 3 programs whose records list the care,
 * and no more than 80% of the city's listings).
 *
 * Writes:
 *   - src/data/treatmentCityPages.mjs: the list of pages that exist. The
 *     deleted-page matcher (src/lib/seo/retired.mjs) keeps exactly these and
 *     answers 410 for every other /treatment-types/{type}/{state}/{city}, in
 *     the middleware, the build (remove-retired-pages) and the SPA.
 *   - public/treatment-types/{type}/{state}/{city}.html: the prerendered page
 *     (matching programs, counts, links up to the city hub and the state
 *     page, the state's substance use agency).
 *
 * Runs in build:vercel before remove-retired-pages and generate:sitemaps, so
 * pages appear and disappear with the listings.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchAllFacilities, fetchAllServices, renderFacilityList } from "./_facility-data.mjs";
import { seoStyles, seoHeader, seoCtaStrip, seoFooter } from "./_seo-page-shell.mjs";
import { CITY_CARE, careNationalUrl, isDistinct, offersCityCare, treatmentCityPath } from "../src/lib/seo/treatmentCity.mjs";
import { citiesMatch, statesMatch } from "../src/lib/location/core.mjs";
import { stateResourcesHtml } from "./inject-state-resources.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const DATA_OUT = path.join(ROOT, "src/data/treatmentCityPages.mjs");
const BASE_URL = "https://rehablookup.com";

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Every distinct page: { care, state, city, matching, total }. */
export function distinctPages(statesData, facilities, services) {
  const pages = [];
  const seen = new Set(); // statesData lists a few cities twice (e.g. Winston-Salem)
  for (const state of statesData) {
    const inState = facilities.filter((f) => statesMatch(f.state, state.name));
    for (const city of state.cities) {
      const inCity = inState.filter((f) => citiesMatch(f.city, city.name));
      for (const care of CITY_CARE) {
        const matching = inCity.filter((f) => offersCityCare(care, services.get(f.id), f.facility_type));
        const key = treatmentCityPath(care.typeSlug, state.slug, city.slug);
        if (!seen.has(key) && isDistinct(matching.length, inCity.length)) {
          seen.add(key);
          pages.push({ care, state, city, matching, total: inCity.length });
        }
      }
    }
  }
  return pages;
}

function pageHtml({ care, state, city, matching, total }) {
  const urlPath = treatmentCityPath(care.typeSlug, state.slug, city.slug);
  const canonical = `${BASE_URL}${urlPath}`;
  const place = `${city.name}, ${state.abbreviation}`;
  const title = `${care.title} in ${place}`;
  const desc = `${matching.length} of the ${total} treatment programs listed in ${city.name}, ${state.name} list ${care.careLabel} in their records. Compare them and contact each program directly.`;
  const crumbs = [
    { name: "Home", url: "/" },
    { name: care.title, url: careNationalUrl(care) },
    { name: state.name, url: `/treatment-types/${care.typeSlug}/${state.slug}` },
    { name: city.name, url: urlPath },
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${BASE_URL}${c.url}` })),
  };
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: desc,
    url: canonical,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: matching.length,
      itemListElement: matching.slice(0, 50).map((f, i) => ({ "@type": "ListItem", position: i + 1, url: `${BASE_URL}/center/${f.slug}`, name: f.name })),
    },
  };
  const resources = stateResourcesHtml(state.name, city.name) ?? "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(`${title} — RehabLookup`)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="RehabLookup">
  <meta property="og:image" content="${BASE_URL}/og-image.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="/favicon.png">
  <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>
  <script type="application/ld+json">${JSON.stringify(collectionSchema)}</script>
  ${seoStyles()}
</head>
<body>
  ${seoHeader()}
  <main class="rl-main">
    <div class="rl-container">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><ul>${crumbs.map((c) => `<li><a href="${c.url}">${esc(c.name)}</a></li>`).join("")}</ul></nav>
      <h1>${esc(title)}</h1>
      <p>${matching.length} of the ${total} treatment programs listed in ${esc(city.name)}, ${esc(state.name)} list ${esc(care.careLabel)} in their records. Confirm availability, admission criteria and payment with each program before you go.</p>
      ${renderFacilityList(matching, place, { limit: 50, headingLabel: `${care.title} in ${place}` })}
      <p><a href="/rehab-centers/${state.slug}/${city.slug}">All ${total} programs listed in ${esc(city.name)}</a> &middot; <a href="/treatment-types/${care.typeSlug}/${state.slug}">${esc(care.title)} across ${esc(state.name)}</a></p>
      ${resources}
      ${seoCtaStrip()}
    </div>
  </main>
  ${seoFooter()}
</body>
</html>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { statesData } = await import("../src/data/locationSeoData.ts");
  const [facilities, services] = await Promise.all([fetchAllFacilities(), fetchAllServices()]);
  const pages = distinctPages(statesData, facilities, services);
  for (const p of pages) {
    const file = path.join(PUBLIC, `${treatmentCityPath(p.care.typeSlug, p.state.slug, p.city.slug)}.html`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, pageHtml(p), "utf8");
  }
  const list = pages.map((p) => treatmentCityPath(p.care.typeSlug, p.state.slug, p.city.slug)).sort();
  await writeFile(
    DATA_OUT,
    `// AUTO-GENERATED by scripts/generate-treatment-city-pages.mjs from live listings — do not edit.\n` +
      `// Treatment x city pages that exist (src/lib/seo/treatmentCity.mjs); every other one is deleted (410).\n` +
      `export const TREATMENT_CITY_PAGES = ${JSON.stringify(list, null, 0).replace(/","/g, '",\n  "').replace(/^\[/, "[\n  ").replace(/\]$/, ",\n]")};\n`,
    "utf8",
  );
  const byCare = Object.fromEntries(CITY_CARE.map((c) => [c.typeSlug, pages.filter((p) => p.care === c).length]));
  console.log(`[treatment-city] ${pages.length} distinct treatment x city pages ${JSON.stringify(byCare)}`);
}
