import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";
import { consolidatedHref } from "@/lib/seo/consolidatedLinks";
import { cityHubLinks } from "@/lib/seo/locationHubs";
import { topCities } from "@/data/seoPageConfig";

// Owner decision 2026-11-28: "no redirect, no noindex - build them correctly or
// delete them". Deleted pages answer 410 Gone (middleware.ts), have no file and
// are in no sitemap; redirects remain only for the same content at a new address.

const ROOT = path.resolve(__dirname, "../../../..");
const manifestSrc = readFileSync(path.join(ROOT, "prerender-manifest.ts"), "utf8");
const PRERENDERED: string[] = JSON.parse(manifestSrc.slice(manifestSrc.indexOf("= [") + 2, manifestSrc.lastIndexOf("]") + 1));
const isRetired = createRetiredMatcher({
  comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
});

describe("deleted page families", () => {
  it.each([
    "/rehab-marketing", "/rehab-marketing/california", "/rehab-marketing/alabama/county/calhoun/dual-diagnosis",
    "/for-providers-in-texas", "/list-your-facility-in-denver-colorado", "/get-more-aetna-patients-in-boise-idaho",
    "/detox-near-me/texas", "/detox-near-me/texas/county/harris", "/drug-rehab-near-me/texas/houston",
    "/insurance/cigna-rehab/texas/county/harris", "/insurance/cigna-rehab/texas/houston", "/insurance/aetna-rehab/missouri/st.-louis",
    "/rehab-centers/texas/county/harris/detox",
    "/heroin-addiction-treatment/ohio", "/teen-rehab-programs/ohio/columbus",
    "/iop-in-houston", "/alcohol-rehab-in-st.-louis",
    "/treatment-types/outpatient-programs/texas/houston", "/treatment-types/faith-based-rehab/texas", "/treatment-types/luxury-rehab/texas/austin",
    "/detox/texas/houston", "/alcohol-rehab/ohio/columbus", "/luxury-rehab/texas", "/treatment/iop/texas", "/treatment/detox/texas/houston",
    "/resources/best-rehab-aetna-2026", "/resources/aftercare-planning", "/resources/rehab-success-rates",
    "/rehab-score",
  ])("%s is deleted", (p) => {
    expect(isRetired(p)).toBe(true);
  });

  it("keeps every page the build prerenders", () => {
    expect(PRERENDERED.length).toBeGreaterThan(2500);
    expect(PRERENDERED.filter((p) => isRetired(p))).toEqual([]);
  });

  it.each([
    "/", "/rehab-centers/texas", "/rehab-centers/texas/houston", "/rehab-centers/texas/county/harris",
    "/treatment-types/detox-programs/texas", "/treatment-types/luxury-rehab", "/insurance/aetna-rehab/texas",
    "/detox-near-me", "/detox-centers", "/detox-centers/texas", "/detox/texas", "/alcohol-rehab/ohio",
    "/affordable-rehab-in-usa", "/best-rehab-centers-in-texas", "/resources/relapse-prevention", "/provider-guides/rehab-marketing-strategies",
  ])("%s is kept", (p) => {
    expect(isRetired(p)).toBe(false);
  });

  it("vercel.json redirects only true moves: no rule starts from or points at a deleted page", () => {
    const v = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8")) as { redirects: { source: string; destination: string }[] };
    const sample = (x: string) =>
      x.split("?")[0].replace(/:state\b/g, "texas").replace(/:city\b|:loc\b/g, "houston").replace(/:carrier\b/g, "aetna-rehab").replace(/:[a-zA-Z]+\*?/g, "x");
    const bad = v.redirects.filter((r) => isRetired(sample(r.source)) || isRetired(sample(r.destination))).map((r) => `${r.source} -> ${r.destination}`);
    expect(bad).toEqual([]);
  });
});

describe("links on kept pages", () => {
  const kept = new Set(PRERENDERED);

  it("near-me state grids link the page that covers the topic, never a deleted page", () => {
    expect(consolidatedHref("/detox-near-me/texas")).toBe("/treatment-types/detox-programs/texas");
    expect(consolidatedHref("/christian-rehab-near-me/texas")).toBe("/rehab-centers/texas");
    for (const p of ["/detox-near-me/ohio", "/medicaid-rehab-near-me/ohio", "/aetna-rehab-near-me/ohio", "/christian-rehab-near-me/ohio"]) {
      const href = consolidatedHref(p);
      expect(isRetired(href)).toBe(false);
      expect(kept.has(href)).toBe(true);
    }
  });

  it("city links point at existing city hubs only", () => {
    const links = cityHubLinks(topCities, 500);
    expect(links.length).toBeGreaterThan(200);
    expect(links.filter((l) => !kept.has(l.href) || isRetired(l.href))).toEqual([]);
  });
});
