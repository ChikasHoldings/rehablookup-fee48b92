import { describe, expect, it } from "vitest";
import { computeLocationFacts, type FactChildData } from "@/lib/seo/locationFacts";

const child = (rows: Record<string, { s?: string[]; i?: string[]; a?: string[]; c?: string[] }>): FactChildData => ({
  services: new Map(Object.entries(rows).map(([id, r]) => [id, r.s ?? []])),
  insurance: new Map(Object.entries(rows).map(([id, r]) => [id, r.i ?? []])),
  ageGroups: new Map(Object.entries(rows).map(([id, r]) => [id, r.a ?? []])),
  accreditations: new Map(Object.entries(rows).map(([id, r]) => [id, r.c ?? []])),
});

const count = (rows: { key: string; count: number }[], key: string) => rows.find((r) => r.key === key)?.count ?? 0;

describe("computeLocationFacts", () => {
  it("returns nothing for a single listing: the facility card already says it all", () => {
    expect(computeLocationFacts([{ id: "a" }], child({ a: { s: ["Detoxification"], i: ["Medicaid"] } }))).toBeNull();
  });

  it("returns nothing when fewer than two listings have any records", () => {
    expect(computeLocationFacts([{ id: "a" }, { id: "b" }], child({ a: { s: ["Outpatient"] }, b: {} }))).toBeNull();
  });

  it("counts each listing once per fact, over listings with records only", () => {
    const facts = computeLocationFacts(
      [{ id: "a", facilityType: "Outpatient Program" }, { id: "b", genderServed: "Female" }, { id: "c" }, { id: "a" }],
      child({
        a: { s: ["Medication-Assisted Treatment (MAT)", "Intensive Outpatient (IOP)", "Outpatient"], i: ["Medicaid", "Medicare"], a: ["Adolescents (13-17)"], c: ["CARF International", "State Substance Use Treatment Agency"] },
        b: { s: ["Detoxification", "Dual Diagnosis"], i: ["Medicaid", "Self-Pay/Private Pay", "Sliding Scale/Financial Assistance"], c: ["The Joint Commission (JCAHO)"] },
        c: {},
      }),
    )!;
    expect(facts.total).toBe(3);
    expect(facts.withRecords).toBe(2);
    expect(count(facts.payment, "medicaid")).toBe(2);
    expect(count(facts.payment, "medicare")).toBe(1);
    expect(count(facts.payment, "selfpay")).toBe(1);
    expect(count(facts.care, "mat")).toBe(1);
    expect(count(facts.care, "detox")).toBe(1);
    expect(count(facts.care, "iop")).toBe(1);
    expect(count(facts.care, "outpatient")).toBe(1);
    expect(count(facts.populations, "adolescents")).toBe(1);
    expect(count(facts.populations, "women")).toBe(1);
    expect(count(facts.accreditation, "carf")).toBe(1);
    expect(count(facts.accreditation, "joint")).toBe(1);
    expect(count(facts.accreditation, "state")).toBe(1);
  });

  it("omits zero rows and never summarises commercial carriers", () => {
    const facts = computeLocationFacts(
      [{ id: "a" }, { id: "b" }],
      child({ a: { s: ["Outpatient"], i: ["Aetna", "Cigna"] }, b: { s: ["Outpatient"], i: ["Blue Cross Blue Shield"] } }),
    )!;
    expect(facts.payment).toEqual([]);
    expect(facts.care.map((r) => r.key)).toEqual(["outpatient"]);
    expect(facts.populations).toEqual([]);
  });

  it("sorts rows by count, highest first", () => {
    const facts = computeLocationFacts(
      [{ id: "a" }, { id: "b" }, { id: "c" }],
      child({ a: { i: ["Medicare", "Medicaid"] }, b: { i: ["Medicaid"] }, c: { i: ["Medicaid", "Medicare", "Tricare"] } }),
    )!;
    expect(facts.payment.map((r) => [r.key, r.count])).toEqual([["medicaid", 3], ["medicare", 2], ["tricare", 1]]);
  });
});
