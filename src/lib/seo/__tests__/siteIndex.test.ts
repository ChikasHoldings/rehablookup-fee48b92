import { describe, expect, it } from "vitest";
// @ts-expect-error -- plain .mjs build script without types
import { buildSiteIndex, sectionOf, titleFor } from "../../../../scripts/generate-site-index.mjs";

describe("site index (HTML sitemap)", () => {
  it("groups pages by section", () => {
    expect(sectionOf("/rehab-centers/texas")).toBe("Find treatment by state");
    expect(sectionOf("/rehab-centers/texas/houston")).toBe("Cities");
    expect(sectionOf("/rehab-centers/texas/county/harris")).toBe("Counties");
    expect(sectionOf("/best-rehab-centers-in-texas")).toBe("Best rehab centers by state");
    expect(sectionOf("/insurance/aetna-rehab/texas")).toBe("Insurance by state");
    expect(sectionOf("/drug-rehab-near-me")).toBe("Treatment near me");
    expect(sectionOf("/12-step-facilitation-therapy")).toBe("Guides and other pages");
  });

  it("uses the page title without the site suffix, else the slug", () => {
    expect(titleFor("/a", () => "<title>Detox in Ohio | RehabLookup</title>")).toBe("Detox in Ohio");
    expect(titleFor("/foo-bar", () => null)).toBe("Foo Bar");
  });

  it("links every page except home, facility profiles and itself", () => {
    const html = buildSiteIndex(
      ["/", "/site-index", "/center/x-1", "/rehab-centers/ohio", "/drug-rehab-near-me", "/rehab-centers/ohio"],
      () => null,
    );
    expect(html).toContain('href="/rehab-centers/ohio"');
    expect(html).toContain('href="/drug-rehab-near-me"');
    expect(html).not.toContain('href="/center/x-1"');
    expect(html.match(/href="\/rehab-centers\/ohio"/g)).toHaveLength(1);
    expect(html).toContain('<link rel="canonical" href="https://rehablookup.com/site-index">');
  });
});
