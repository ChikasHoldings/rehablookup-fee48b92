#!/usr/bin/env node
/**
 * Sitemap <lastmod> = when the page's content last changed, not the build date.
 *
 * The 2026-11-29 audit found every sitemap.xml URL carrying the build date,
 * which tells search engines nothing (Google ignores a lastmod that is always
 * "today"). This step runs after the crawler snapshots, on what ships in
 * dist/:
 *
 *   1. Hash each sitemap URL's main content: the text of <main> (else
 *      <body>), without scripts, styles, tags or dates, and without link
 *      text or <aside> sidebars. Those are navigation (related articles,
 *      city lists, "Further Reading") that rotate or load late, and between
 *      two builds of the same content they changed the hash of 139 of 2,850
 *      pages; without them, 1 (/search-results).
 *   2. Compare with the ledger the previous deploy published at
 *      /lastmod-ledger.json. Same hash: keep that lastmod. New or changed:
 *      today.
 *   3. A /resources/ article uses its JSON-LD dateModified, which is the
 *      article row's updated_at. Other templates' dateModified values are
 *      fixed constants in code (e.g. a 2025-01-01 fallback), not edit dates,
 *      so those pages go by the content hash.
 *   4. Rewrite <lastmod> in dist/sitemap.xml and dist/sitemap-extras.xml, set
 *      each index entry to its sitemap's newest lastmod, and publish the new
 *      ledger as dist/lastmod-ledger.json for the next deploy.
 *
 * The facility sitemap is left alone: its lastmods come from each listing's
 * updated_at. If the previous ledger cannot be fetched, every page is treated
 * as changed today, which is the old behaviour, so the step can never make a
 * date older than the truth.
 *
 *   node scripts/apply-real-lastmod.mjs [--dist dist] [--ledger-url URL]
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(name) ? args[args.indexOf(name) + 1] : dflt);
const DIST = path.resolve(ROOT, opt("--dist", "dist"));
const LEDGER_URL = opt("--ledger-url", "https://rehablookup.com/lastmod-ledger.json");
const TODAY = new Date().toISOString().slice(0, 10);
const HOST = "https://rehablookup.com";
const SITEMAPS = ["sitemap.xml", "sitemap-extras.xml"];
/** Pages whose JSON-LD dateModified is the database row's updated_at. */
export const ARTICLE_PATH = /^\/resources\/[a-z0-9-]+$/;

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";
const DATE_PATTERNS = [
  new RegExp(`\\b(?:${MONTHS})\\.? \\d{1,2},? \\d{4}\\b`, "g"),
  /\b\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?\b/g,
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
];

/** Text of the page's main content, normalized for hashing. */
export function contentText(html) {
  const main = /<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? /<body[\s\S]*?<\/body>/i.exec(html)?.[0] ?? html;
  let t = main
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<aside\b[\s\S]*?<\/aside>/gi, " ")
    .replace(/<a\b[\s\S]*?<\/a>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ");
  for (const re of DATE_PATTERNS) t = t.replace(re, " ");
  return t.replace(/\s+/g, " ").trim();
}

export const contentHash = (html) => createHash("sha1").update(contentText(html)).digest("hex").slice(0, 16);

/** The newest dateModified in the page's JSON-LD, as YYYY-MM-DD, if any. */
export function jsonLdDateModified(html) {
  const dates = [...html.matchAll(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
  const valid = dates.filter((d) => d <= TODAY).sort();
  return valid.length ? valid[valid.length - 1] : null;
}

/**
 * lastmod for one page.
 * @param {{ hash: string, modified: string | null }} page
 * @param {{ h: string, d: string } | undefined} prev
 */
export function decideLastmod(page, prev, today = TODAY) {
  if (page.modified) return page.modified;
  if (prev && prev.h === page.hash && prev.d <= today) return prev.d;
  return today;
}

function htmlFor(p) {
  for (const f of [p === "/" ? "index.html" : `${p}.html`, path.join(p, "index.html")]) {
    const full = path.join(DIST, f);
    if (existsSync(full)) return readFileSync(full, "utf8");
  }
  return null;
}

async function fetchLedger() {
  try {
    const res = await fetch(LEDGER_URL, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json && typeof json === "object" && json.pages ? json.pages : {};
  } catch (err) {
    console.warn(`[lastmod] no previous ledger (${err.message}): new and changed pages get ${TODAY}`);
    return {};
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const prevLedger = await fetchLedger();
  const ledger = {};
  const stats = { kept: 0, changed: 0, modified: 0, missing: 0 };
  const newest = {};

  for (const file of SITEMAPS) {
    const full = path.join(DIST, file);
    if (!existsSync(full)) continue;
    let xml = readFileSync(full, "utf8");
    xml = xml.replace(/<url>([\s\S]*?)<\/url>/g, (block, inner) => {
      const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(inner)?.[1];
      if (!loc || !loc.startsWith(HOST)) return block;
      const p = loc.slice(HOST.length).replace(/\/+$/, "") || "/";
      const html = htmlFor(p);
      if (!html) {
        stats.missing++;
        return block;
      }
      const page = { hash: contentHash(html), modified: ARTICLE_PATH.test(p) ? jsonLdDateModified(html) : null };
      const d = decideLastmod(page, prevLedger[p]);
      if (page.modified) stats.modified++;
      else if (d === TODAY) stats.changed++;
      else stats.kept++;
      ledger[p] = { h: page.hash, d };
      if (!newest[file] || d > newest[file]) newest[file] = d;
      const updated = /<lastmod>[^<]*<\/lastmod>/.test(inner)
        ? inner.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${d}</lastmod>`)
        : inner.replace(/(<\/loc>)/, `$1\n    <lastmod>${d}</lastmod>`);
      return `<url>${updated}</url>`;
    });
    writeFileSync(full, xml);
  }

  // Index: each sitemap's newest page.
  const indexFile = path.join(DIST, "sitemap-index.xml");
  if (existsSync(indexFile)) {
    let idx = readFileSync(indexFile, "utf8");
    idx = idx.replace(/<sitemap>([\s\S]*?)<\/sitemap>/g, (block, inner) => {
      const name = /<loc>\s*[^<]*\/([^/<\s]+)\s*<\/loc>/.exec(inner)?.[1];
      const d = name && newest[name];
      return d ? `<sitemap>${inner.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${d}</lastmod>`)}</sitemap>` : block;
    });
    writeFileSync(indexFile, idx);
  }

  writeFileSync(path.join(DIST, "lastmod-ledger.json"), JSON.stringify({ generated: TODAY, pages: ledger }));
  console.log(
    `[lastmod] ${Object.keys(ledger).length} URLs: ${stats.kept} unchanged (kept their date), ${stats.changed} new or changed (${TODAY}), ` +
      `${stats.modified} from dateModified${stats.missing ? `, ${stats.missing} without an HTML file (left as is)` : ""}`,
  );
}
