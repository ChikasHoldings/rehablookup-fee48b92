#!/usr/bin/env node
/**
 * Snapshot of each state's Single State Agency for substance use services,
 * from SAMHSA's FindTreatment.gov (the JSON behind
 * https://findtreatment.gov/state-agencies).
 *
 * Used for the "Help from the state" section on location and treatment pages
 * (src/components/seo/StateResources.tsx): sourced, state-specific facts that
 * stay true whether or not a page has listings.
 *
 *   node scripts/fetch-state-agencies.mjs
 *       Rewrites src/data/stateSubstanceAgencies.json (50 states + DC).
 *       Run it now and then; the page shows each agency's SAMHSA update date.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://findtreatment.gov/locator/stateAgencyList.json";
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/data/stateSubstanceAgencies.json");

const STATES = new Set([
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia",
  "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine",
  "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
  "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon",
  "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia",
  "Washington", "West Virginia", "Wisconsin", "Wyoming",
]);

const res = await fetch(SOURCE, { headers: { accept: "application/json" } });
if (!res.ok) throw new Error(`${SOURCE}: HTTP ${res.status}`);
const json = await res.json();
const rows = json.stateAgenciesInfo;
if (!Array.isArray(rows)) throw new Error("unexpected shape: no stateAgenciesInfo array");

const clean = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const agencies = {};
for (const row of rows) {
  const a = row.substanceAbuseAgency;
  if (!STATES.has(row.stateName) || !a) continue;
  agencies[row.stateName] = {
    name: clean(a.agencyName),
    url: clean(a.url),
    phone: clean(a.phoneNum),
    hotline: clean(a.hotline),
    crisisUrl: clean(a.crisisUrl),
    city: clean(a.addressCity),
    updated: clean(a.agencyUpdatedDt)?.slice(0, 10) ?? null,
  };
}
const missing = [...STATES].filter((s) => !agencies[s]?.name || !agencies[s]?.url);
if (missing.length) throw new Error(`no agency name/url for: ${missing.join(", ")}`);

const out = {
  source: "SAMHSA FindTreatment.gov, State Agencies (https://findtreatment.gov/state-agencies)",
  sourceData: SOURCE,
  fetched: new Date().toISOString().slice(0, 10),
  agencies: Object.fromEntries(Object.entries(agencies).sort(([a], [b]) => a.localeCompare(b))),
};
writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
console.log(`[state-agencies] wrote ${Object.keys(agencies).length} agencies to ${path.relative(process.cwd(), OUT)}`);
