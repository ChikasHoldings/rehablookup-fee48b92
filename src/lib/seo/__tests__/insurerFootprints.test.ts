import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { INSURER_FOOTPRINTS, insurerSoldIn, insurerLinesIn } from "@/data/insurerFootprints.mjs";
import { insurerConfigs, stateInsuranceConfigs } from "@/data/seoInsuranceStateConfig";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";
import { insurerInStateSection } from "@/lib/seo/insurerInState";

const isRetired = createRetiredMatcher();
const STATE_SLUGS = new Set([...stateInsuranceConfigs.map((s) => s.slug), "district-of-columbia"]);

describe("insurer footprints", () => {
  it("records only known insurers, real states and sources", () => {
    const insurers = new Set(insurerConfigs.map((i) => i.slug));
    for (const [slug, fp] of Object.entries(INSURER_FOOTPRINTS)) {
      expect(insurers.has(slug), slug).toBe(true);
      expect(fp.sources.length, slug).toBeGreaterThan(0);
      for (const states of Object.values(fp.lines)) for (const s of states ?? []) expect(STATE_SLUGS.has(s), `${slug} ${s}`).toBe(true);
    }
  });

  it("keeps every state for public programs and insurers without a record", () => {
    for (const slug of ["medicare-rehab", "medicaid-rehab", "tricare-rehab", "magellan-rehab"]) {
      expect(INSURER_FOOTPRINTS[slug]).toBeUndefined();
      for (const s of stateInsuranceConfigs) expect(isRetired(`/insurance/${slug}/${s.slug}`)).toBe(false);
    }
  });

  it("deletes the page exactly where the insurer sells no plan", () => {
    for (const ins of insurerConfigs) {
      for (const s of stateInsuranceConfigs) {
        expect(isRetired(`/insurance/${ins.slug}/${s.slug}`), `${ins.slug}/${s.slug}`).toBe(!insurerSoldIn(ins.slug, s.slug));
      }
    }
    expect(isRetired("/insurance/kaiser-rehab/alabama")).toBe(true);
    expect(isRetired("/insurance/kaiser-rehab/oregon")).toBe(false);
    expect(isRetired("/insurance/highmark-rehab/pennsylvania")).toBe(false);
    expect(isRetired("/insurance/highmark-rehab/texas")).toBe(true);
    expect(isRetired("/insurance/aetna-rehab/wyoming")).toBe(false);
    // Hub pages are never affected.
    expect(isRetired("/insurance/kaiser-rehab")).toBe(false);
  });

  it("does not count drug-only plans", () => {
    for (const fp of Object.values(INSURER_FOOTPRINTS)) expect(Object.keys(fp.lines)).not.toContain("pdp");
    expect(insurerSoldIn("wellcare-rehab", "alaska")).toBe(false);
  });

  it("no published page or sitemap entry is a deleted insurer page", () => {
    if (!existsSync("public/sitemap.xml")) return;
    const xml = readFileSync("public/sitemap.xml", "utf8");
    const paths = [...xml.matchAll(/rehablookup\.com(\/insurance\/[^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const p of paths) expect(isRetired(p), p).toBe(false);
  });
});

describe("How {insurer} works in {state}", () => {
  it("lists the plan lines sold in the state", () => {
    const s = insurerInStateSection("kaiser-rehab", "Kaiser Permanente", "nevada", "Nevada");
    expect(s?.heading).toBe("How Kaiser Permanente Works in Nevada");
    expect(s?.content).toContain("For 2026, Kaiser Permanente sells Medicare Advantage plans in Nevada");
    expect(s?.content).not.toContain("employer");
    expect(insurerLinesIn("kaiser-rehab", "nevada")).toEqual(["medicare_advantage"]);
  });

  it("names the behavioral health administrator only where recorded", () => {
    expect(insurerInStateSection("cigna-rehab", "Cigna", "texas", "Texas")?.content).toContain("Evernorth Behavioral Health");
    expect(insurerInStateSection("ambetter-rehab", "Ambetter", "texas", "Texas")?.content).not.toContain("managed by");
  });

  it("differs between states where the insurer sells different plans", () => {
    const a = insurerInStateSection("aetna-rehab", "Aetna", "ohio", "Ohio")?.content;
    const b = insurerInStateSection("aetna-rehab", "Aetna", "wyoming", "Wyoming")?.content;
    expect(a).toContain("OhioRISE");
    expect(b).not.toContain("Medicaid");
  });

  it("is absent for insurers without a record and for deleted pages", () => {
    expect(insurerInStateSection("medicare-rehab", "Medicare", "ohio", "Ohio")).toBeNull();
    expect(insurerInStateSection("kaiser-rehab", "Kaiser Permanente", "alabama", "Alabama")).toBeNull();
  });
});
