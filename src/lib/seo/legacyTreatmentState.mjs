/**
 * Legacy treatment × state addresses (/alcohol-rehabilitation-texas, ...).
 *
 * The same page now lives at /treatment-types/{type}/{state}: a true move,
 * answered with one 301 by middleware.ts for every client, and with a client
 * redirect by SmartCatchAll for in-app navigation. Until 2026-11-29 only the
 * few with a prerendered copy got the 301; the other ~286 served the empty
 * app shell (homepage title, no canonical) to crawlers.
 */
import { STATES } from "./retired.mjs";

export const LEGACY_STATE_SUFFIX_REDIRECTS = [
  { prefix: "/alcohol-rehabilitation-", canonical: "/treatment-types/alcohol-rehabilitation" },
  { prefix: "/inpatient-rehabilitation-", canonical: "/treatment-types/residential-inpatient" },
  { prefix: "/outpatient-rehabilitation-", canonical: "/treatment-types/outpatient-programs" },
  // Drug addiction: the hub is /treatment-types/drug-addiction-treatment but the
  // state pages are /treatment-types/drug-addiction/{state}.
  { prefix: "/drug-rehabilitation-", canonical: "/treatment-types/drug-addiction-treatment", stateBase: "/treatment-types/drug-addiction" },
  { prefix: "/detox-programs-", canonical: "/treatment-types/detox-programs" },
  { prefix: "/dual-diagnosis-treatment-", canonical: "/treatment-types/dual-diagnosis-treatment" },
];

/** The canonical state page for a legacy /{type}-{state} path, else null. */
export function legacyTreatmentStateTarget(rawPath) {
  const p = String(rawPath || "").toLowerCase().replace(/\/+$/, "");
  for (const { prefix, canonical, stateBase } of LEGACY_STATE_SUFFIX_REDIRECTS) {
    if (!p.startsWith(prefix)) continue;
    const state = p.slice(prefix.length);
    return STATES.has(state) ? `${stateBase ?? canonical}/${state}` : null;
  }
  return null;
}
