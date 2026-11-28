/**
 * Regression guard for the "design switches to the SEO shell on reload" bug.
 *
 * CORE INVARIANT: a non-crawler request (any human browser, first load OR
 * refresh, in ANY circumstance) is ALWAYS routed to the SPA — never to a
 * prerendered .html shell. Only crawlers may receive the prerendered HTML.
 *
 * The /center/* and /resources/* handlers previously served the prerendered
 * .html to everyone (no isCrawler gate), which is what made humans see the
 * stripped-down SEO design on reload. This suite locks the invariant across
 * every route family so the bug cannot silently come back.
 */
import { describe, it, expect, vi } from "vitest";

// A prerendered path from every middleware route family. Defined via
// vi.hoisted so the hoisted vi.mock factory and the test body share it. Mock
// the ~2 MB real manifest with this small known set so the test is fast and
// deterministic.
const PRERENDERED = vi.hoisted(() => [
  "/center/test-facility", // facility profile (special handler)
  "/resources/test-article", // article (special handler)
  "/providers/resources/test-guide", // provider article (special handler)
  "/alcohol-rehab-centers", // root SEO hub (general handler)
  "/rehab-centers/california", // state page
  "/rehab-centers/california/los-angeles", // city page
  "/insurance/aetna-rehab", // insurance
  "/treatment-types/detox-programs/california", // treatment-type
  "/detox-centers", // national treatment hub
  "/provider-guides/rehab-marketing-strategies", // provider guide
  "/drug-rehab-near-me", // near-me national
  "/rehab-centers/california/county/los-angeles", // county page
  "/rehab-centers/california/san-bruno", // city page outside the combo city list
  "/rehab-centers/new-york/new-york-city", // city page (…/new-york/new-york 301s to it in vercel.json)
  // Consolidated families (2026-11-28) are prerendered too, but answer with a
  // 301 before any crawler/human branch: see the consolidation suite below.
]);

vi.mock("../../prerender-manifest.js", () => ({ PRERENDERED_PATHS: PRERENDERED }));

import middleware from "../../middleware";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const SAFARI_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const GOOGLEBOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function run(path: string, ua: string): Response {
  const req = new Request(`https://rehablookup.com${path}`, { headers: { "user-agent": ua } });
  return middleware(req) as Response;
}
function rewriteTarget(res: Response): string | null {
  const h = res.headers.get("x-middleware-rewrite");
  return h ? new URL(h).pathname : null;
}

describe("middleware invariant: humans never get the SEO shell", () => {
  describe.each([
    ["desktop Chrome", CHROME_UA],
    ["mobile Safari", SAFARI_IOS_UA],
  ])("human (%s)", (_label, ua) => {
    it.each(PRERENDERED)(
      "is routed to the SPA (not a .html shell) for prerendered %s",
      (path) => {
        const target = rewriteTarget(run(path, ua));
        expect(target).not.toMatch(/\.html$/);
        expect(target).toBe("/");
      },
    );

    it("is routed to the SPA for an UNAPPROVED /center/* slug (SPA renders CenterNotFound)", () => {
      expect(rewriteTarget(run("/center/does-not-exist", ua))).toBe("/");
    });

    it("is routed to the SPA for a non-prerendered dynamic slug", () => {
      expect(rewriteTarget(run("/treatment-types/detox-programs/nowhere-state", ua))).toBe("/");
    });

    it("is routed to the SPA for an arbitrary non-prerendered path", () => {
      expect(rewriteTarget(run("/some/brand-new/page", ua))).toBe("/");
    });
  });

  describe("crawlers still get SEO output (so indexing is preserved)", () => {
    it.each(PRERENDERED)("Googlebot gets the prerendered .html for %s", (path) => {
      expect(rewriteTarget(run(path, GOOGLEBOT_UA))).toBe(`${path}.html`);
    });

    it("Googlebot gets a 404 for an unapproved /center/* slug", () => {
      const res = run("/center/does-not-exist", GOOGLEBOT_UA);
      expect(res.status).toBe(404);
      expect(rewriteTarget(res)).toBeNull();
    });

    it("Googlebot gets a 404 for a non-existent dynamic slug", () => {
      const res = run("/treatment-types/detox-programs/nowhere-state", GOOGLEBOT_UA);
      expect(res.status).toBe(404);
    });

    it("Googlebot gets the SPA shell (/index.html) for a non-prerendered, non-soft path", () => {
      expect(rewriteTarget(run("/some/brand-new/page", GOOGLEBOT_UA))).toBe("/index.html");
    });
  });
});

describe("consolidated template families answer with a 301 for everyone", () => {
  const CASES: Array<[string, string]> = [
    ["/rehab-marketing", "/provider-guides/rehab-marketing-strategies"],
    ["/rehab-marketing/california", "/provider-guides/rehab-marketing-strategies"],
    ["/rehab-marketing/alabama/county/calhoun/dual-diagnosis", "/provider-guides/rehab-marketing-strategies"],
    ["/for-providers-in-texas", "/for-providers"],
    ["/get-more-patients-in-columbus-ohio", "/for-providers"],
    ["/detox-near-me/california", "/treatment-types/detox-programs/california"],
    ["/drug-rehab-near-me/california/los-angeles", "/rehab-centers/california/los-angeles"],
    ["/detox-near-me/california/county/los-angeles", "/rehab-centers/california/county/los-angeles"],
    // A county with no hub falls back to the state hub, never to a missing page.
    ["/detox-near-me/california/county/nowhere", "/rehab-centers/california"],
    ["/insurance/aetna-rehab/california/county/los-angeles", "/insurance/aetna-rehab"],
    ["/rehab-centers/california/county/los-angeles/detox", "/rehab-centers/california/county/los-angeles"],
    ["/detox-centers/california", "/treatment-types/detox-programs/california"],
    ["/alcohol-rehab-in-los-angeles", "/rehab-centers/california/los-angeles"],
    ["/alcohol-rehab-in-los-angeles/", "/rehab-centers/california/los-angeles"],
    // A combo for a city outside topCities still lands on that city's hub.
    ["/luxury-rehab-in-san-bruno", "/rehab-centers/california/san-bruno"],
    // The vercel.json 301 /rehab-centers/new-york/new-york is followed: one hop.
    ["/drug-rehab-near-me/new-york/new-york", "/rehab-centers/new-york/new-york-city"],
    // A city or county hub that does not exist (old profile links) → the state hub.
    ["/rehab-centers/california/lodi", "/rehab-centers/california"],
    ["/rehab-centers/california/county/nowhere", "/rehab-centers/california"],
  ];

  describe.each([
    ["human", CHROME_UA],
    ["Googlebot", GOOGLEBOT_UA],
  ])("%s", (_label, ua) => {
    it.each(CASES)("%s → %s", (from, to) => {
      const res = run(from, ua);
      expect(res.status).toBe(301);
      expect(res.headers.get("location")).toBe(`https://rehablookup.com${to}`);
    });
  });

  it.each([
    "/detox-centers",
    "/drug-rehab-near-me",
    "/rehab-centers/california/los-angeles",
    "/affordable-rehab-in-usa", // content page, not a city combo
    "/alcohol-rehab-in-nowhere", // not a combo city: left to the SPA
  ])("leaves %s alone", (path) => {
    expect(run(path, GOOGLEBOT_UA).status).not.toBe(301);
  });
});
