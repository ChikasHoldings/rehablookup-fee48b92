#!/usr/bin/env node
/**
 * public/site-index.html: an HTML sitemap of every published page except
 * facility profiles (those are linked from their city hubs), grouped by
 * section, with each page's own title.
 *
 * Why: the 2026-11-29 audit found 203 sitemap pages that no other page linked
 * to (best-in-state pages, near-me pages, treatment guides, some county hubs).
 * A page reachable only from the XML sitemap is weak for crawlers and
 * invisible to visitors. The footer links here, so every page is at most two
 * clicks from any page.
 *
 * Runs in build:vercel right after generate:sitemaps: it reads the finished
 * sitemaps (so it lists exactly the published pages), writes the page, and
 * adds /site-index to sitemap.xml. middleware.ts serves the file to everyone
 * (STATIC_ONLY_PAGES); it has no React route.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seoFooter, seoHeader, seoStyles } from "./_seo-page-shell.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const BASE = "https://rehablookup.com";
const SELF = "/site-index";

/** Ordered: first match wins. */
export const SECTIONS = [
  ["Find treatment by state", /^\/rehab-centers\/[a-z-]+$/],
  ["Cities", /^\/rehab-centers\/[a-z-]+\/(?!county\/|articles\/)[a-z0-9-]+$/],
  ["Counties", /^\/rehab-centers\/[a-z-]+\/county\/[a-z0-9-]+$/],
  ["State guides", /^\/rehab-centers\/[a-z-]+\/articles\//],
  ["Best rehab centers by state", /^\/best-rehab-centers-in-/],
  ["Treatment types", /^\/treatment-types(\/[a-z0-9-]+)?$/],
  ["Treatment types by state", /^\/treatment-types\/[a-z0-9-]+\/[a-z-]+$/],
  ["Treatment types by city", /^\/treatment-types\/[a-z0-9-]+\/[a-z-]+\/[a-z0-9-]+$/],
  ["Insurance", /^\/insurance(\/[a-z0-9-]+)?$/],
  ["Insurance by state", /^\/insurance\/[a-z0-9-]+\/[a-z-]+$/],
  ["Treatment near me", /-near-me$/],
  ["Articles", /^\/resources(\/|$)/],
  ["Treatment in the USA for international patients", /^\/us-rehab\//],
  ["For providers", /^\/(provider-guides|providers|for-providers|provider-)/],
  ["Guides and other pages", /./],
];

export function sectionOf(p) {
  return SECTIONS.find(([, rx]) => rx.test(p))?.[0] ?? "Guides and other pages";
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function pathsFrom(file) {
  try {
    const xml = readFileSync(path.join(PUBLIC, file), "utf8");
    return [...xml.matchAll(/<loc>\s*https:\/\/(?:www\.)?rehablookup\.com([^<\s]*)\s*<\/loc>/g)].map(
      (m) => m[1].replace(/\/+$/, "") || "/",
    );
  } catch {
    return [];
  }
}

/** The page's own <title> without the site suffix, else a label from the slug. */
export function titleFor(p, readHtml) {
  const html = readHtml(p);
  const t = html && /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1];
  if (t) return decode(t).replace(/\s*[|–—-]\s*RehabLookup\s*$/i, "").trim();
  const last = p.split("/").filter(Boolean).pop() ?? "Home";
  return last.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function buildSiteIndex(paths, readHtml) {
  const groups = new Map(SECTIONS.map(([name]) => [name, []]));
  for (const p of [...new Set(paths)].sort()) {
    if (p === "/" || p === SELF || p.startsWith("/center/")) continue;
    groups.get(sectionOf(p)).push({ p, title: titleFor(p, readHtml) });
  }
  const sections = [...groups].filter(([, items]) => items.length);
  const total = sections.reduce((n, [, items]) => n + items.length, 0);
  const toc = sections
    .map(([name, items], i) => `<li><a href="#s${i}">${esc(name)}</a> (${items.length})</li>`)
    .join("");
  const body = sections
    .map(
      ([name, items], i) =>
        `<section id="s${i}"><h2>${esc(name)}</h2><ul class="si-list">${items
          .sort((a, b) => a.title.localeCompare(b.title))
          .map(({ p, title }) => `<li><a href="${esc(p)}">${esc(title)}</a></li>`)
          .join("")}</ul></section>`,
    )
    .join("\n");
  const description = `Every page on RehabLookup by section: states, cities, counties, treatment types, insurance, articles and guides (${total} pages; facility profiles are listed on their city pages).`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Site Index: All Pages | RehabLookup</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${BASE}${SELF}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Site Index | RehabLookup">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${BASE}${SELF}">
  <meta property="og:site_name" content="RehabLookup">
  <meta property="og:image" content="${BASE}/og-image.jpg">
  <link rel="icon" type="image/png" href="/favicon.png">
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Site Index",
    url: `${BASE}${SELF}`,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` },
        { "@type": "ListItem", position: 2, name: "Site Index", item: `${BASE}${SELF}` },
      ],
    },
  })}</script>
  ${seoStyles()}
  <style>.si-toc{columns:2;padding-left:1.2rem}.si-list{columns:3;column-gap:2rem;padding-left:1.2rem;font-size:.95rem}.si-list li{break-inside:avoid;margin:.15rem 0}@media(max-width:800px){.si-list,.si-toc{columns:1}}section{margin:2rem 0}</style>
</head>
<body>
${seoHeader()}
<main class="rl-main"><div class="rl-container">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › Site Index</nav>
  <h1>Site Index</h1>
  <p>${esc(description)} To search listings by location, level of care or insurance, use the <a href="/search-results">directory search</a>.</p>
  <ul class="si-toc">${toc}</ul>
${body}
</div></main>
${seoFooter()}
</body>
</html>
`;
}

function readPublicHtml(p) {
  for (const f of [`${p}.html`, `${p}/index.html`]) {
    const full = path.join(PUBLIC, f);
    if (existsSync(full)) return readFileSync(full, "utf8");
  }
  return null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const paths = ["sitemap.xml", "sitemap-extras.xml"].flatMap(pathsFrom);
  writeFileSync(path.join(PUBLIC, "site-index.html"), buildSiteIndex(paths, readPublicHtml));
  const smPath = path.join(PUBLIC, "sitemap.xml");
  let sm = readFileSync(smPath, "utf8");
  if (!sm.includes(`<loc>${BASE}${SELF}</loc>`)) {
    const lastmod = new Date().toISOString().slice(0, 10);
    sm = sm.replace(
      /\s*<\/urlset>\s*$/,
      `\n  <url>\n    <loc>${BASE}${SELF}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.40</priority>\n  </url>\n</urlset>\n`,
    );
    writeFileSync(smPath, sm);
  }
  console.log(`✓ site-index.html: ${paths.filter((p) => !p.startsWith("/center/")).length} pages listed`);
}
