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
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";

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
  // Deleted families (2026-11-28) have no prerendered page and answer 410
  // before any crawler/human branch: see the last suite below.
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

    it("Googlebot gets the SPA shell (/index.html) for a non-prerendered app route", () => {
      // A route the app renders but the build does not prerender. (A path the app
      // has no route for is a 404 since 2026-11-29; see the suite below.)
      expect(rewriteTarget(run("/compare", GOOGLEBOT_UA))).toBe("/index.html");
    });
  });
});

describe("deleted pages answer 410 Gone for everyone (no redirect)", () => {
  const DELETED = [
    "/rehab-marketing",
    "/rehab-marketing/california",
    "/rehab-marketing/alabama/county/calhoun/dual-diagnosis",
    "/for-providers-in-texas",
    "/get-more-patients-in-columbus-ohio",
    "/detox-near-me/california",
    "/drug-rehab-near-me/california/los-angeles",
    "/detox-near-me/california/county/los-angeles",
    "/insurance/aetna-rehab/california/county/los-angeles",
    "/rehab-centers/california/county/los-angeles/detox",
    "/alcohol-rehab-in-los-angeles",
    "/alcohol-rehab-in-los-angeles/",
    "/treatment-types/outpatient-programs/california/los-angeles",
    "/treatment-types/detox-programs/california/bakersfield",
    "/treatment-types/faith-based-rehab/california",
    "/detox/california/los-angeles",
    "/resources/best-rehab-aetna-2026",
    "/rehab-score",
  ];

  describe.each([
    ["human", CHROME_UA],
    ["Googlebot", GOOGLEBOT_UA],
  ])("%s", (_label, ua) => {
    it.each(DELETED)("%s → 410", (path) => {
      const res = run(path, ua);
      expect(res.status).toBe(410);
      expect(res.headers.get("location")).toBeNull();
    });
  });

  it.each([
    "/detox-centers",
    "/drug-rehab-near-me",
    "/rehab-centers/california/los-angeles",
    "/treatment-types/detox-programs/california",
    "/affordable-rehab-in-usa", // content page, not a city combo
    "/rehab-centers/california/lodi", // no hub: an ordinary not-found, never a redirect
  ])("does not delete or redirect %s", (path) => {
    for (const ua of [CHROME_UA, GOOGLEBOT_UA]) {
      const res = run(path, ua);
      expect(res.status).not.toBe(410);
      expect(res.status).not.toBe(301);
    }
  });
});

describe("crawler: a URL the app cannot render is a 404, not a soft-404 shell", () => {
  it.each(["/this-page-does-not-exist-xyz", "/mat-programs/texas", "/rehab-in-nowhere-at-all"])("%s → 404 noindex for Googlebot", (path) => {
    const res = run(path, GOOGLEBOT_UA);
    expect(res.status).toBe(404);
    expect(res.headers.get("x-robots-tag")).toMatch(/noindex/);
  });

  it.each(["/compare", "/search-results", "/login"])(
    "%s (an app route, not prerendered) still gets the SPA shell for Googlebot",
    (path) => {
      const res = run(path, GOOGLEBOT_UA);
      expect(res.status).not.toBe(404);
      expect(rewriteTarget(res)).toBe("/index.html");
    },
  );

  it("legacy /{type}-{state} URLs 301 to the /treatment-types state page for every client", () => {
    for (const ua of [GOOGLEBOT_UA, CHROME_UA]) {
      const res = run("/detox-programs-texas", ua);
      expect(res.status).toBe(301);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/treatment-types/detox-programs/texas");
    }
  });

  it("humans still get the SPA for an unknown URL (the app renders its not-found page)", () => {
    expect(rewriteTarget(run("/this-page-does-not-exist-xyz", CHROME_UA))).toBe("/");
  });
});

describe("crawler: an article slug with no article is a 404, not a soft-404 shell", () => {
  const ENV = { VITE_SUPABASE_URL: "https://db.example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "public-key" };
  const runAsync = (path: string, ua = GOOGLEBOT_UA) => Promise.resolve(middleware(new Request(`https://rehablookup.com${path}`, { headers: { "user-agent": ua } })));
  function stubDb(published: string[] | "down") {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (published === "down") throw new Error("network");
      const slug = /slug=eq\.([^&]+)/.exec(String(input))?.[1] ?? "";
      return new Response(JSON.stringify(published.includes(slug) ? [{ slug }] : []), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }
  beforeEach(() => Object.assign(process.env, ENV));
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const k of Object.keys(ENV)) delete process.env[k];
  });

  it("a published article not yet prerendered gets the SPA shell", async () => {
    const fetchMock = stubDb(["published-yesterday"]);
    const res = await runAsync("/resources/published-yesterday");
    expect(res.status).not.toBe(404);
    expect(rewriteTarget(res)).toBe("/index.html");
    expect(String(fetchMock.mock.calls[0][0])).toContain("status=eq.published");
  });

  it("a slug with no published article is a 404 noindex", async () => {
    stubDb(["something-else"]);
    const res = await runAsync("/resources/no-such-article");
    expect(res.status).toBe(404);
    expect(res.headers.get("x-robots-tag")).toMatch(/noindex/);
  });

  it("when the database cannot answer, the shell is served (never a false 404)", async () => {
    stubDb("down");
    const res = await runAsync("/resources/maybe-an-article");
    expect(res.status).not.toBe(404);
    expect(rewriteTarget(res)).toBe("/index.html");
  });

  it("prerendered articles never hit the database", async () => {
    const fetchMock = stubDb([]);
    const res = await runAsync("/resources/test-article");
    expect(rewriteTarget(res)).toBe("/resources/test-article.html");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("provider guides: unpublished and unknown slugs are a 404 (src/data/publishedProviderResources.mjs)", async () => {
    stubDb([]);
    expect((await runAsync("/providers/resources/seo-for-rehab-centers")).status).toBe(404);
    expect((await runAsync("/providers/resources/no-such-guide")).status).toBe(404);
  });

  it("humans always get the SPA, without a database lookup", async () => {
    const fetchMock = stubDb([]);
    expect(rewriteTarget(await runAsync("/resources/no-such-article", CHROME_UA))).toBe("/");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
