// @vitest-environment node
/**
 * A review invitation's link carries a secret that only the recipient gets. The facility that sends
 * the invitation sees its record number, so the two must never be the same, and the secret must not
 * come back to the sender or reach the logs. These run the real functions.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadEdgeHandler, postJson, type SupabaseStubOptions } from "./helpers/edgeFunctionHarness";

const REQUEST_ID = "11111111-1111-4111-8111-111111111111";
const SECRET = "77777777-7777-4777-8777-777777777777";
const FACILITY = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const LINK = `https://rehablookup.com/review/${SECRET}`;

const facility = { name: "Test Center", slug: "test-center", city: "Austin", state: "TX" };
const request = {
  request_id: REQUEST_ID, facility_id: FACILITY, recipient_name: "Jane Roe", recipient_email: "jane@example.test",
  facility_name: facility.name, facility_city: facility.city, facility_state: facility.state, duplicate: false,
};

const world = (extra: { duplicate?: boolean; tokenFails?: boolean } = {}): SupabaseStubOptions => ({
  onGetUser: () => ({ id: "22222222-2222-4222-8222-222222222222" }),
  onSelect: (table) => {
    if (table === "facilities") return { data: facility };
    if (table === "concierge_inquiries") return { data: [{ id: "case-1", placed_facility_id: FACILITY, placement_confirmed_at: null }] };
    return { data: null };
  },
  onRpc: (name) => {
    if (name === "create_review_request" || name === "create_placement_review_request") {
      return { data: { ...request, duplicate: extra.duplicate ?? false } };
    }
    if (name === "issue_review_request_token") return extra.tokenFails ? { error: { message: "no" } } : { data: SECRET };
    return {};
  },
});

const SEND = "supabase/functions/send-review-request/index.ts";
const invite = { facility_id: FACILITY, recipient_name: "Jane Roe", recipient_email: "jane@example.test" };
const auth = { authorization: "Bearer provider-session" };

const PLACEMENT = "supabase/functions/send-placement-review-requests/index.ts";
const serviceRole = `x.${btoa(JSON.stringify({ role: "service_role" }))}.x`;
const cron = { "x-cron-secret": "stub_cron_secret", authorization: `Bearer ${serviceRole}` };

describe.each([
  ["a facility's invitation", SEND, invite, auth],
  ["a placement invitation", PLACEMENT, {}, cron],
])("%s", (_name, fn, body, headers) => {
  it("emails the secret to the recipient and never the record number as the link", async () => {
    const { handler, emails, supabase } = await loadEdgeHandler(fn, world());
    const { status } = await postJson(handler, body, headers);
    expect(status).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0].to).toEqual(["jane@example.test"]);
    expect(emails[0].html).toContain(LINK);
    expect(emails[0].text).toContain(LINK);
    expect(`${emails[0].html}${emails[0].text}`).not.toContain(REQUEST_ID);
    expect(supabase.calls.find((c) => c.target === "issue_review_request_token")?.payload).toEqual({ p_request_id: REQUEST_ID });
  });

  it("keeps the secret out of the answer, the logs and every record it writes", async () => {
    const { handler, supabase, logs } = await loadEdgeHandler(fn, world());
    const { json } = await postJson(handler, body, headers);
    expect(JSON.stringify(json)).not.toContain(SECRET);
    expect(logs.join("\n")).not.toContain(SECRET);
    expect(JSON.stringify(supabase.calls)).not.toContain(SECRET);
  });

  it("sends nothing when the secret can't be made", async () => {
    const { handler, emails } = await loadEdgeHandler(fn, world({ tokenFails: true }));
    await postJson(handler, body, headers);
    expect(emails).toEqual([]);
  });

  it("makes no second secret for someone already invited", async () => {
    const { handler, emails, supabase } = await loadEdgeHandler(fn, world({ duplicate: true }));
    const { status } = await postJson(handler, body, headers);
    expect(status).toBe(200);
    expect(emails).toEqual([]);
    expect(supabase.rpcNames()).not.toContain("issue_review_request_token");
  });
});

describe("the database side", () => {
  const sql = readFileSync("supabase/migrations/20261224173000_separate_review_link_secret.sql", "utf8").replace(/^\s*--.*$/gm, "");

  it("keeps the secrets, and the way to make one, for the server", () => {
    expect(sql).toContain("ALTER TABLE public.review_request_tokens ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("REVOKE ALL ON TABLE public.review_request_tokens FROM PUBLIC, anon, authenticated;");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.issue_review_request_token(uuid) FROM PUBLIC, anon, authenticated;");
  });

  it("never looks an invitation up by the value in the link", () => {
    expect(sql).not.toMatch(/WHERE id = p_request_id/);
    expect(sql.match(/token_hash = sha256\(convert_to\(p_request_id::text, 'UTF8'\)\)/g)).toHaveLength(2);
  });

  it("leaves writing invitations and the invited label to the server", () => {
    expect(sql).toContain("REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.review_requests FROM PUBLIC, anon, authenticated;");
    expect(sql.match(/AND review_request_id IS NULL/g)).toHaveLength(2);
  });
});
