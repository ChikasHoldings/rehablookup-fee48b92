/**
 * Remove links to deleted pages from generated HTML.
 *
 * Many HTML generators list location hubs (the /locations hub, county hubs,
 * nearby cities); rather than teach each one about deleted pages, the
 * remove-retired-pages step (after the last generator) rewrites the output:
 *   - a list item that holds only a link to a deleted page is dropped;
 *   - any other link to a deleted page keeps its text and loses the link.
 * Pure: string in, string out.
 *
 * @param {string} html
 * @param {(path: string) => boolean} isRetired
 * @returns {{ html: string, removed: number }}
 */
export function unlinkRetired(html, isRetired) {
  let removed = 0;
  const target = (href) => isRetired(href.replace(/[?#].*$/, ""));
  let out = html.replace(
    /<li\b[^>]*>\s*<a\b[^>]*\bhref="(\/[^"]*)"[^>]*>[\s\S]*?<\/a>\s*<\/li>/g,
    (m, href) => (target(href) && (m.match(/<a\b/g) || []).length === 1 ? (removed++, "") : m),
  );
  out = out.replace(/<a\b[^>]*\bhref="(\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, inner) =>
    target(href) ? (removed++, inner) : m,
  );
  return { html: out, removed };
}
