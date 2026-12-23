// @vitest-environment node
/**
 * Limits and abuse checks count by the caller's network address. The address must be the one
 * Supabase's edge saw (cf-connecting-ip, then x-real-ip), never x-forwarded-for: that header reaches a
 * function exactly as the caller wrote it, so a caller who changed it on every request walked past
 * every per-address limit. Checked on production on 2026-12-23.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { clientIp } from "../../supabase/functions/_shared/client-ip";
import { loadEdgeHandler, postJson, type SupabaseStubOptions } from "./helpers/edgeFunctionHarness";

const root = process.cwd();
const req = (headers: Record<string, string>) => new Request("https://stub.local/fn", { method: "POST", headers });

describe("clientIp", () => {
  it("is the address the edge saw", () => {
    expect(clientIp(req({ "cf-connecting-ip": "198.51.100.4", "x-real-ip": "198.51.100.9" }))).toBe("198.51.100.4");
    expect(clientIp(req({ "x-real-ip": " 198.51.100.9 " }))).toBe("198.51.100.9");
    expect(clientIp(req({ "cf-connecting-ip": "  ", "x-real-ip": "198.51.100.9" }))).toBe("198.51.100.9");
  });

  it("never believes x-forwarded-for", () => {
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.77", "cf-connecting-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.77, 198.51.100.4" }))).toBeNull();
    expect(clientIp(req({}))).toBeNull();
  });
});

describe("submit-qualified-lead counts inquiries by the edge's address", () => {
  const FN = "supabase/functions/submit-qualified-lead/index.ts";
  const FACILITY = "22222222-2222-4222-8222-222222222222";
  const sha = async (text: string) =>
    Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))).map((b) => b.toString(16).padStart(2, "0")).join("");

  /** The address filter the function used when it counted this caller's recent inquiries. */
  const world = (inquiriesFromAddress: (ipHash: string) => number): SupabaseStubOptions => ({
    onRpc: (name) => ({ data: name === "is_email_verified", error: null }),
    onSelect: (table, filters) => {
      if (table === "facilities") {
        return { data: { id: FACILITY, name: "Riverbend Wellness", email: "admissions@example.org", user_id: "owner-2", status: "approved", suspended: false, reply_email: null, reply_email_verified: false } };
      }
      if (table === "profiles") return { data: { email: "owner@example.org" } };
      const byAddress = filters.find((f) => f.method === "eq" && f.args[0] === "ip_hash");
      return { data: null, count: table === "leads" && byAddress ? inquiriesFromAddress(String(byAddress.args[1])) : 0 };
    },
    onInsert: (table) => ({ data: { id: `${table}-1` } }),
  });
  const inquiry = (n: number) => ({
    facilityId: FACILITY, name: "Jordan Rivera", firstName: "Jordan", lastName: "Rivera", email: `jordan.rivera${n}@example.com`, phone: "5035550142",
    preferredContact: "call", urgency: "immediate", levelOfCare: "residential", insuranceType: "private", locationCityState: "Portland, OR",
    source: "facility_profile", idempotencyKey: `idem-${n}`,
  });

  it("stores the edge's address, whatever x-forwarded-for says", async () => {
    const { handler, supabase } = await loadEdgeHandler(FN, world(() => 0));
    const { status } = await postJson(handler, inquiry(1), { "x-forwarded-for": "203.0.113.77", "cf-connecting-ip": "198.51.100.4" });
    expect(status).toBe(200);
    const lead = supabase.calls.find((c) => c.kind === "insert" && c.target === "leads");
    expect((lead?.payload as { ip_hash: string }).ip_hash).toBe(await sha("198.51.100.4lead-salt-v2"));
  });

  it("refuses the sixteenth inquiry in an hour from one address, even with a new made-up address each time", async () => {
    const real = await sha("198.51.100.4lead-salt-v2");
    const { handler, supabase } = await loadEdgeHandler(FN, world((hash) => (hash === real ? 15 : 0)));
    const { status, json } = await postJson(handler, inquiry(2), { "x-forwarded-for": "10.77.3.9", "cf-connecting-ip": "198.51.100.4" });
    expect(status).toBe(429);
    expect(JSON.stringify(json)).toContain("rate_limit_ip");
    expect(supabase.insertedTables()).not.toContain("leads");
  });

  it("does not hold one address's inquiries against another", async () => {
    const busy = await sha("198.51.100.4lead-salt-v2");
    const { handler } = await loadEdgeHandler(FN, world((hash) => (hash === busy ? 15 : 0)));
    const { status } = await postJson(handler, inquiry(3), { "x-forwarded-for": "198.51.100.4", "cf-connecting-ip": "198.51.100.200" });
    expect(status).toBe(200);
  });
});

describe("no function or database rule reads x-forwarded-for for a limit", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : [];
    });
  const code = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  // A read of the header, not a mention of it in a CORS allow-list.
  const READS = /\.get\(\s*["']x-forwarded-for["']\s*\)/i;
  const readers = walk(resolve(root, "supabase/functions"))
    .filter((f) => READS.test(code(f)))
    .map((f) => relative(root, f).replace(/\\/g, "/"))
    .sort();

  // These three read a header the edge sets first and fall back to x-forwarded-for only when it is
  // missing, which does not happen on Supabase. They were left as they are.
  const TRUSTED_FIRST: Record<string, RegExp> = {
    "supabase/functions/assess-login-risk/index.ts": /if \(cfConnectingIp\)[\s\S]*else if \(forwardedFor\)/,
    "supabase/functions/log-analytics-event/index.ts": /get\("x-real-ip"\) \|\|[\s\S]*get\("x-forwarded-for"\)/,
    "supabase/functions/log-login-attempt/index.ts": /if \(cfConnectingIp\)[\s\S]*else if \(forwardedFor\)/,
  };

  it("only the three functions that read a trusted header first mention it", () => {
    expect(readers).toEqual(Object.keys(TRUSTED_FIRST).sort());
    for (const [file, order] of Object.entries(TRUSTED_FIRST)) expect(code(resolve(root, file)), file).toMatch(order);
  });

  it("the shared limiter and every caller go through clientIp", () => {
    expect(code(resolve(root, "supabase/functions/_shared/rate-limit.ts"))).toContain("clientIp(req)");
    for (const fn of ["log-phone-click", "log-strip-impression", "get-featured-rotation", "submit-marketing-lead"]) {
      expect(code(resolve(root, `supabase/functions/${fn}/index.ts`)), fn).toContain("../_shared/client-ip.ts");
    }
  });

  it("the account-probe limit in the database counts by the edge's address", () => {
    const dir = resolve(root, "supabase/migrations");
    const latest = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().reverse()
      .find((f) => /create or replace function public\._account_probe_allowed\(/i.test(readFileSync(join(dir, f), "utf8")));
    expect(latest).toBe("20261223040000_account_probe_trusted_address.sql");
    const body = readFileSync(join(dir, latest!), "utf8").replace(/^\s*--.*$/gm, "");
    expect(body).toContain("'cf-connecting-ip'");
    expect(body).not.toMatch(/x-forwarded-for/i);
  });
});
