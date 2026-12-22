// @vitest-environment node
/**
 * RehabRegistry shares this database. A provider whose claim or listing started there must get
 * RehabRegistry's decision email and never ours; everyone else must keep getting ours.
 *
 * Runs the real functions, bundled with their _shared files, against recording stubs. No network.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { build } from "esbuild";

const ID = "11111111-1111-4111-8111-111111111111";
const BEGAN = "2026-12-01T10:00:00.123456+00:00";
type Row = Record<string, unknown>;
interface World {
  tables: Record<string, Row | null>;
  failLookup?: boolean;
  registryStatus?: number;
}

const code: Record<string, string> = {};
const FNS = ["send-claim-approval-email", "send-claim-rejection-email", "send-approval-email"] as const;

beforeAll(async () => {
  await Promise.all(FNS.map(async (fn) => {
    const out = await build({
      entryPoints: [resolve(process.cwd(), `supabase/functions/${fn}/index.ts`)],
      bundle: true,
      write: false,
      format: "iife",
      target: "es2022",
      logLevel: "silent",
      plugins: [{
        name: "remote-stubs",
        setup(b) {
          b.onResolve({ filter: /^https:/ }, (a) => ({ path: a.path, namespace: "stub" }));
          b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const { createClient, Resend, Stripe } = STUBS; export default STUBS.Stripe;" }));
        },
      }],
    });
    code[fn] = out.outputFiles[0].text;
  }));
});

async function run(fn: (typeof FNS)[number], world: World, token = "staff") {
  const sent: Row[] = [];
  const calls: Array<{ url: string; auth: string | null; body: Row }> = [];
  const inserted: string[] = [];
  const from = (table: string) => {
    let writing = false;
    const lookup = table === "registry_claims" || table === "registry_listing_submissions";
    const settle = () => ({
      data: writing ? null : world.tables[table] ?? null,
      error: lookup && world.failLookup ? { message: "boom" } : null,
    });
    const q: Row = {};
    for (const m of ["select", "eq", "order", "limit"]) q[m] = () => q;
    q.insert = () => { writing = true; inserted.push(table); return q; };
    q.maybeSingle = async () => settle();
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(settle()).then(ok);
    return q;
  };
  const client = {
    from,
    rpc: async () => ({ data: true, error: null }),
    auth: {
      getUser: async () => ({ data: { user: token === "staff" ? { id: "admin-1", email: "s@example.org" } : null }, error: null }),
      admin: { getUserById: async () => ({ data: { user: { email: "owner@example.org" } } }) },
    },
  };
  let handler: ((r: Request) => Promise<Response>) | undefined;
  const env: Record<string, string> = { SUPABASE_URL: "https://stub.local", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service", RESEND_API_KEY: "resend" };
  const quiet = { log() {}, warn() {}, error() {} };
  new Function("STUBS", "Deno", "fetch", "console", code[fn])(
    {
      createClient: () => client,
      Resend: class { emails = { send: async (m: Row) => { sent.push(m); return { data: { id: "e1" }, error: null }; } }; },
      Stripe: class {},
    },
    { env: { get: (k: string) => env[k] }, serve: (h: typeof handler) => { handler = h; } },
    async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), auth: new Headers(init.headers).get("Authorization"), body: JSON.parse(String(init.body)) });
      return new Response("{}", { status: String(url).endsWith("/registry") ? world.registryStatus ?? 200 : 200 });
    },
    quiet,
  );
  const res = await handler!(new Request("https://stub.local/fn", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ claimRequestId: ID, facilityId: ID, facilityName: "Harbor", userId: "u1" }),
  }));
  const to = (name: string) => calls.filter((c) => c.url.endsWith(`/functions/v1/${name}`));
  return { status: res.status, body: (await res.json()) as Row, sent, inserted, registry: to("registry"), drip: to("process-provider-drip"), indexNow: to("submit-indexnow") };
}

const claim = (status: string): Row => ({ id: ID, claimant_user_id: "u1", claimant_email: "owner@example.org", claimant_name: "Ana", status, rejection_reason: "No proof", facilities: { id: "f", name: "Harbor", slug: "harbor" } });
const claimRow = (created_at: string): Row => ({ created_at, facility_claim_requests: { created_at: BEGAN } });
const LATER = "2026-12-05T10:00:00+00:00";

describe.each([["send-claim-approval-email", "approved"], ["send-claim-rejection-email", "rejected"]] as const)("%s", (fn, status) => {
  const world = (registry: Row | null, more: Partial<World> = {}): World => ({ tables: { facility_claim_requests: claim(status), registry_claims: registry }, ...more });

  it("hands a claim that started on RehabRegistry to RehabRegistry", async () => {
    const r = await run(fn, world(claimRow(BEGAN)));
    expect(r.status).toBe(200);
    expect(r.sent).toEqual([]);
    expect(r.registry).toEqual([{ url: "https://stub.local/functions/v1/registry", auth: "Bearer service", body: { action: "decision.notify", kind: "claim", id: ID } }]);
  });

  it("tells staff when RehabRegistry couldn't send it, without falling back to our brand", async () => {
    const r = await run(fn, world(claimRow(BEGAN), { registryStatus: 502 }));
    expect([r.status, r.body.code]).toEqual([502, "EMAIL_SEND_FAILED"]);
    expect(r.sent).toEqual([]);
  });

  it.each([
    ["a RehabLookup claim", world(null)],
    ["a RehabLookup claim later opened on RehabRegistry", world(claimRow(LATER))],
    ["any claim when the lookup fails", world(claimRow(BEGAN), { failLookup: true })],
  ])("still sends our email for %s", async (_, w) => {
    const r = await run(fn, w);
    expect(r.status).toBe(200);
    expect(r.sent).toHaveLength(1);
    expect(r.sent[0]).toMatchObject({ from: "RehabLookup <no-reply@rehablookup.com>", to: ["owner@example.org"] });
    expect(r.registry).toEqual([]);
  });

  it("still refuses a caller who isn't staff", async () => {
    const r = await run(fn, world(claimRow(BEGAN)), "stranger");
    expect(r.status).toBe(401);
    expect([...r.sent, ...r.registry]).toEqual([]);
  });
});

describe("automatic claim approval (database trigger)", () => {
  const world = (registry: Row | null): World => ({ tables: { facility_claim_requests: claim("approved"), registry_claims: registry } });

  it("adds no second email: RehabRegistry already sent one", async () => {
    const r = await run("send-claim-approval-email", world(claimRow(BEGAN)), "service");
    expect(r.body).toMatchObject({ success: true, skipped: "rehabregistry" });
    expect([...r.sent, ...r.registry]).toEqual([]);
  });

  it("still emails a RehabLookup claimant", async () => {
    expect((await run("send-claim-approval-email", world(null), "service")).sent).toHaveLength(1);
  });
});

describe("send-approval-email", () => {
  const world = (submission: Row | null): World => ({
    tables: {
      admin_user_profiles: { user_id: "admin-1", status: "active" },
      profiles: { first_name: "Ana", last_name: "B", email: "owner@example.org" },
      facilities: { slug: "harbor" },
      registry_listing_submissions: submission,
    },
  });

  it("hands a RehabRegistry listing over and leaves it out of our onboarding series", async () => {
    const r = await run("send-approval-email", world({ facility_id: ID }));
    expect(r.sent).toEqual([]);
    expect(r.registry.map((c) => c.body)).toEqual([{ action: "decision.notify", kind: "listing", id: ID }]);
    expect(r.drip).toEqual([]);
    expect(r.body).toMatchObject({ success: true, dripEnrolled: false });
    // The rest of our own approval work is unchanged.
    expect(r.indexNow).toHaveLength(1);
    expect(r.inserted).toContain("provider_notifications");
  });

  it("is unchanged for a RehabLookup listing", async () => {
    const r = await run("send-approval-email", world(null));
    expect(r.sent).toHaveLength(1);
    expect(r.sent[0]).toMatchObject({ from: "RehabLookup <no-reply@rehablookup.com>", subject: "Your listing is live: Harbor" });
    expect([r.registry.length, r.drip.length, r.indexNow.length]).toEqual([0, 1, 1]);
    expect(r.body).toMatchObject({ message: "Approval email sent to owner@example.org", dripEnrolled: true });
  });
});
