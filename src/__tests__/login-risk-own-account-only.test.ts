// @vitest-environment node
/**
 * The staff sign-in risk check answers only for the person who is signed in. These run the real
 * function with a stubbed database and sign-in service.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadEdgeHandler, postJson, type SupabaseStubOptions } from "./helpers/edgeFunctionHarness";

const FN = "supabase/functions/assess-login-risk/index.ts";
const ME = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const RISK = { risk_score: 70, requires_2fa: true, risk_factors: ["new_device", "new_ip"], is_trusted_device: false };

const world = (extra: SupabaseStubOptions = {}): SupabaseStubOptions => ({
  onGetUser: (token) => (token === "my-session" ? { id: ME } : null),
  onRpc: () => ({ data: RISK }),
  ...extra,
});
const signedIn = { authorization: "Bearer my-session", "cf-connecting-ip": "198.51.100.4" };

describe("assess-login-risk answers only for the signed-in person", () => {
  it.each([
    ["no session", {}],
    ["an empty session", { authorization: "Bearer " }],
    ["the site's public key instead of a session", { authorization: "Bearer stub_anon_key" }],
    ["an expired or made-up session", { authorization: "Bearer not-a-session" }],
  ])("refuses %s and looks nothing up", async (_name, headers) => {
    const { handler, supabase } = await loadEdgeHandler(FN, world());
    const { status, json } = await postJson(handler, { userId: OTHER }, headers as Record<string, string>);
    expect(status).toBe(401);
    expect(json).toEqual({ error: "Sign in required" });
    expect(supabase.calls).toEqual([]);
  });

  it("gives the sign-in page the same answer as before", async () => {
    const { handler, supabase } = await loadEdgeHandler(FN, world());
    const { status, json } = await postJson(
      handler,
      { userId: ME, deviceTokenHash: "abc", browser: "Chrome", os: "macOS" },
      signedIn,
    );
    expect(status).toBe(200);
    expect(json).toEqual({ ...RISK, client_ip: "198.51.100.4" });
    expect(supabase.calls.find((c) => c.kind === "rpc")).toEqual({
      kind: "rpc",
      target: "assess_login_risk",
      payload: { p_user_id: ME, p_device_token_hash: "abc", p_browser: "Chrome", p_os: "macOS", p_ip_address: "198.51.100.4" },
    });
  });

  it("ignores someone else's id, for the answer and for the limit", async () => {
    const { handler, supabase } = await loadEdgeHandler(FN, world());
    const { status } = await postJson(handler, { userId: OTHER }, signedIn);
    expect(status).toBe(200);
    const all = JSON.stringify(supabase.calls);
    expect(all).toContain(ME);
    expect(all).not.toContain(OTHER);
  });

  it("stops at 30 checks in 10 minutes for that person", async () => {
    const { handler, supabase } = await loadEdgeHandler(FN, world({ onSelect: () => ({ count: 30 }) }));
    const { status } = await postJson(handler, {}, signedIn);
    expect(status).toBe(429);
    expect(supabase.rpcNames()).toEqual([]);
  });

  it("answers a browser's preflight without a session", async () => {
    const { handler } = await loadEdgeHandler(FN, world());
    const res = await handler(new Request("https://stub.functions.local/x", { method: "OPTIONS" }));
    expect(res.status).toBe(200);
  });
});

describe("the database check behind it", () => {
  it("is closed to PUBLIC, visitors and signed-in people, and stays open to the server", () => {
    const sql = readFileSync("supabase/migrations/20261224162626_lock_login_risk_check.sql", "utf8").replace(/^\s*--.*$/gm, "");
    const fn = String.raw`FUNCTION public\.assess_login_risk\(uuid, text, text, text, text\)`;
    expect(sql).toMatch(new RegExp(`REVOKE EXECUTE ON ${fn} FROM PUBLIC, anon, authenticated;`));
    expect(sql).toMatch(new RegExp(`GRANT EXECUTE ON ${fn} TO service_role;`));
  });
});
