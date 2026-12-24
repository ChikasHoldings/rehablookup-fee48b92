// @vitest-environment node
/** The address lookup serves the staff security page. It answers staff only, and looks up addresses only. */
import { describe, expect, it } from "vitest";
import { loadEdgeHandler, postJson } from "./helpers/edgeFunctionHarness";

const FN = "supabase/functions/lookup-ip-location/index.ts";
const IP = "203.0.113.5";

async function setup(profile: { status: string } | null = { status: "active" }) {
  const fetched: string[] = [];
  const { handler } = await loadEdgeHandler(
    FN,
    {
      onGetUser: () => ({ id: "u1", email: "staff@example.test" }),
      onSelect: (table) => (table === "admin_user_profiles" ? { data: profile } : {}),
    },
    {},
    (url) => {
      fetched.push(url);
      return new Response(JSON.stringify({ status: "success", query: IP, city: "Austin", country: "United States" }));
    },
  );
  const call = (ip: unknown, headers: Record<string, string> = { Authorization: "Bearer session" }) =>
    postJson(handler, { ip }, headers);
  return { handler, fetched, call };
}

describe("who gets an answer", () => {
  it("answers active staff", async () => {
    const { call, fetched } = await setup();
    const { status, json } = await call(IP);
    expect(status).toBe(200);
    expect(json).toMatchObject({ ip: IP, city: "Austin", status: "success" });
    expect(fetched).toHaveLength(1);
    expect(fetched[0]).toMatch(/^http:\/\/ip-api\.com\/json\/203\.0\.113\.5\?fields=/);
  });

  it("refuses a caller who isn't signed in", async () => {
    const { call, fetched } = await setup();
    expect((await call(IP, {})).status).toBe(401);
    expect(fetched).toEqual([]);
  });

  it.each([null, { status: "suspended" }])("refuses a signed-in account with staff profile %j", async (profile) => {
    const { call, fetched } = await setup(profile);
    expect((await call(IP)).status).toBe(403);
    expect(fetched).toEqual([]);
  });

  it("still answers the browser's preflight", async () => {
    const { handler } = await setup();
    expect((await handler(new Request("https://stub.functions.local/x", { method: "OPTIONS" }))).status).toBe(200);
  });
});

describe("what can be looked up", () => {
  it.each(["2001:db8::1", "::1", "2001:0db8:85a3:0000:0000:8a2e:0370:7334", "::ffff:203.0.113.5"])("accepts %s", async (ip) => {
    const { call, fetched } = await setup();
    expect((await call(ip)).status).toBe(200);
    expect(fetched[0]).toContain(`/json/${ip}?`);
  });

  it.each(["", null, 5, "unknown", "../batch", `${IP}/../x`, `${IP}?a=b`, "example.test", `${IP}\n`, { a: 1 }])("refuses %j", async (ip) => {
    const { call, fetched } = await setup();
    expect((await call(ip)).status).toBe(400);
    expect(fetched).toEqual([]);
  });

  it.each(["127.0.0.1", "localhost", "192.168.1.4"])("answers %s without asking anyone", async (ip) => {
    const { call, fetched } = await setup();
    expect((await call(ip)).json.city).toBe("Local");
    expect(fetched).toEqual([]);
  });
});
