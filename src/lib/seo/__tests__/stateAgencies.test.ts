import { describe, expect, it } from "vitest";
import { statesData } from "@/data/locationSeoData";
import { formatPhone, stateAgency } from "@/lib/seo/stateAgencies";
// @ts-expect-error - plain .mjs build script without types
import { injectStateResources, stateResourcesHtml, START, END } from "../../../../scripts/inject-state-resources.mjs";

describe("state agencies (SAMHSA State Agencies directory)", () => {
  it("has a named agency with a website for every state the site covers", () => {
    const missing = statesData.filter((s) => !stateAgency(s.name)?.name || !stateAgency(s.name)?.url?.startsWith("http")).map((s) => s.name);
    expect(missing).toEqual([]);
  });

  it("formats phone numbers and tel: links", () => {
    expect(formatPhone("(512)-424-6500")).toEqual({ label: "(512) 424-6500", tel: "+15124246500" });
  });
});

describe("prerendered state resources block", () => {
  it("names the agency, the place and the source", () => {
    const html = stateResourcesHtml("Texas", "Houston") as string;
    expect(html).toContain("Help from the state of Texas");
    expect(html).toContain("For Houston, the state agency");
    expect(html).toContain(stateAgency("Texas")!.name);
    expect(html).toContain("https://findtreatment.gov/state-agencies");
    expect(html).toContain('href="tel:988"');
  });

  it("is idempotent and lands before the related-pages nav", () => {
    const page = '<main><h1>x</h1><nav aria-label="Related pages"><h2>Related</h2></nav></main>';
    const once = injectStateResources(page, "<section>A</section>");
    const twice = injectStateResources(once, "<section>B</section>");
    expect(twice.split(START).length - 1).toBe(1);
    expect(twice).toContain("<section>B</section>");
    expect(twice.indexOf(END)).toBeLessThan(twice.indexOf('<nav aria-label="Related pages">'));
  });
});
