import { describe, expect, it } from "vitest";
import { facilityTitle, fitTitle, MAX_TITLE } from "@/lib/seo/pageTitle";

describe("fitTitle", () => {
  it("adds the site name when it fits", () => {
    expect(fitTitle("Detox Timeline: What to Expect")).toBe("Detox Timeline: What to Expect | RehabLookup");
  });

  it("drops trailing filler before dropping the site name", () => {
    expect(fitTitle("Drug & Alcohol Rehab Centers in Birmingham, AL | Find Treatment")).toBe(
      "Drug & Alcohol Rehab Centers in Birmingham, AL | RehabLookup",
    );
    expect(fitTitle("Aetna Rehab Coverage in Alabama — Find In-Network Treatment | RehabLookup")).toBe(
      "Aetna Rehab Coverage in Alabama | RehabLookup",
    );
  });

  it("drops the site name when the title alone fits", () => {
    expect(fitTitle("Addiction Treatment Center Marketing: The Complete 2026 Guide")).toBe(
      "Addiction Treatment Center Marketing: The Complete 2026 Guide",
    );
  });

  it("never returns more than the maximum", () => {
    const t = fitTitle("A very long title without any separators that goes on and on about rehab options in many places");
    expect(t.length).toBeLessThanOrEqual(MAX_TITLE);
    expect(t.endsWith("…")).toBe(true);
  });

  it("leaves the bare site name alone", () => {
    expect(fitTitle("RehabLookup")).toBe("RehabLookup");
  });
});

describe("facilityTitle", () => {
  it("keeps the location and shortens the name", () => {
    const t = facilityTitle(
      "Lancaster County Commission on Alcohol and Drug Abuse DBA Counseling Services of Lancaster (Lccada )",
      "Lancaster",
      "SC",
    );
    expect(t.length).toBeLessThanOrEqual(MAX_TITLE);
    expect(t.endsWith("– Lancaster, SC")).toBe(true);
  });

  it("uses the site name when there is room", () => {
    expect(facilityTitle("Haven House", "Houston", "TX")).toBe("Haven House – Houston, TX | RehabLookup");
  });
});

import { fitDescription } from "../pageTitle";
describe("fitDescription", () => {
  it("keeps short descriptions and trims long ones at a word", () => {
    expect(fitDescription("Short text.")).toBe("Short text.");
    const long = "word ".repeat(60).trim();
    const out = fitDescription(long);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/wor…$/);
  });
});
