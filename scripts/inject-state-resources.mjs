#!/usr/bin/env node
/**
 * Add "Help from the state of X" to the prerendered location hubs
 * (public/rehab-centers/{state}.html, {state}/{city}.html,
 * {state}/county/{county}.html): the state's substance use agency, from
 * SAMHSA's State Agencies directory (src/data/stateSubstanceAgencies.json).
 *
 * Same content as the SPA's <StateResources> (src/components/seo/StateResources.tsx),
 * so crawlers and visitors see the same page. Sourced and state-specific, so
 * it is real local information on every hub, with or without listings
 * (owner decision 2026-11-28: build pages with original content).
 *
 * Idempotent: the block sits between HTML markers and is replaced on re-run.
 * Runs in build:vercel after inject:city-inventory.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HUBS = path.join(ROOT, "public", "rehab-centers");
const DATA = JSON.parse(readFileSync(path.join(ROOT, "src/data/stateSubstanceAgencies.json"), "utf8"));
const SOURCE_URL = "https://findtreatment.gov/state-agencies";

export const START = "<!-- rl:state-resources:start -->";
export const END = "<!-- rl:state-resources:end -->";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function phone(raw) {
  const digits = raw.replace(/\D/g, "");
  const d = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return d.length === 10 ? { label: `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`, tel: `+1${d}` } : { label: raw, tel: digits };
}

/** The block for a state (null when SAMHSA lists no agency). */
export function stateResourcesHtml(stateName, place) {
  const a = DATA.agencies[stateName];
  if (!a) return null;
  const where = stateName === "District of Columbia" ? "the District of Columbia" : `the state of ${stateName}`;
  const article = /^the\s/i.test(a.name) ? "" : "the ";
  const p = a.phone ? phone(a.phone) : null;
  const h = a.hotline ? phone(a.hotline) : null;
  const items = [
    p && `<li>Agency phone: <a href="tel:${p.tel}">${esc(p.label)}</a></li>`,
    h && h.tel !== p?.tel && `<li>State helpline: <a href="tel:${h.tel}">${esc(h.label)}</a></li>`,
    a.crisisUrl && a.crisisUrl !== a.url && `<li><a href="${esc(a.crisisUrl)}" rel="noopener">${esc(stateName)} crisis services</a></li>`,
    `<li>In a crisis, call or text <a href="tel:988">988</a></li>`,
  ].filter(Boolean);
  return `<section aria-labelledby="state-resources-heading">
<h2 id="state-resources-heading">Help from ${esc(where)}</h2>
<p>${place ? `For ${esc(place)}, the` : "The"} state agency for substance use services is ${article}<a href="${esc(a.url)}" rel="noopener">${esc(a.name)}</a>${a.city ? ` (${esc(a.city)})` : ""}. It can tell you how treatment programs are licensed in ${esc(stateName)} and what treatment the state funds, including for people with no insurance or who cannot pay.</p>
<ul>${items.join("")}</ul>
<p><small>Source: <a href="${SOURCE_URL}" rel="noopener">SAMHSA FindTreatment.gov</a>${a.updated ? `, record updated ${esc(a.updated)}` : ""}.</small></p>
</section>`;
}

/** Insert or replace the block: before the related-pages nav, else before </main>, else before <footer. */
export function injectStateResources(html, block) {
  const wrapped = `${START}\n${block}\n${END}\n`;
  const existing = new RegExp(`${START}[\\s\\S]*?${END}\\n?`);
  if (existing.test(html)) return html.replace(existing, wrapped);
  for (const anchor of ['<nav aria-label="Related pages">', "</main>", "<footer"]) {
    const i = html.indexOf(anchor);
    if (i !== -1) return html.slice(0, i) + wrapped + html.slice(i);
  }
  return html;
}

function titleCase(slug) {
  return slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { statesData } = await import("../src/data/locationSeoData.ts");
  const STATE = new Map(statesData.map((s) => [s.slug, s]));
  let written = 0;
  let skipped = 0;
  const visit = (file, stateSlug, place) => {
    const st = STATE.get(stateSlug);
    const block = st && stateResourcesHtml(st.name, place);
    if (!block) return skipped++;
    const html = readFileSync(file, "utf8");
    const next = injectStateResources(html, block);
    if (next !== html) writeFileSync(file, next);
    written++;
  };
  for (const entry of readdirSync(HUBS, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".html")) {
      visit(path.join(HUBS, entry.name), entry.name.slice(0, -5), null);
    } else if (entry.isDirectory() && STATE.has(entry.name)) {
      const dir = path.join(HUBS, entry.name);
      const cities = new Map(STATE.get(entry.name).cities.map((c) => [c.slug, c.name]));
      for (const f of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
        const slug = f.slice(0, -5);
        visit(path.join(dir, f), entry.name, cities.get(slug) ?? titleCase(slug));
      }
      const countyDir = path.join(dir, "county");
      if (existsSync(countyDir)) {
        for (const f of readdirSync(countyDir).filter((f) => f.endsWith(".html"))) {
          visit(path.join(countyDir, f), entry.name, `${titleCase(f.slice(0, -5))} County`);
        }
      }
    }
  }
  console.log(`[state-resources] ${written} hub page(s) carry the state agency block (${skipped} without an agency)`);
}
