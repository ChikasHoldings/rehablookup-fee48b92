// @vitest-environment node
/** The "profile complete" email is sent only for someone who can edit the facility. */
import { describe, expect, it } from "vitest";
import { loadEdgeHandler, postJson, type SupabaseStubOptions } from "./helpers/edgeFunctionHarness";

const FN = "supabase/functions/send-profile-complete-email/index.ts";
const FACILITY = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EDITOR = "22222222-2222-4222-8222-222222222222";
const signedIn = { authorization: "Bearer session" };
const body = { facilityId: FACILITY };

const world = (o: { user?: string | null; canEdit?: boolean; rpcFails?: boolean; done?: boolean } = {}): SupabaseStubOptions => ({
  onGetUser: () => (o.user === null ? null : { id: o.user ?? EDITOR }),
  onRpc: (name) => {
    if (name !== "user_can_edit_facility") return {};
    return o.rpcFails ? { error: { message: "down" } } : { data: o.canEdit ?? true };
  },
  onSelect: (table) => {
    if (table === "facilities") {
      return { data: { name: "Hope <b>& Co</b>", user_id: "owner", profile_completion_celebrated: o.done ?? false } };
    }
    if (table === "profiles") return { data: { email: "owner@example.test", first_name: "Jo" } };
    return { data: null };
  },
});

describe("who may ask for the profile complete email", () => {
  it.each([
    ["nobody signed in", world(), {}, 401],
    ["a session that isn't valid", world({ user: null }), signedIn, 401],
    ["an account that can't edit the facility", world({ canEdit: false }), signedIn, 403],
    ["a failed access check", world({ rpcFails: true }), signedIn, 403],
  ])("refuses %s and reads nothing about the facility", async (_name, options, headers, expected) => {
    const { handler, emails, supabase } = await loadEdgeHandler(FN, options);
    const { status } = await postJson(handler, body, headers as Record<string, string>);
    expect(status).toBe(expected);
    expect(emails).toHaveLength(0);
    expect(supabase.selectedTables()).toEqual([]);
    expect(supabase.calls.filter((c) => c.kind === "update")).toEqual([]);
  });

  it("checks the signed-in account, not one named in the request", async () => {
    const { handler, supabase } = await loadEdgeHandler(FN, world());
    await postJson(handler, { ...body, user_id: "someone-else" }, signedIn);
    expect(supabase.calls.find((c) => c.target === "user_can_edit_facility")?.payload).toEqual({ _facility_id: FACILITY, _user_id: EDITOR });
  });

  it("sends one email to the owner, with names shown as text", async () => {
    const { handler, emails, logs } = await loadEdgeHandler(FN, world());
    const { status } = await postJson(handler, body, signedIn);
    expect(status).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0].to).toEqual(["owner@example.test"]);
    expect(emails[0].html).toContain("Hope &lt;b&gt;&amp; Co&lt;/b&gt;");
    expect(emails[0].html).not.toContain("Hope <b>");
    expect(logs.filter((l) => l.includes("[PROFILE-COMPLETE]")).join("\n")).not.toContain("owner@example.test");
  });

  it("sends nothing twice", async () => {
    const { handler, emails } = await loadEdgeHandler(FN, world({ done: true }));
    expect((await postJson(handler, body, signedIn)).status).toBe(200);
    expect(emails).toHaveLength(0);
  });
});
