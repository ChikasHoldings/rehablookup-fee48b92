import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";
import { DELETED_PROVIDER_GUIDES } from "@/data/deletedProviderGuides.mjs";

describe("deleted provider guides", () => {
  const retired = createRetiredMatcher();

  it("answer 410 (retired) for every deleted slug, with or without a trailing slash", () => {
    for (const slug of DELETED_PROVIDER_GUIDES) {
      expect(retired(`/provider-guides/${slug}`)).toBe(true);
      expect(retired(`/provider-guides/${slug}/`)).toBe(true);
    }
  });

  it("keep the guide kept for each topic", () => {
    for (const keep of [
      "rehab-marketing-strategies",
      "addiction-treatment-lead-generation",
      "rehab-admissions-growth",
      "legitscript-certification-rehab",
      "state-licensing-requirements-rehab-center",
      "rehab-revenue-cycle-management",
    ]) {
      expect(retired(`/provider-guides/${keep}`)).toBe(false);
    }
    expect(retired("/provider-guides")).toBe(false);
  });

  it("have no HTML file left in public/ (the build serves 410 instead)", () => {
    const files = new Set(readdirSync("public/provider-guides").map((f) => f.replace(/\.html$/, "")));
    expect(DELETED_PROVIDER_GUIDES.filter((s) => files.has(s))).toEqual([]);
  });

  it("is a list of unique slugs", () => {
    expect(new Set(DELETED_PROVIDER_GUIDES).size).toBe(DELETED_PROVIDER_GUIDES.length);
    for (const s of DELETED_PROVIDER_GUIDES) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});
