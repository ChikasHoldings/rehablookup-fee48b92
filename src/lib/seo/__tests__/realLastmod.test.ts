import { describe, expect, it } from "vitest";
// @ts-expect-error -- plain .mjs script without types
import { ARTICLE_PATH, contentHash, contentText, decideLastmod, jsonLdDateModified } from "../../../../scripts/apply-real-lastmod.mjs";

const page = (main: string, extra = "") => `<html><head>${extra}<script>var t=Date.now()</script></head><body><header>Nav</header><main>${main}</main><footer>© 2026</footer></body></html>`;

describe("real sitemap lastmod", () => {
  it("hashes the main content only, ignoring scripts, chrome and dates", () => {
    const a = page("<h1>Rehab in Ohio</h1><p>Updated November 29, 2026. 12 programs.</p>");
    const b = page("<h1>Rehab in Ohio</h1><p>Updated November 30, 2026. 12 programs.</p>").replace("Nav", "Other nav");
    expect(contentHash(a)).toBe(contentHash(b));
    expect(contentHash(a)).not.toBe(contentHash(page("<h1>Rehab in Ohio</h1><p>13 programs.</p>")));
    expect(contentText(a)).not.toContain("Date.now");
  });

  it("keeps the previous date when the content is unchanged, else uses today", () => {
    expect(decideLastmod({ hash: "aa", modified: null }, { h: "aa", d: "2026-11-01" }, "2026-11-30")).toBe("2026-11-01");
    expect(decideLastmod({ hash: "bb", modified: null }, { h: "aa", d: "2026-11-01" }, "2026-11-30")).toBe("2026-11-30");
    expect(decideLastmod({ hash: "bb", modified: null }, undefined, "2026-11-30")).toBe("2026-11-30");
    // A ledger date in the future is never trusted.
    expect(decideLastmod({ hash: "aa", modified: null }, { h: "aa", d: "2027-01-01" }, "2026-11-30")).toBe("2026-11-30");
  });

  it("uses the page's own dateModified when it has one", () => {
    const html = page("<p>x</p>", '<script type="application/ld+json">{"@type":"Article","dateModified":"2026-10-02T10:00:00Z"}</script>');
    expect(jsonLdDateModified(html)).toBe("2026-10-02");
    expect(decideLastmod({ hash: "zz", modified: "2026-10-02" }, { h: "aa", d: "2026-11-01" }, "2026-11-30")).toBe("2026-10-02");
  });

  it("trusts dateModified only on database articles, not template constants", () => {
    expect(ARTICLE_PATH.test("/resources/is-rehab-confidential")).toBe(true);
    expect(ARTICLE_PATH.test("/what-is-detox")).toBe(false);
    expect(ARTICLE_PATH.test("/rehab-centers/alabama/articles/cost-of-rehab-in-alabama")).toBe(false);
    expect(ARTICLE_PATH.test("/resources")).toBe(false);
  });

  it("ignores navigation links and sidebars, but not a listing that changes", () => {
    const card = (name: string) => `<article><h3>${name}</h3><p>Outpatient, accepts Medicaid</p><a href="/center/x">View Profile</a></article>`;
    const a = page(`<h1>Rehab in Sheridan</h1>${card("Volunteers of America")}<a href="/rehab-centers/wyoming/cheyenne">Cheyenne 2 centers</a><aside><h3>Further Reading</h3><a href="/resources/a">A</a></aside>`);
    const b = page(`<h1>Rehab in Sheridan</h1>${card("Volunteers of America")}<a href="/rehab-centers/wyoming/casper">Casper 1 center</a>`);
    expect(contentHash(a)).toBe(contentHash(b));
    expect(contentHash(a)).not.toBe(contentHash(page(`<h1>Rehab in Sheridan</h1>${card("Another Program")}`)));
  });
});
