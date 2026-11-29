import { INSURER_FOOTPRINTS, insurerLinesIn, type PlanLine } from "@/data/insurerFootprints.mjs";

/**
 * "How {insurer} works in {state}": the plan lines the insurer sells in the
 * state and who administers their substance use benefits, from
 * src/data/insurerFootprints.mjs (sourced from the insurers' own pages and
 * CMS). Each line adds the rule that actually differs for it: who regulates
 * the plan and where an appeal goes. Returns null for an insurer with no
 * footprint record (public programs: Medicare, Medicaid, TRICARE).
 */
const LINE_TEXT: Record<PlanLine, { label: string; detail: string }> = {
  employer: {
    label: "employer and group plans",
    detail:
      "Employer plans are either fully insured, regulated by the state insurance department, or self-funded by the employer, which are governed by the federal ERISA law; an appeal of a self-funded plan goes to the plan and then the US Department of Labor rather than the state. Your HR department or the back of your card tells you which you have.",
  },
  marketplace: {
    label: "individual and family plans on the ACA marketplace",
    detail:
      "Marketplace plans must cover mental health and substance use treatment as an essential health benefit, and most are HMO or EPO plans that cover only in-network programs except in an emergency.",
  },
  medicare_advantage: {
    label: "Medicare Advantage plans",
    detail:
      "Medicare Advantage plans must cover at least what Original Medicare covers, including inpatient and outpatient substance use treatment and opioid treatment programs, but they usually require in-network programs and prior authorization.",
  },
  medicaid: {
    label: "Medicaid managed care plans",
    detail:
      "Medicaid managed care plans are contracted by the state Medicaid agency, cost members little or nothing for treatment, and use the state's fair hearing process for appeals.",
  },
};

const ORDER: PlanLine[] = ["employer", "marketplace", "medicare_advantage", "medicaid"];

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export function insurerInStateSection(
  insurerSlug: string,
  insurerName: string,
  stateSlug: string,
  stateName: string,
): { heading: string; content: string } | null {
  const fp = INSURER_FOOTPRINTS[insurerSlug];
  if (!fp) return null;
  const lines = ORDER.filter((l) => insurerLinesIn(insurerSlug, stateSlug).includes(l));
  if (lines.length === 0) return null;
  const notOffered = ORDER.filter((l) => fp.lines[l] && !lines.includes(l));

  const parts = [
    `In ${stateName}, ${insurerName} offers ${list(lines.map((l) => LINE_TEXT[l].label))}.`,
  ];
  const brand = fp.stateBrands?.[stateSlug];
  if (brand) parts.push(`Plans here are sold as ${brand}.`);
  const medicaidBrand = fp.medicaidBrands?.[stateSlug];
  if (medicaidBrand && lines.includes("medicaid")) parts.push(`Its Medicaid plan here is ${medicaidBrand}.`);
  if (notOffered.length > 0) {
    parts.push(`It does not sell ${list(notOffered.map((l) => LINE_TEXT[l].label))} in ${stateName}.`);
  }
  const bh = fp.behavioralHealthByState?.[stateSlug] ?? fp.behavioralHealth;
  if (bh) parts.push(`Substance use and mental health benefits are managed by ${bh}, which handles prior authorization and keeps the list of in-network programs.`);
  parts.push(...lines.map((l) => LINE_TEXT[l].detail));

  return { heading: `How ${insurerName} Works in ${stateName}`, content: parts.join(" ") };
}
