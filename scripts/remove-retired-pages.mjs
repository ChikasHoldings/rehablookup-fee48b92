#!/usr/bin/env node
/**
 * Deleted pages have no HTML file (owner decision 2026-11-28: "build them
 * correctly or delete them"; src/lib/seo/retired.mjs).
 *
 *   node --experimental-strip-types scripts/remove-retired-pages.mjs
 *       Deletes every public/**.html whose clean URL is in a deleted family,
 *       and removes links to deleted pages from the rest (lib/unlink-retired.mjs).
 *       Runs in build:vercel right after the last HTML generator, so a
 *       generator that still writes such a page cannot ship it.
 *   node --experimental-strip-types scripts/remove-retired-pages.mjs --check [--root dist]
 *       Fails (exit 1) if any such file exists: check:retired-pages checks the
 *       committed public/ (validate:blocking, before and after the build);
 *       check:retired-pages:dist checks dist/ after vite and the crawler
 *       snapshots, i.e. exactly what ships.
 *   --links (with --check): also fail if a page that ships links to a
 *       deleted page (generated HTML and SPA snapshots alike). Used for dist/;
 *       the committed public/ copies are rewritten by the generators.
 */
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRetiredMatcher } from "../src/lib/seo/retired.mjs";
import { topCities } from "../src/data/seoPageConfig.ts";
import { unlinkRetired } from "./lib/unlink-retired.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const LINKS = args.includes("--links");
const rootArg = args.includes("--root") ? args[args.indexOf("--root") + 1] : "public";
const dir = path.resolve(ROOT, rootArg);
if (!existsSync(dir)) {
  console.error(`✗ check-retired-pages: ${rootArg}/ does not exist`);
  process.exit(1);
}

const isRetired = createRetiredMatcher({
  comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
});

/** Clean URL of an HTML file, as the prerender manifest computes it. */
function urlPathOf(file) {
  let rel = file.slice(dir.length).replace(/\\/g, "/");
  if (rel.endsWith("/index.html")) rel = rel.slice(0, -"/index.html".length) || "/";
  else rel = rel.slice(0, -".html".length);
  return rel || "/";
}

const found = [];
const badLinks = [];
const kept = [];
(function walk(d) {
  for (const entry of readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "assets" || entry.name === "node_modules") continue;
      walk(full);
    } else if (entry.name.endsWith(".html")) {
      if (isRetired(urlPathOf(full))) found.push(full);
      else if (!CHECK) kept.push(full);
      else if (LINKS) {
        for (const m of readFileSync(full, "utf8").matchAll(/href="(\/[^"#?]*)/g)) {
          if (isRetired(m[1])) badLinks.push(`${path.relative(ROOT, full)} → ${m[1]}`);
        }
      }
    }
  }
})(dir);

if (CHECK) {
  if (found.length > 0) {
    console.error(`✗ check-retired-pages: ${found.length} deleted page(s) still have an HTML file in ${rootArg}/, e.g.:`);
    for (const f of found.slice(0, 10)) console.error(`  ${path.relative(ROOT, f)}`);
    console.error("A generator is writing a deleted family; deleted pages must not ship (src/lib/seo/retired.mjs).");
    process.exit(1);
  }
  if (badLinks.length > 0) {
    console.error(`✗ check-retired-pages: ${badLinks.length} link(s) from kept pages to deleted pages in ${rootArg}/, e.g.:`);
    // Grouped: which pages link, and to which deleted pattern (last segment → *).
    const groups = new Map();
    for (const l of badLinks) {
      const [from, to] = l.split(" → ");
      const key = `${from.replace(/^[^/]+\//, "/").replace(/\.html$/, "")} → ${to.replace(/\/[^/]+$/, "/*")}`;
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    for (const [k, n] of [...groups].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.error(`  ${String(n).padStart(4)}  ${k}`);
    if (groups.size > 60) console.error(`  … ${groups.size - 60} more groups`);
    console.error("Link the page that covers the topic instead (consolidatedHref, cityHubLinks).");
    process.exit(1);
  }
  console.log(`✓ check-retired-pages: no deleted page has an HTML file in ${rootArg}/${LINKS ? ", and no page links to one" : ""}`);
} else {
  for (const f of found) unlinkSync(f);
  // Links to deleted pages in the pages that ship (lib/unlink-retired.mjs).
  let links = 0;
  let files = 0;
  for (const f of kept) {
    const before = readFileSync(f, "utf8");
    const { html, removed } = unlinkRetired(before, isRetired);
    if (removed > 0) {
      writeFileSync(f, html);
      links += removed;
      files++;
    }
  }
  console.log(`[retired-pages] removed ${found.length} HTML file(s) of deleted pages from ${rootArg}/; removed ${links} link(s) to deleted pages from ${files} page(s)`);
}
