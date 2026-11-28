/**
 * Facts about a location hub, computed from the listings on that hub.
 *
 * Owner decision 2026-11-28: hub pages are built with original content, not
 * rewritten boilerplate. The only original content a directory can state
 * truthfully is what its own listings show, so every line here is a count
 * over the hub's listings ("4 of 9 listed programs accept Medicaid"),
 * derived from facility_services / facility_insurance / facility_age_groups /
 * facility_accreditations (SAMHSA treatment-locator records).
 *
 * Rules:
 *   - Nothing is shown for fewer than MIN_LISTINGS listings: with one listing
 *     the facility card already says everything, so a summary adds nothing.
 *   - A row is shown only when its count is above zero; no row claims more
 *     than the records say ("accept" means the record lists it).
 *   - Commercial carriers are not summarised: they are on record for about
 *     5 facilities each, so a count would read as a coverage statement the
 *     data cannot support.
 */

export const MIN_LISTINGS = 2;

export interface FactListing {
  id: string;
  facilityType?: string | null;
  genderServed?: string | null;
}

export interface FactChildData {
  services: Map<string, string[]>;
  insurance: Map<string, string[]>;
  ageGroups: Map<string, string[]>;
  accreditations: Map<string, string[]>;
}

export interface FactRow {
  key: string;
  label: string;
  count: number;
}

export interface LocationFacts {
  /** Listings on the hub. */
  total: number;
  /** Listings with any service or payment record (the denominator shown). */
  withRecords: number;
  care: FactRow[];
  payment: FactRow[];
  populations: FactRow[];
  accreditation: FactRow[];
}

type Rule = { key: string; label: string; match: (f: Facility) => boolean };
interface Facility {
  type: string;
  gender: string;
  services: string[];
  insurance: string[];
  ages: string[];
  accreditations: string[];
}

const has = (list: string[], re: RegExp) => list.some((v) => re.test(v));

const CARE: Rule[] = [
  { key: "detox", label: "medical detox", match: (f) => has(f.services, /detox/i) || /detox/i.test(f.type) },
  { key: "residential", label: "residential (inpatient) treatment", match: (f) => /residential|inpatient/i.test(f.type) || has(f.services, /inpatient|residential/i) },
  { key: "php", label: "partial hospitalization (PHP)", match: (f) => has(f.services, /partial hospitalization|\bphp\b/i) || /partial hospitalization/i.test(f.type) },
  { key: "iop", label: "intensive outpatient (IOP)", match: (f) => has(f.services, /intensive outpatient|\biop\b/i) || /intensive outpatient/i.test(f.type) },
  { key: "outpatient", label: "outpatient treatment", match: (f) => has(f.services, /^outpatient/i) || /^outpatient/i.test(f.type) },
  { key: "mat", label: "medication-assisted treatment (MAT)", match: (f) => has(f.services, /medication-assisted|\bmat\b/i) },
  { key: "dual", label: "dual diagnosis (mental health and substance use)", match: (f) => has(f.services, /dual diagnosis/i) },
  { key: "trauma", label: "trauma therapy", match: (f) => has(f.services, /trauma/i) },
  { key: "family", label: "family therapy", match: (f) => has(f.services, /family therapy/i) },
];

const PAYMENT: Rule[] = [
  { key: "medicaid", label: "Medicaid", match: (f) => has(f.insurance, /^medicaid/i) },
  { key: "medicare", label: "Medicare", match: (f) => has(f.insurance, /^medicare/i) },
  { key: "tricare", label: "TRICARE (military)", match: (f) => has(f.insurance, /tricare/i) },
  { key: "sliding", label: "a sliding fee scale or financial assistance", match: (f) => has(f.insurance, /sliding scale|financial assistance/i) },
  { key: "selfpay", label: "self-pay (private pay)", match: (f) => has(f.insurance, /self-pay|private pay/i) },
];

const POPULATIONS: Rule[] = [
  { key: "adolescents", label: "adolescents (13–17)", match: (f) => has(f.ages, /adolescent/i) },
  { key: "young-adults", label: "young adults (18–25)", match: (f) => has(f.ages, /young adult/i) },
  { key: "seniors", label: "seniors (65+)", match: (f) => has(f.ages, /senior/i) },
  { key: "women", label: "women only", match: (f) => /^(female|women)/i.test(f.gender) },
  { key: "men", label: "men only", match: (f) => /^(male|men)/i.test(f.gender) },
];

const ACCREDITATION: Rule[] = [
  { key: "state", label: "licensed or certified by a state agency", match: (f) => has(f.accreditations, /^state /i) },
  { key: "carf", label: "CARF accredited", match: (f) => has(f.accreditations, /carf/i) },
  { key: "joint", label: "Joint Commission accredited", match: (f) => has(f.accreditations, /joint commission|jcaho/i) },
];

function rows(facilities: Facility[], rules: Rule[]): FactRow[] {
  return rules
    .map((r) => ({ key: r.key, label: r.label, count: facilities.filter(r.match).length }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Facts for a hub, or null when there are too few listings to summarise. */
export function computeLocationFacts(listings: readonly FactListing[], child: FactChildData): LocationFacts | null {
  const unique = [...new Map(listings.map((l) => [l.id, l])).values()];
  if (unique.length < MIN_LISTINGS) return null;
  const facilities: Facility[] = unique.map((l) => ({
    type: l.facilityType ?? "",
    gender: l.genderServed ?? "",
    services: child.services.get(l.id) ?? [],
    insurance: child.insurance.get(l.id) ?? [],
    ages: child.ageGroups.get(l.id) ?? [],
    accreditations: child.accreditations.get(l.id) ?? [],
  }));
  // Counts and the "of N" denominator come from the same listings.
  const recorded = facilities.filter((f) => f.services.length > 0 || f.insurance.length > 0);
  if (recorded.length < MIN_LISTINGS) return null;
  return {
    total: unique.length,
    withRecords: recorded.length,
    care: rows(recorded, CARE),
    payment: rows(recorded, PAYMENT),
    populations: rows(recorded, POPULATIONS),
    accreditation: rows(recorded, ACCREDITATION),
  };
}
