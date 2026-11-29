import { describe, expect, it } from "vitest";
// @ts-expect-error - plain .mjs build script without types
import { buildLlmsFull, insuranceLabel } from "../../../../scripts/generate-llms-full.mjs";

describe("llms-full.txt", () => {
  const states = [
    { name: "Texas", slug: "texas" },
    { name: "Wyoming", slug: "wyoming" },
  ];
  const live = new Set([
    "/rehab-centers/texas",
    "/treatment-types/detox-programs/texas",
    "/treatment-types/medication-assisted-treatment/texas",
    "/insurance/aetna-rehab",
    "/resources/detox-timeline",
  ]);
  const text: string = buildLlmsFull({
    summary: "# RehabLookup\n\n> summary",
    states,
    articles: [
      { slug: "detox-timeline", title: "Detox Timeline" },
      { slug: "unpublished-or-missing", title: "Not in the sitemap" },
    ],
    live,
  });

  it("starts with the llms.txt summary", () => {
    expect(text.startsWith("# RehabLookup")).toBe(true);
  });

  it("links only pages that are in the sitemap", () => {
    const links = [...text.matchAll(/\]\(https:\/\/rehablookup\.com([^)]*)\)/g)].map((m) => m[1]);
    expect(links.length).toBe(5);
    for (const p of links) expect(live.has(p)).toBe(true);
    expect(text).not.toContain("wyoming");
    expect(text).not.toContain("unpublished-or-missing");
  });

  it("includes the state MAT page and readable insurance labels", () => {
    expect(text).toContain("[Medication-assisted treatment (MAT) in Texas](https://rehablookup.com/treatment-types/medication-assisted-treatment/texas)");
    expect(insuranceLabel("aetna-rehab")).toBe("Aetna coverage for addiction treatment");
    expect(insuranceLabel("bcbs-treatment")).toBe("BCBS coverage for addiction treatment");
  });
});
