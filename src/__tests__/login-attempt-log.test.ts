// @vitest-environment node
/**
 * The sign-in log takes its word from the browser, so one person's reports must never stop another
 * person from signing in. These run the real function against a small in-memory log.
 */
import { describe, expect, it } from "vitest";
import { loadEdgeHandler, postJson, type SupabaseStubOptions } from "./helpers/edgeFunctionHarness";

const FN = "supabase/functions/log-login-attempt/index.ts";
const MINE = "203.0.113.5";
const OTHER = "198.51.100.7";
const EMAIL = "owner@example.test";

type Row = { identifier: string; action_type: string; success: boolean; ip: string | null; created_at: string };

async function setup(o: { rows?: Row[]; blocked?: string; lookupFails?: boolean } = {}) {
  const rows = [...(o.rows ?? [])];
  const options: SupabaseStubOptions = {
    onRpc: (name, args) => {
      const a = args as Record<string, never>;
      if (name === "is_identifier_blocked") return { data: a.p_identifier === o.blocked };
      if (name === "log_rate_limit_event") {
        rows.push({
          identifier: a.p_identifier, action_type: a.p_action_type, success: a.p_success,
          ip: (a.p_metadata as { ip_address: string | null }).ip_address, created_at: new Date().toISOString(),
        });
      }
      return {};
    },
    onSelect: (table, filters) => {
      if (table !== "rate_limit_log") return {};
      if (o.lookupFails) return { error: { message: "down" } };
      const eq = (column: string) => filters.find((f) => f.method === "eq" && f.args[0] === column)?.args[1];
      const since = filters.find((f) => f.method === "gte")?.args[1] as string;
      const limit = filters.find((f) => f.method === "limit")?.args[0] as number;
      return {
        data: rows
          .filter((r) => r.action_type === eq("action_type") && r.success === eq("success") && r.ip === eq("metadata->>ip_address") && r.created_at >= since)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, limit),
      };
    },
  };
  const { handler, logs } = await loadEdgeHandler(FN, options);
  const call = (body: Record<string, unknown>, ip = MINE) =>
    postJson(handler, { identifier: EMAIL, success: false, actionType: "unified_login", ...body }, { "cf-connecting-ip": ip });
  const precheck = (ip = MINE, email = EMAIL) => call({ identifier: email, actionType: "unified_login_precheck" }, ip);
  return { rows, logs, call, precheck };
}

const failed = (count: number, minutesAgo = 1, email = EMAIL, ip = MINE): Row[] =>
  Array.from({ length: count }, () => ({
    identifier: email, action_type: "unified_login", success: false, ip,
    created_at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  }));

describe("one person can't stop another from signing in", () => {
  it("doesn't slow the owner down when someone else reports failures for their email", async () => {
    const { call, precheck } = await setup();
    for (let i = 0; i < 12; i++) await call({}, OTHER);
    expect((await precheck(MINE)).json.rate_limited).toBe(false);
    expect((await precheck(OTHER)).json.rate_limited).toBe(true);
  });

  it.each(["192.0.2.1", "2001:db8::1", "", "not an email", `${"a".repeat(250)}@x.test`, null, 5])("records nothing for %j", async (identifier) => {
    const { call, rows } = await setup();
    expect((await call({ identifier })).status).toBe(400);
    expect(rows).toEqual([]);
  });

  it.each(["verify_code", "login", "unified_login_ip", "", undefined, { a: 1 }])("records nothing under the action %j", async (actionType) => {
    const { call, rows } = await setup();
    expect((await call({ actionType })).status).toBe(400);
    expect(rows).toEqual([]);
  });

  it("takes the address from the platform, never from what the caller forwards", async () => {
    const { rows, call } = await setup();
    await call({ ip: OTHER });
    expect(rows[0].ip).toBe(MINE);
    const { handler, supabase } = await loadEdgeHandler(FN, {});
    await postJson(handler, { identifier: EMAIL, success: false, actionType: "unified_login" }, { "x-forwarded-for": OTHER });
    expect(JSON.stringify(supabase.calls)).not.toContain(OTHER);
  });
});

describe("password guessing is still slowed down", () => {
  it("stops an address after 5 failures for one email", async () => {
    const { call, precheck } = await setup();
    for (let i = 0; i < 4; i++) expect((await call({})).json.rate_limited).toBe(false);
    expect((await precheck()).json.rate_limited).toBe(false);
    expect((await call({})).json.rate_limited).toBe(true);
    const { json } = await precheck();
    expect(json.rate_limited).toBe(true);
    expect(json.retry_after_seconds).toBeGreaterThan(890);
    expect(json.retry_after_seconds).toBeLessThanOrEqual(900);
  });

  it("stops an address after 10 failures over different emails", async () => {
    const { call, precheck } = await setup();
    for (let i = 0; i < 9; i++) await call({ identifier: `p${i}@example.test` });
    expect((await precheck(MINE, "new@example.test")).json.rate_limited).toBe(false);
    await call({ identifier: "p9@example.test" });
    expect((await precheck(MINE, "new@example.test")).json.rate_limited).toBe(true);
  });

  it("lifts the limit when the failures are 15 minutes old", async () => {
    expect((await (await setup({ rows: failed(5, 14) })).precheck()).json.rate_limited).toBe(true);
    expect((await (await setup({ rows: failed(5, 16) })).precheck()).json.rate_limited).toBe(false);
  });

  it("refuses an address staff or the alert job have blocked", async () => {
    const { status, json } = await (await setup({ blocked: MINE })).precheck();
    expect(status).toBe(403);
    expect(json.blocked).toBe(true);
  });

  it("keeps staff sign-in apart from the public one", async () => {
    const { call } = await setup({ rows: failed(5) });
    expect((await call({ actionType: "admin_login_precheck" })).json.rate_limited).toBe(false);
  });
});

describe("what is written down", () => {
  it("counts one failure once, and a sign-in that works never", async () => {
    const { rows, call, precheck } = await setup();
    for (let i = 0; i < 12; i++) {
      expect((await precheck()).json.rate_limited).toBe(false);
      await call({ success: true });
    }
    expect(rows.filter((r) => !r.success)).toEqual([]);
    await precheck();
    await call({});
    expect(rows.filter((r) => !r.success)).toHaveLength(1);
  });

  it("stops adding rows once an address is over the limit, but still notes a success", async () => {
    const { rows, call } = await setup({ rows: failed(10) });
    await call({});
    expect(rows).toHaveLength(10);
    await call({ success: true });
    expect(rows).toHaveLength(11);
  });

  it("keeps emails and addresses out of the server logs and the answer", async () => {
    const { logs, call } = await setup();
    const { json } = await call({});
    expect(json).toEqual({ success: true, rate_limited: false, retry_after_seconds: 0 });
    expect(logs.join("\n")).not.toContain(EMAIL);
    expect(logs.join("\n")).not.toContain(MINE);
  });

  it("lets people sign in when the limit can't be looked up", async () => {
    expect((await (await setup({ lookupFails: true })).precheck()).json.rate_limited).toBe(false);
  });
});
