import data from "@/data/stateSubstanceAgencies.json";

/**
 * Each state's Single State Agency for substance use services, as published
 * by SAMHSA (FindTreatment.gov, State Agencies). Refresh with
 * `node scripts/fetch-state-agencies.mjs`. Sourced and state-specific, so it
 * stays true whether or not a page has listings.
 */
export interface StateAgency {
  name: string;
  url: string;
  phone: string | null;
  hotline: string | null;
  crisisUrl: string | null;
  city: string | null;
  /** Date SAMHSA last updated the record (YYYY-MM-DD). */
  updated: string | null;
}

const AGENCIES = data.agencies as Record<string, StateAgency>;

export const STATE_AGENCY_SOURCE = { label: "SAMHSA FindTreatment.gov", url: "https://findtreatment.gov/state-agencies" } as const;

/** The state's agency, by full state name ("Texas"). */
export function stateAgency(stateName: string): StateAgency | null {
  return AGENCIES[stateName] ?? null;
}

/** "(512)-424-6500" → "(512) 424-6500"; tel: href digits. */
export function formatPhone(raw: string): { label: string; tel: string } {
  const digits = raw.replace(/\D/g, "");
  const d = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  const label = d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : raw;
  return { label, tel: d.length === 10 ? `+1${d}` : digits };
}
