import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";
import { CITY_CARE, careNationalUrl, isDistinct, offersCityCare } from "@/lib/seo/treatmentCity.mjs";
import { TREATMENT_CITY_PAGES } from "@/data/treatmentCityPages.mjs";
// @ts-expect-error - plain .mjs build script without types
import { distinctPages } from "../../../../scripts/generate-treatment-city-pages.mjs";

const detox = CITY_CARE.find((c) => c.key === "detox")!;

describe("treatment x city pages: built only where distinct", () => {
  it("needs 3+ matching programs that are not (nearly) the whole city", () => {
    expect(isDistinct(2, 10)).toBe(false);
    expect(isDistinct(3, 10)).toBe(true);
    expect(isDistinct(8, 10)).toBe(true);
    expect(isDistinct(9, 10)).toBe(false);
  });

  it("matches recorded services and facility type only", () => {
    expect(offersCityCare(detox, ["Detoxification"], "Outpatient Program")).toBe(true);
    expect(offersCityCare(detox, [], "Detox Center")).toBe(true);
    expect(offersCityCare(detox, ["Outpatient"], "Outpatient Program")).toBe(false);
  });

  it("picks the distinct cities from listings", () => {
    const states = [{ name: "Texas", slug: "texas", abbreviation: "TX", cities: [{ name: "Houston", slug: "houston" }, { name: "Austin", slug: "austin" }] }];
    const f = (id: string, city: string) => ({ id, city, state: "Texas", facility_type: "Outpatient Program" });
    const facilities = [f("1", "Houston"), f("2", "Houston"), f("3", "Houston"), f("4", "Houston"), f("5", "Austin"), f("6", "Austin"), f("7", "Austin")];
    const services = new Map([["1", ["Detoxification"]], ["2", ["Detoxification"]], ["3", ["Withdrawal Management"]], ["5", ["Detoxification"]], ["6", ["Detoxification"]], ["7", ["Detoxification"]]]);
    const pages = distinctPages(states, facilities, services).filter((p: { care: { key: string } }) => p.care.key === "detox");
    // Houston: 3 of 4 → distinct. Austin: 3 of 3 → the whole city, the hub is that page.
    expect(pages.map((p: { city: { slug: string }; matching: unknown[]; total: number }) => [p.city.slug, p.matching.length, p.total])).toEqual([["houston", 3, 4]]);
  });

  it("lists each page once, even when a city appears twice in the location data", () => {
    const states = [{ name: "Texas", slug: "texas", abbreviation: "TX", cities: [{ name: "Houston", slug: "houston" }, { name: "Houston", slug: "houston" }] }];
    const f = (id: string) => ({ id, city: "Houston", state: "Texas", facility_type: "Outpatient Program" });
    const services = new Map([["1", ["Detoxification"]], ["2", ["Detoxification"]], ["3", ["Detoxification"]]]);
    expect(distinctPages(states, [f("1"), f("2"), f("3"), f("4")], services).length).toBe(1);
    expect(new Set(TREATMENT_CITY_PAGES).size).toBe(TREATMENT_CITY_PAGES.length);
  });

  it("the deleted-page matcher keeps exactly the built pages", () => {
    const isRetired = createRetiredMatcher();
    expect(TREATMENT_CITY_PAGES.length).toBeGreaterThan(0);
    expect(TREATMENT_CITY_PAGES.filter((p) => isRetired(p))).toEqual([]);
    expect(isRetired("/treatment-types/outpatient-programs/texas/houston")).toBe(true);
    expect(isRetired("/treatment-types/detox-programs/texas/not-a-built-city")).toBe(true);
  });

  it("every built page has a prerendered file", () => {
    const ROOT = path.resolve(__dirname, "../../../..");
    const missing = TREATMENT_CITY_PAGES.filter((p) => {
      try { readFileSync(path.join(ROOT, "public", `${p}.html`)); return false; } catch { return true; }
    });
    expect(missing).toEqual([]);
  });
});

describe("MAT (medication-assisted treatment) pages", () => {
  const mat = CITY_CARE.find((c) => c.key === "mat")!;

  it("is a treatment x city care with its national page at /mat-programs", () => {
    expect(mat.typeSlug).toBe("medication-assisted-treatment");
    expect(careNationalUrl(mat)).toBe("/mat-programs");
    expect(careNationalUrl(detox)).toBe("/treatment-types/detox-programs");
  });

  it("matches the recorded MAT service, not services that merely contain the letters", () => {
    expect(offersCityCare(mat, ["Medication-Assisted Treatment (MAT)"], "Outpatient Program")).toBe(true);
    expect(offersCityCare(mat, ["Trauma Therapy", "Cognitive Behavioral Therapy (CBT)"], "Outpatient Program")).toBe(false);
  });

  it("keeps the state MAT page and the built MAT city pages, deletes the other MAT city combos", () => {
    const retired = createRetiredMatcher();
    expect(retired("/treatment-types/medication-assisted-treatment/texas")).toBe(false);
    for (const p of TREATMENT_CITY_PAGES.filter((p) => p.includes("/medication-assisted-treatment/"))) expect(retired(p)).toBe(false);
    expect(retired("/treatment-types/medication-assisted-treatment/texas/not-a-built-city")).toBe(true);
  });
});
