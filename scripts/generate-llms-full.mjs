#!/usr/bin/env node
/**
 * public/llms-full.txt: the fuller companion to public/llms.txt for AI search
 * and assistant crawlers (https://llmstxt.org). It used to be absent, so the
 * request fell through to the SPA shell: HTTP 200 with an HTML page.
 *
 * Built from the same sources as the site, and every link is checked against
 * the build's own sitemap, so it lists only live, indexable pages:
 *   - the llms.txt summary (copied, so the two never disagree);
 *   - state directories, and the state treatment pages per state;
 *   - insurance guides;
 *   - published articles, by title (blog_articles, published only).
 *
 * Runs in build:vercel after generate:sitemaps.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchPaginated } from "./_facility-data.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const BASE = "https://rehablookup.com";

const TREATMENTS = [
  ["detox-programs", "Detox"],
  ["residential-inpatient", "Inpatient / residential"],
  ["outpatient-programs", "Outpatient"],
  ["dual-diagnosis-treatment", "Dual diagnosis"],
  ["medication-assisted-treatment", "Medication-assisted treatment (MAT)"],
  ["alcohol-rehabilitation", "Alcohol rehabilitation"],
  ["drug-addiction", "Drug addiction treatment"],
];

const ACRONYMS = new Set(["bcbs", "uhc", "tricare", "hmo", "ppo"]);
/** "aetna-rehab" -> "Aetna coverage for addiction treatment". */
export function insuranceLabel(slug) {
  const name = slug
    .replace(/-(rehab|treatment|coverage)$/, "")
    .split("-")
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
  return `${name} coverage for addiction treatment`;
}

/** Paths listed in the build's sitemaps (the set of live, indexable pages). */
export function sitemapPaths(publicDir = PUBLIC) {
  const out = new Set();
  for (const f of ["sitemap.xml", "sitemap-extras.xml", "sitemap-facilities.xml"]) {
    let xml = "";
    try {
      xml = readFileSync(path.join(publicDir, f), "utf8");
    } catch {
      continue;
    }
    for (const m of xml.matchAll(/<loc>\s*https:\/\/(?:www\.)?rehablookup\.com([^<\s]*)\s*<\/loc>/g)) {
      out.add(m[1].replace(/\/+$/, "") || "/");
    }
  }
  return out;
}

export function buildLlmsFull({ summary, states, articles, live }) {
  const link = (p, label) => (live.has(p) ? `- [${label}](${BASE}${p})` : null);
  const lines = [summary.trim(), "", "# Full page index", "", "Every link below is a live page listed in the sitemap.", ""];

  lines.push("## State directories", "");
  for (const s of states) {
    const l = link(`/rehab-centers/${s.slug}`, `Treatment programs in ${s.name}`);
    if (l) lines.push(l);
  }

  lines.push("", "## Treatment types by state", "");
  for (const s of states) {
    const items = TREATMENTS.map(([slug, label]) => link(`/treatment-types/${slug}/${s.slug}`, `${label} in ${s.name}`)).filter(Boolean);
    if (items.length) lines.push(`### ${s.name}`, ...items, "");
  }

  lines.push("## Insurance and payment", "");
  for (const p of [...live].filter((p) => /^\/insurance\/[a-z0-9-]+$/.test(p)).sort()) {
    lines.push(`- [${insuranceLabel(p.split("/")[2])}](${BASE}${p})`);
  }

  lines.push("", "## Guides and articles", "");
  for (const a of articles) {
    const l = link(`/resources/${a.slug}`, a.title);
    // Titles only: excerpts are free text written for the page, not reviewed for this index.
    if (l) lines.push(l);
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { statesData } = await import("../src/data/locationSeoData.ts");
  const summary = readFileSync(path.join(PUBLIC, "llms.txt"), "utf8");
  const live = sitemapPaths();
  const articles = await fetchPaginated("blog_articles", "slug,title", {
    filter: "status=eq.published",
    order: "title.asc",
  });
  const text = buildLlmsFull({ summary, states: statesData, articles, live });
  writeFileSync(path.join(PUBLIC, "llms-full.txt"), text);
  console.log(`✓ llms-full.txt: ${text.split("\n").filter((l) => l.startsWith("- [")).length} links, ${articles.length} articles fetched`);
}
