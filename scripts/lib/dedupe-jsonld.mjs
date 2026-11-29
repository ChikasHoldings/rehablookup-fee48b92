/**
 * Merge duplicate JSON-LD nodes in a rendered page.
 *
 * The SPA's SEO component and page-level components each emit structured
 * data, so a crawler snapshot could carry two FAQPage nodes (Search Console:
 * "Duplicate field FAQPage", an error that drops the rich result), two
 * BreadcrumbLists, or up to four MedicalWebPage nodes (2026-11-29 audit:
 * about 1,590 pages with duplicate FAQPage).
 *
 *   FAQPage         one node; questions from every node, each question once.
 *   BreadcrumbList  the node with the most items.
 *   WebSite, Organization, MedicalWebPage, WebPage, CollectionPage
 *                   the first node of each type.
 *   Article         duplicates with the same headline (or no headline).
 *
 * Blocks that do not parse are left untouched. Pure: string in, string out.
 */

const LD_BLOCK = /<script\b([^>]*)type=["']application\/ld\+json["']([^>]*)>([\s\S]*?)<\/script>/gi;
const SINGLETON = new Set(["WebSite", "Organization", "MedicalWebPage", "WebPage", "CollectionPage"]);

const typesOf = (node) => {
  const t = node && typeof node === "object" ? node["@type"] : null;
  return Array.isArray(t) ? t : t ? [t] : [];
};
const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** Top-level nodes of a parsed block, and a function to rebuild it from kept nodes. */
function explode(parsed) {
  if (Array.isArray(parsed)) return { nodes: parsed, rebuild: (kept) => kept };
  if (parsed && Array.isArray(parsed["@graph"])) {
    return { nodes: parsed["@graph"], rebuild: (kept) => ({ ...parsed, "@graph": kept }) };
  }
  return { nodes: [parsed], rebuild: (kept) => kept[0] };
}

export function dedupeJsonLd(html) {
  const blocks = [];
  for (const m of html.matchAll(LD_BLOCK)) {
    let parsed;
    try {
      parsed = JSON.parse(m[3]);
    } catch {
      continue;
    }
    const { nodes, rebuild } = explode(parsed);
    // Nodes nested in an array/@graph lose a top-level @context; keep it.
    const ctx = !Array.isArray(parsed) && parsed?.["@context"];
    blocks.push({ full: m[0], attrs: `${m[1]}type="application/ld+json"${m[2]}`, nodes, rebuild, ctx, keep: nodes.map(() => true) });
  }
  if (blocks.length < 2 && !(blocks[0]?.nodes.length > 1)) return html;

  const all = blocks.flatMap((b, bi) => b.nodes.map((node, ni) => ({ node, bi, ni })));
  const drop = ({ bi, ni }) => (blocks[bi].keep[ni] = false);

  // FAQPage: merge into the first.
  const faqs = all.filter((e) => typesOf(e.node).includes("FAQPage"));
  if (faqs.length > 1) {
    const [first, ...rest] = faqs;
    const seen = new Set();
    const merged = [];
    for (const { node } of faqs) {
      for (const q of [].concat(node.mainEntity ?? [])) {
        const key = norm(q?.name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(q);
      }
    }
    first.node.mainEntity = merged;
    blocks[first.bi].dirty = true;
    rest.forEach(drop);
  }

  // BreadcrumbList: keep the longest.
  const crumbs = all.filter((e) => typesOf(e.node).includes("BreadcrumbList"));
  if (crumbs.length > 1) {
    const len = (e) => [].concat(e.node.itemListElement ?? []).length;
    const best = crumbs.reduce((a, b) => (len(b) > len(a) ? b : a));
    crumbs.filter((e) => e !== best).forEach(drop);
  }

  // Singletons: keep the first of each type.
  for (const type of SINGLETON) {
    const same = all.filter((e) => typesOf(e.node).length === 1 && typesOf(e.node)[0] === type);
    same.slice(1).forEach(drop);
  }

  // Article: drop repeats of the same headline.
  const articles = all.filter((e) => typesOf(e.node).includes("Article"));
  const headlines = new Set();
  for (const e of articles) {
    const key = norm(e.node.headline ?? e.node.name);
    if (headlines.has(key)) drop(e);
    else headlines.add(key);
  }

  let out = html;
  for (const b of blocks) {
    if (b.keep.every(Boolean) && !b.dirty) continue;
    const kept = b.nodes.filter((_, i) => b.keep[i]);
    if (kept.length === 0) {
      out = out.replace(b.full, () => "");
      continue;
    }
    let rebuilt = b.rebuild(kept);
    if (!Array.isArray(rebuilt) && b.ctx && !rebuilt["@context"]) rebuilt = { "@context": b.ctx, ...rebuilt };
    const tag = `<script ${b.attrs.trim()}>${JSON.stringify(rebuilt).replace(/</g, "\\u003c")}</script>`;
    out = out.replace(b.full, () => tag);
  }
  return out;
}

/** Count top-level JSON-LD nodes by @type (for checks and tests). */
export function jsonLdTypeCounts(html) {
  const counts = {};
  for (const m of html.matchAll(LD_BLOCK)) {
    try {
      for (const node of explode(JSON.parse(m[3])).nodes) for (const t of typesOf(node)) counts[t] = (counts[t] ?? 0) + 1;
    } catch {
      /* ignore */
    }
  }
  return counts;
}
