import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { legacyTreatmentStateTarget, LEGACY_STATE_SUFFIX_REDIRECTS } from "@/lib/seo/legacyTreatmentState.mjs";
import { createRetiredMatcher, STATES } from "@/lib/seo/retired.mjs";
import { DELETED_LOCATION_HUBS } from "@/data/deletedLocationHubs.mjs";
import { PUBLISHED_PROVIDER_RESOURCES } from "@/data/publishedProviderResources.mjs";
import { allArticles, isPublishedResource } from "@/data/providerResourcesData";
// @ts-expect-error -- plain .mjs script helper without types
import { unlinkRetired } from "../../../../scripts/lib/unlink-retired.mjs";

const isRetired = createRetiredMatcher();

// Fixes from the 2026-11-29 production audit (SEO_TECHNICAL_AUDIT_2026-11-29_post-117.md).
describe("legacy treatment x state URLs (finding 1)", () => {
  it("301 to the /treatment-types state page for every state", () => {
    expect(legacyTreatmentStateTarget("/alcohol-rehabilitation-alabama")).toBe("/treatment-types/alcohol-rehabilitation/alabama");
    expect(legacyTreatmentStateTarget("/drug-rehabilitation-texas")).toBe("/treatment-types/drug-addiction/texas");
    expect(legacyTreatmentStateTarget("/inpatient-rehabilitation-new-york/")).toBe("/treatment-types/residential-inpatient/new-york");
    expect(legacyTreatmentStateTarget("/outpatient-rehabilitation-ohio")).toBe("/treatment-types/outpatient-programs/ohio");
    expect(legacyTreatmentStateTarget("/detox-programs-kentucky")).toBe("/treatment-types/detox-programs/kentucky");
    expect(legacyTreatmentStateTarget("/dual-diagnosis-treatment-montana")).toBe("/treatment-types/dual-diagnosis-treatment/montana");
    for (const { prefix } of LEGACY_STATE_SUFFIX_REDIRECTS) {
      for (const s of STATES) expect(legacyTreatmentStateTarget(`${prefix}${s}`), `${prefix}${s}`).toMatch(/^\/treatment-types\/[a-z-]+\/[a-z-]+$/);
    }
  });

  it("leave other paths alone", () => {
    expect(legacyTreatmentStateTarget("/alcohol-rehabilitation-atlantis")).toBeNull();
    expect(legacyTreatmentStateTarget("/treatment-types/alcohol-rehabilitation/alabama")).toBeNull();
    expect(legacyTreatmentStateTarget("/dual-diagnosis-treatment")).toBeNull();
  });
});

describe("unpublished provider guides (finding 2)", () => {
  it("publish only guides that exist", () => {
    const slugs = new Set(allArticles.map((a) => a.slug));
    for (const s of PUBLISHED_PROVIDER_RESOURCES) expect(slugs.has(s), s).toBe(true);
  });

  it("are not routable for crawlers", () => {
    const routes = readFileSync("spa-routes.ts", "utf8");
    const listed = JSON.parse(/PROVIDER_ARTICLE_SLUGS[^=]*=\s*(\[[^\]]*\])/.exec(routes)![1]);
    expect(listed.sort()).toEqual([...PUBLISHED_PROVIDER_RESOURCES].sort());
    for (const a of allArticles) expect(isPublishedResource(a.slug)).toBe(PUBLISHED_PROVIDER_RESOURCES.includes(a.slug));
  });
});

describe("deleted location hubs (finding 3)", () => {
  it("answer 410 and have no HTML file", () => {
    expect(DELETED_LOCATION_HUBS.length).toBe(549);
    for (const p of DELETED_LOCATION_HUBS) {
      expect(isRetired(p), p).toBe(true);
      expect(existsSync(`public${p}.html`), p).toBe(false);
    }
  });

  it("are well-formed hub paths and never a state hub or a kept city", () => {
    for (const p of DELETED_LOCATION_HUBS) expect(p).toMatch(/^\/rehab-centers\/[a-z-]+\/(county\/)?[a-z0-9-]+$/);
    for (const s of STATES) expect(isRetired(`/rehab-centers/${s}`)).toBe(false);
    for (const kept of ["/rehab-centers/texas/houston", "/rehab-centers/new-york/new-york-city", "/rehab-centers/alabama/birmingham"]) {
      expect(isRetired(kept)).toBe(false);
    }
  });

  it("are not in the sitemap", () => {
    const xml = readFileSync("public/sitemap.xml", "utf8");
    for (const p of DELETED_LOCATION_HUBS) expect(xml.includes(`<loc>https://rehablookup.com${p}</loc>`), p).toBe(false);
  });
});

describe("unlinkRetired", () => {
  const retired = (p: string) => p === "/gone" || p === "/gone2";
  it("drops list items that only link a deleted page and unwraps other links", () => {
    const html = '<ul><li><a href="/kept">Kept</a></li><li><a href="/gone">Gone</a></li></ul><p>See <a class="x" href="/gone2?q=1">this</a>.</p>';
    const { html: out, removed } = unlinkRetired(html, retired);
    expect(out).toBe('<ul><li><a href="/kept">Kept</a></li></ul><p>See this.</p>');
    expect(removed).toBe(2);
  });

  it("keeps a list item that also links a kept page", () => {
    const html = '<li><a href="/gone">A</a> and <a href="/kept">B</a></li>';
    expect(unlinkRetired(html, retired).html).toBe('<li>A and <a href="/kept">B</a></li>');
  });

  it("leaves pages without deleted links untouched", () => {
    const html = '<a href="/kept">k</a><a href="https://example.com/gone">x</a>';
    expect(unlinkRetired(html, retired)).toEqual({ html, removed: 0 });
  });
});
