export type PlanLine = "employer" | "marketplace" | "medicare_advantage" | "medicaid";

export interface InsurerFootprint {
  /** State slugs per plan line (expanded: never "all"). */
  lines: Partial<Record<PlanLine, readonly string[]>>;
  /** Who administers substance use and mental health benefits. */
  behavioralHealth?: string;
  behavioralHealthByState?: Readonly<Record<string, string>>;
  /** The company name plans are sold under in a state (e.g. a Blue plan). */
  stateBrands?: Readonly<Record<string, string>>;
  medicaidBrands?: Readonly<Record<string, string>>;
  sources: readonly string[];
}

export const INSURER_FOOTPRINTS: Readonly<Record<string, InsurerFootprint>>;
/** True when the insurer sells a plan in the state, or has no footprint record (public programs). */
export function insurerSoldIn(insurerSlug: string, stateSlug: string): boolean;
/** Plan lines the insurer sells in the state ([] when none; [] for insurers without a record). */
export function insurerLinesIn(insurerSlug: string, stateSlug: string): PlanLine[];
