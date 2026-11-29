import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { stateCountyData, getCountyBySlug } from "@/data/countySeoData";
import { COUNTY_SLUG_ALIASES } from "@/data/countySlugAliases.mjs";
// @ts-expect-error -- plain .mjs script without types
import { countyAliases } from "../../../../scripts/generate-county-aliases.mjs";

describe("county slug aliases", () => {
  it("matches the county data (regenerate with scripts/generate-county-aliases.mjs)", () => {
    expect(COUNTY_SLUG_ALIASES).toEqual(countyAliases(stateCountyData));
  });

  it("each alias resolves to the same county as its canonical slug", () => {
    for (const [key, canonical] of Object.entries(COUNTY_SLUG_ALIASES)) {
      const [state, alias] = key.split("/");
      expect(getCountyBySlug(state, alias)?.slug).toBe(canonical);
      expect(alias).not.toBe(canonical);
    }
  });

  it("no alias is published as its own page", () => {
    for (const key of Object.keys(COUNTY_SLUG_ALIASES)) {
      const [state, alias] = key.split("/");
      expect(existsSync(`public/rehab-centers/${state}/county/${alias}.html`)).toBe(false);
    }
  });
});
