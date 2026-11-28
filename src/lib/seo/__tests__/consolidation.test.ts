import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createCityHubIndex, createConsolidator } from "@/lib/seo/consolidation.mjs";
import { consolidatedHref } from "@/lib/seo/consolidatedLinks";
import { cityHubLinks } from "@/lib/seo/locationHubs";
import { topCities } from "@/data/seoPageConfig";
import { PRERENDERED_REDIRECTS } from "../../../../prerender-redirects";

// The real build list of prerendered pages: what the middleware checks targets against.
const manifestSrc = readFileSync(path.resolve(__dirname, "../../../../prerender-manifest.ts"), "utf8");
const PRERENDERED = new Set<string>(
  JSON.parse(manifestSrc.slice(manifestSrc.indexOf("= [") + 2, manifestSrc.lastIndexOf("]") + 1)),
);
// Same target rules as middleware.ts: a page vercel.json redirects is never a
// target; a literal rule is followed to its destination.
const REDIRECTS: Readonly<Record<string, string | null>> = PRERENDERED_REDIRECTS;
const isLandingPage = (p: string) => PRERENDERED.has(p) && !Object.prototype.hasOwnProperty.call(REDIRECTS, p);
const followRedirect = (p: string) => (Object.prototype.hasOwnProperty.call(REDIRECTS, p) ? REDIRECTS[p] ?? p : p);
const consolidator = createConsolidator({
  exists: isLandingPage,
  alias: followRedirect,
  comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
  cityHubFor: createCityHubIndex([...PRERENDERED].filter(isLandingPage)),
});

describe("consolidation (301) of thin template families", () => {
  it("sends every consolidated page to an existing page that is not itself consolidated", () => {
    const bad: string[] = [];
    let consolidated = 0;
    for (const p of PRERENDERED) {
      const t = consolidator.target(p);
      if (!t) continue;
      consolidated++;
      const ok =
        (isLandingPage(t) || t === "/for-providers" || t === "/locations" || t === "/insurance") &&
        !consolidator.matches(t) &&
        !Object.prototype.hasOwnProperty.call(REDIRECTS, t);
      if (!ok && bad.length < 10) bad.push(`${p} -> ${t}`);
    }
    expect(bad).toEqual([]);
    expect(consolidated).toBeGreaterThan(30000);
  });

  it("never touches a kept family", () => {
    const kept = [...PRERENDERED].filter(
      (p) =>
        /^\/rehab-centers\/[a-z-]+(\/[a-z0-9-]+)?$/.test(p) || // state + city hubs
        /^\/rehab-centers\/[a-z-]+\/county\/[a-z0-9-]+$/.test(p) || // county hubs
        /^\/rehab-centers\/[a-z-]+\/articles\//.test(p) ||
        p.startsWith("/treatment-types/") ||
        /^\/insurance\/[a-z0-9-]+(\/[a-z-]+)?$/.test(p) || // carrier + carrier × state
        p.startsWith("/provider-guides/") ||
        p.startsWith("/resources/") ||
        /^\/[a-z0-9-]+-near-me$/.test(p) || // near-me national
        /^\/best-rehab-centers-in-[a-z-]+$/.test(p) ||
        /-in-usa/.test(p),
    );
    expect(kept.length).toBeGreaterThan(3000);
    expect(kept.filter((p) => consolidator.matches(p))).toEqual([]);
  });

  it.each([
    ["/rehab-marketing/california", "/provider-guides/rehab-marketing-strategies"],
    ["/list-your-facility-in-denver-colorado", "/for-providers"],
    ["/detox-near-me/texas", "/treatment-types/detox-programs/texas"],
    ["/medicaid-rehab-near-me/ohio", "/insurance/medicaid-rehab/ohio"],
    ["/christian-rehab-near-me/ohio", "/rehab-centers/ohio"],
    ["/detox-near-me/texas/county/harris", "/rehab-centers/texas/county/harris"],
    ["/drug-rehab-near-me/texas/houston", "/rehab-centers/texas/houston"],
    ["/insurance/cigna-rehab/texas/county/harris", "/insurance/cigna-rehab/texas"],
    ["/insurance/cigna-rehab/texas/houston", "/insurance/cigna-rehab/texas"],
    ["/rehab-centers/texas/county/harris/detox", "/rehab-centers/texas/county/harris"],
    ["/heroin-addiction-treatment/ohio", "/treatment-types/drug-addiction/ohio"],
    ["/teen-rehab-programs/ohio", "/rehab-centers/ohio"],
    ["/iop-in-houston", "/rehab-centers/texas/houston"],
    ["/suboxone-clinic-in-houston", "/rehab-centers/texas/houston"],
    // Outside topCities: the city's own hub (old static city pages linked these).
    ["/alcohol-rehab-in-san-bruno", "/rehab-centers/california/san-bruno"],
    // /rehab-centers/new-york/new-york is itself a 301: follow it, no chain.
    ["/drug-rehab-near-me/new-york/new-york", "/rehab-centers/new-york/new-york-city"],
  ])("%s → %s", (from, to) => {
    expect(consolidator.target(from)).toBe(to);
  });

  it.each([
    ["/rehab-centers/california/lodi", "/rehab-centers/california"],
    ["/rehab-centers/missouri/saint-charles", "/rehab-centers/missouri/st-charles"],
    ["/rehab-centers/florida/saint-petersburg", "/rehab-centers/florida/st-petersburg"],
    ["/rehab-centers/texas/county/nowhere", "/rehab-centers/texas"],
  ])("missing hub %s → %s", (from, to) => {
    expect(consolidator.nearestHub(from)).toBe(to);
  });

  it("never redirects a hub that exists", () => {
    const hubs = [...PRERENDERED].filter((p) => /^\/rehab-centers\/[a-z-]+\/(county\/)?[a-z0-9-]+$/.test(p) && isLandingPage(p));
    expect(hubs.length).toBeGreaterThan(1500);
    expect(hubs.filter((p) => consolidator.nearestHub(p) !== null)).toEqual([]);
  });

  it("leaves content pages that look like combos alone", () => {
    for (const p of ["/affordable-rehab-in-usa", "/can-foreigners-go-to-rehab-in-usa", "/best-rehab-centers-in-texas"]) {
      expect(consolidator.target(p)).toBeNull();
    }
  });
});

describe("internal links on kept pages", () => {
  it("near-me state grids link the consolidation target directly", () => {
    expect(consolidatedHref("/detox-near-me/texas")).toBe("/treatment-types/detox-programs/texas");
    expect(consolidatedHref("/christian-rehab-near-me/texas")).toBe("/rehab-centers/texas");
    expect(consolidatedHref("/rehab-centers/texas")).toBe("/rehab-centers/texas");
  });

  it("city links point at existing city hubs only", () => {
    const links = cityHubLinks(topCities, 500);
    expect(links.length).toBeGreaterThan(200);
    expect(links.filter((l) => !PRERENDERED.has(l.href))).toEqual([]);
  });
});
