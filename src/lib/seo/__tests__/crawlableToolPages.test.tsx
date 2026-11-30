import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CompareGuide, COMPARE_FAQS } from "@/components/compare/CompareGuide";

// 2026-11-30: pages linked from every header/footer or byline must be real,
// crawlable pages (they served crawlers the empty app shell).
describe("crawlable header/footer pages", () => {
  const extras = readFileSync("public/sitemap-extras.xml", "utf8");
  const robots = readFileSync("public/robots.txt", "utf8");

  it.each(["/compare", "/search-results", "/how-we-make-money", "/authors", "/authors/medical-review-team", "/authors/rehablookup-editorial", "/authors/recovery-contributor-team"])(
    "%s is in the sitemap",
    (p) => expect(extras).toContain(`<loc>https://rehablookup.com${p}</loc>`),
  );

  it("robots.txt does not block /authors (a bare 'Disallow: /auth' prefix did)", () => {
    expect(robots).not.toMatch(/^Disallow: \/auth\s*$/m);
    expect(robots).toMatch(/^Disallow: \/auth\/$/m);
  });

  it("/compare is indexable and carries the comparison guide", () => {
    const page = readFileSync("src/pages/Comparison.tsx", "utf8");
    expect(page).not.toMatch(/^\s+noindex\s*$/m);
    expect(page).toContain("<CompareGuide />");
    const { container } = render(<MemoryRouter><CompareGuide /></MemoryRouter>);
    expect(container.textContent!.split(/\s+/).filter(Boolean).length).toBeGreaterThan(600);
    expect(COMPARE_FAQS.length).toBeGreaterThanOrEqual(3);
  });
});
