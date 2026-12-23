// @vitest-environment node
/**
 * The build opens the site's pages in a browser to save what crawlers are served. That browser is not a
 * visitor. Until December 2026 each build recorded about 4,300 listing impressions as real people, and
 * facilities saw them as their listing views.
 *
 * Two guards, each tested here against the real code:
 *   1. the build browser never sends a counting call, and
 *   2. if one arrives anyway (an older branch's build), the server marks it automated.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SNAPSHOT_USER_AGENT_MARKER, blocksSnapshotRequest } from "../../scripts/lib/snapshot-requests.mjs";
import { BOT_UA_PATTERNS, isBotUserAgent } from "../../supabase/functions/_shared/bot-detection";
import { loadEdgeHandler, postJson } from "./helpers/edgeFunctionHarness";

const root = process.cwd();
const read = (p: string) => readFileSync(resolve(root, p), "utf8");
const API = "https://project.supabase.co";
const functions = readdirSync(resolve(root, "supabase/functions"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
  .map((d) => d.name);
const counting = functions.filter((n) => /^(track|log)-/.test(n));
const SNAPSHOT_UA = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0 Safari/537.36 ${SNAPSHOT_USER_AGENT_MARKER}`;
const VISITOR_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

describe("the build browser sends no counting call", () => {
  it("knows the counting functions this test is about", () => {
    // If one is renamed so that it no longer starts with track- or log-, the rule below stops covering it.
    for (const name of ["track-provider-event", "track-view", "track-interaction", "track-featured-analytics", "log-phone-click", "log-strip-impression", "log-analytics-event", "log-not-found"]) {
      expect(counting).toContain(name);
    }
  });

  it.each(counting)("blocks %s", (name) => {
    expect(blocksSnapshotRequest(`${API}/functions/v1/${name}`, "fetch")).toBe(true);
    expect(blocksSnapshotRequest(`${API}/functions/v1/${name}?x=1`, "xhr")).toBe(true);
  });

  it("lets through everything a page needs to render", () => {
    for (const name of functions.filter((n) => !counting.includes(n))) {
      expect(blocksSnapshotRequest(`${API}/functions/v1/${name}`, "fetch"), name).toBe(false);
    }
    for (const [url, type] of [
      ["http://127.0.0.1:4173/california", "document"],
      ["http://127.0.0.1:4173/assets/index-abc123.js", "script"],
      ["http://127.0.0.1:4173/assets/index-abc123.css", "stylesheet"],
      [`${API}/rest/v1/public_facilities?select=*`, "fetch"],
      [`${API}/rest/v1/rpc/get_public_blog_articles`, "fetch"],
      // a page whose own path looks like a counting call is still a page
      ["http://127.0.0.1:4173/blog/track-your-recovery", "document"],
      ["http://127.0.0.1:4173/functions/v1/track-provider-event/docs", "document"],
    ] as const) {
      expect(blocksSnapshotRequest(url, type), url).toBe(false);
    }
  });

  it("still skips images, fonts and third-party analytics", () => {
    expect(blocksSnapshotRequest("http://127.0.0.1:4173/logo.png", "image")).toBe(true);
    expect(blocksSnapshotRequest("https://fonts.gstatic.com/s/inter.woff2", "font")).toBe(true);
    expect(blocksSnapshotRequest("https://www.googletagmanager.com/gtag/js?id=G-1", "script")).toBe(true);
    expect(blocksSnapshotRequest("not a url", "fetch")).toBe(false);
  });

  it("is the rule the snapshot script applies to every request", () => {
    const script = read("scripts/render-crawler-snapshots.mjs");
    expect(script).toContain('from "./lib/snapshot-requests.mjs"');
    expect(script).toMatch(/blocksSnapshotRequest\(req\.url\(\), req\.resourceType\(\)\) \? r\.abort\(\) : r\.continue\(\)/);
    expect(script).toContain("${SNAPSHOT_USER_AGENT_MARKER}`");
    // one route handler, one rule: no second list in the script that could drift from the tested one
    expect(script.match(/\.route\(/g)).toHaveLength(1);
    expect(script).not.toMatch(/BLOCK_HOSTS|BLOCK_TYPES/);
  });
});

describe("a counting call from a build is marked automated", () => {
  it("has the build's marker in both lists of automated agents", () => {
    const marker = SNAPSHOT_USER_AGENT_MARKER.toLowerCase();
    expect(BOT_UA_PATTERNS).toContain(marker);
    // track-provider-event keeps its own copy of the list
    const own = read("supabase/functions/track-provider-event/index.ts").match(/const BOT_UA_PATTERNS = \[([\s\S]*?)\];/);
    expect(own?.[1]).toContain(`"${marker}"`);
    expect(isBotUserAgent(SNAPSHOT_UA)).toBe(true);
    expect(isBotUserAgent(VISITOR_UA)).toBe(false);
  });

  it.each([
    ["the build browser", true, SNAPSHOT_UA],
    ["a visitor", false, VISITOR_UA],
  ])("track-provider-event stores an impression from %s with is_bot = %s", async (_who, isBot, ua) => {
    const facilityId = "11111111-1111-4111-8111-111111111111";
    const { handler, supabase } = await loadEdgeHandler("supabase/functions/track-provider-event/index.ts", {
      onSelect: (table) => (table === "facilities" ? { data: { id: facilityId, status: "approved" } } : {}),
    });
    const { status } = await postJson(
      handler,
      { facilityId, eventType: "listing_impression", sessionId: "s-1", pageContext: "search" },
      { "User-Agent": ua },
    );
    expect(status).toBe(200);
    const stored = supabase.calls.filter((c) => c.kind === "insert");
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ target: "provider_events", payload: { event_type: "listing_impression", is_bot: isBot, is_internal: false } });
  });

  it("featured placements use the shared list before they log an impression", () => {
    const src = read("supabase/functions/get-featured-rotation/index.ts");
    expect(src).toContain('import { isBotUserAgent } from "../_shared/bot-detection.ts"');
    expect(src.indexOf("isBotUserAgent(")).toBeGreaterThan(-1);
    expect(src.indexOf("isBotUserAgent(")).toBeLessThan(src.indexOf('.from("featured_impressions")'));
  });
});
