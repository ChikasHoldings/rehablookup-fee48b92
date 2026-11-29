/**
 * Page titles that fit in search results.
 *
 * Bing Webmaster Tools flags titles over about 70 characters, and Google
 * truncates around 60. On 2026-11-29, 5,402 of the 7,158 sitemap pages had
 * longer titles, mostly from a trailing filler segment ("| Find Treatment",
 * "— Find In-Network Treatment") plus the " | RehabLookup" suffix.
 *
 * Rule, applied in order until the title fits:
 *   1. "{title} | RehabLookup" if it is at most MAX_WITH_SITE;
 *   2. drop trailing " | …" / " — …" segments (filler) while more than one
 *      segment is left, keeping the suffix if that now fits;
 *   3. drop the suffix if the title alone is at most MAX_TITLE;
 *   4. cut at a word boundary and add "…".
 */
export const SITE_NAME = "RehabLookup";
export const MAX_WITH_SITE = 65;
export const MAX_TITLE = 70;

const SEPARATOR = / \| | — /;

function cut(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max - 1);
  const space = slice.lastIndexOf(" ");
  return `${(space > max * 0.6 ? slice.slice(0, space) : slice).replace(/[\s,;:–—|-]+$/, "")}…`;
}

export function fitTitle(title: string): string {
  let base = title.trim().replace(/\s*\|\s*RehabLookup\s*$/i, "");
  if (base === SITE_NAME || base === "") return SITE_NAME;
  const withSite = (t: string) => `${t} | ${SITE_NAME}`;
  if (withSite(base).length <= MAX_WITH_SITE) return withSite(base);
  let parts = base.split(SEPARATOR);
  while (parts.length > 1 && withSite(parts.join(" | ")).length > MAX_WITH_SITE) parts = parts.slice(0, -1);
  // Rejoin with the separators the title originally used.
  base = base.slice(0, parts.join(" | ").length);
  if (withSite(base).length <= MAX_WITH_SITE) return withSite(base);
  return cut(base, MAX_TITLE);
}

/**
 * "{name} – {City}, {ST}": the facility name is shortened, never the location,
 * so the title still says where the program is.
 */
export function facilityTitle(name: string, city: string, stateAbbr: string): string {
  const place = [city, stateAbbr].filter(Boolean).join(", ");
  const tail = place ? ` – ${place}` : "";
  const full = `${name.trim()}${tail}`;
  if (`${full} | ${SITE_NAME}`.length <= MAX_WITH_SITE) return `${full} | ${SITE_NAME}`;
  if (full.length <= MAX_TITLE) return full;
  return `${cut(name.trim(), Math.max(24, MAX_TITLE - tail.length))}${tail}`;
}

/** Meta descriptions: Google shows about 155-160 characters. */
export const MAX_DESCRIPTION = 160;

/** Trim a meta description to MAX_DESCRIPTION at a word boundary, with "…". */
export function fitDescription(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return cut(t, MAX_DESCRIPTION);
}
