import { describe, expect, it } from "vitest";
import { cityBreakdown, neighbourStatesWithCare, stateListings } from "@/lib/seo/stateTreatmentListings";

const f = (id: string, state: string, city: string, treatmentTypes: string[] = [], facilityType = "Outpatient Program") =>
  ({ id, state, city, treatmentTypes, facilityType, description: null });

const ALL = [
  f("1", "Texas", "Houston", ["Detoxification", "Outpatient"]),
  f("2", "Texas", "Houston", ["Outpatient"]),
  f("3", "TX", "Austin", ["Withdrawal Management"]),
  f("4", "Texas", "Dallas", [], "Residential Treatment Center"),
  f("5", "Oklahoma", "Tulsa", ["Detoxification"]),
  f("6", "Louisiana", "Shreveport", ["Outpatient"]),
  f("1", "Texas", "Houston", ["Detoxification"]),
];

describe("state treatment listings", () => {
  it("lists only programs that offer the care, never a fallback", () => {
    expect(stateListings(ALL, "Texas", "detox", "TX").map((x) => x.id)).toEqual(["1", "3"]);
    expect(stateListings(ALL, "Texas", "inpatient", "TX").map((x) => x.id)).toEqual(["4"]);
    expect(stateListings(ALL, "Louisiana", "detox", "LA")).toEqual([]);
  });

  it("without a filter lists every program in the state once", () => {
    expect(stateListings(ALL, "Texas", undefined, "TX").map((x) => x.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("breaks the listings down by city, most first", () => {
    expect(cityBreakdown(stateListings(ALL, "Texas", undefined, "TX"))).toEqual([
      { city: "Houston", count: 2 },
      { city: "Austin", count: 1 },
      { city: "Dallas", count: 1 },
    ]);
  });

  it("names the neighbouring states that have the care", () => {
    const neighbours = [
      { name: "Oklahoma", slug: "oklahoma", abbreviation: "OK" },
      { name: "Louisiana", slug: "louisiana", abbreviation: "LA" },
    ];
    expect(neighbourStatesWithCare(ALL, neighbours, "detox")).toEqual([{ name: "Oklahoma", slug: "oklahoma", count: 1 }]);
  });
});
