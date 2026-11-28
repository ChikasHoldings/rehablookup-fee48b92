import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SmartInternalLinks } from "@/components/seo/SmartInternalLinks";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";
import { topCities } from "@/data/seoPageConfig";

// The full matcher, city combos included (the SPA one leaves combos to SmartCatchAll).
const isRetiredPath = createRetiredMatcher({
  comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
});

// Kept pages never link to deleted pages (410 since 2026-11-28).
describe("SmartInternalLinks", () => {
  it.each([
    { pageType: "city", stateSlug: "texas", stateName: "Texas", citySlug: "houston" },
    { pageType: "state", stateSlug: "texas", stateName: "Texas" },
    { pageType: "county", stateSlug: "texas", stateName: "Texas", countySlug: "harris" },
    { pageType: "state-treatment", stateSlug: "texas", stateName: "Texas", treatmentSlug: "detox-programs" },
    { pageType: "city-treatment", stateSlug: "texas", stateName: "Texas", citySlug: "houston", treatmentSlug: "alcohol-rehab" },
  ] as const)("$pageType links no deleted page", (props) => {
    const { container } = render(
      <MemoryRouter>
        <SmartInternalLinks {...props} />
      </MemoryRouter>,
    );
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.filter((h) => isRetiredPath(h))).toEqual([]);
  });

  it("still links the kept pages around a city", () => {
    const { container } = render(
      <MemoryRouter>
        <SmartInternalLinks pageType="city" stateSlug="texas" stateName="Texas" citySlug="houston" />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll("a").length).toBeGreaterThan(0);
  });
});
