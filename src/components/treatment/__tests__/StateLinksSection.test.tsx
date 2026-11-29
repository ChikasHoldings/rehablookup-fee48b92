import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MapPin } from "lucide-react";
import { StateLinksGroup, StateLinksSection } from "@/components/treatment/StateLinksSection";
import { insurerConfigs } from "@/data/seoInsuranceStateConfig";
import { createRetiredMatcher } from "@/lib/seo/retired.mjs";

const isRetired = createRetiredMatcher();
const hrefs = (el: HTMLElement) => [...el.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");

// Insurer hubs list only the states where the insurer's page exists
// (src/data/insurerFootprints.mjs); a link to a deleted page fails the build.
describe("StateLinksSection", () => {
  it.each(insurerConfigs.map((i) => i.slug))("%s links no deleted state page", (slug) => {
    const { container } = render(
      <MemoryRouter>
        <StateLinksSection title="t" subtitle="s" basePath={`/insurance/${slug}`} />
        <StateLinksGroup title="g" basePath={`/insurance/${slug}`} icon={MapPin} />
      </MemoryRouter>,
    );
    const links = hrefs(container);
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((h) => isRetired(h))).toEqual([]);
  });

  it("keeps every state for an insurer sold everywhere and only its states otherwise", () => {
    const count = (slug: string) =>
      hrefs(render(<MemoryRouter><StateLinksSection title="t" subtitle="s" basePath={`/insurance/${slug}`} /></MemoryRouter>).container).length;
    expect(count("aetna-rehab")).toBeGreaterThanOrEqual(50);
    expect(count("highmark-rehab")).toBe(4);
  });
});
