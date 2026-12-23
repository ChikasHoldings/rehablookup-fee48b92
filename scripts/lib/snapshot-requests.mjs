/**
 * Which requests the crawler-snapshot build may make.
 *
 * The build opens the site's pages in a browser to save what a visitor sees. It is not a visitor, so
 * it must never add to the numbers providers see. Before this filter each build recorded about 4,300
 * listing impressions as real visitors (666,000 between 23 November and 22 December 2026).
 */

/** Sent by the snapshot browser. The counting functions treat an agent that contains it as automated. */
export const SNAPSHOT_USER_AGENT_MARKER = "RehabLookupSnapshot";

const BLOCK_TYPES = new Set(["image", "media", "font"]);
const BLOCK_HOSTS = /googletagmanager|google-analytics|doubleclick|facebook|sentry|stripe|hotjar|clarity/;
// Every edge function named track-* or log-* only counts or logs. None of them returns page content.
const COUNTING_FUNCTION = /\/functions\/v1\/(?:track|log)-[^/]*$/;

/** True when the snapshot browser must not send this request. */
export function blocksSnapshotRequest(url, resourceType) {
  if (BLOCK_TYPES.has(resourceType)) return true;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return BLOCK_HOSTS.test(parsed.hostname) || COUNTING_FUNCTION.test(parsed.pathname);
}
