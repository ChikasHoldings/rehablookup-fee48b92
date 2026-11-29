import { describe, expect, it } from "vitest";
// @ts-expect-error -- plain .mjs build helper without types
import { dedupeJsonLd, jsonLdTypeCounts } from "../../../../scripts/lib/dedupe-jsonld.mjs";

const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const faq = (...qs: string[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: qs.map((q) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: "a" } })),
});
const crumbs = (n: number) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: Array.from({ length: n }, (_, i) => ({ "@type": "ListItem", position: i + 1, name: `c${i}` })),
});

describe("dedupeJsonLd", () => {
  it("merges FAQPage nodes into one with each question once", () => {
    const html = `<head>${ld(faq("A?", "B?"))}${ld(faq("b?", "C?"))}</head>`;
    const out = dedupeJsonLd(html);
    expect(jsonLdTypeCounts(out).FAQPage).toBe(1);
    const node = JSON.parse(/<script[^>]*>([\s\S]*?)<\/script>/.exec(out)![1]);
    expect(node.mainEntity.map((q: { name: string }) => q.name)).toEqual(["A?", "B?", "C?"]);
  });

  it("keeps the longest breadcrumb and the first of singleton types", () => {
    const page = { "@context": "https://schema.org", "@type": "MedicalWebPage", name: "x" };
    const html = `${ld(crumbs(2))}${ld([page, crumbs(4)])}${ld(page)}`;
    const out = dedupeJsonLd(html);
    const c = jsonLdTypeCounts(out);
    expect(c.BreadcrumbList).toBe(1);
    expect(c.MedicalWebPage).toBe(1);
    expect(out).toContain('"c3"');
  });

  it("leaves pages without duplicates and unparsable blocks unchanged", () => {
    const html = `${ld(faq("A?"))}${ld(crumbs(2))}<script type="application/ld+json">{bad</script>`;
    expect(dedupeJsonLd(html)).toBe(html);
  });

  it("keeps different articles, drops a repeated one", () => {
    const a = (h: string) => ({ "@context": "https://schema.org", "@type": "Article", headline: h });
    const out = dedupeJsonLd(`${ld(a("One"))}${ld(a("One"))}${ld(a("Two"))}`);
    expect(jsonLdTypeCounts(out).Article).toBe(2);
  });
});

describe("dedupeJsonLd replacement safety", () => {
  it("keeps $ sequences in answers intact", () => {
    const f = (t: string) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: t, acceptedAnswer: { "@type": "Answer", text: "Costs $&$1 to $' $5,000" } }] });
    const out = dedupeJsonLd(`${ld(f("A?"))}${ld(f("B?"))}`);
    expect(out).toContain("Costs $&$1 to $' $5,000");
  });
});
