import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const DIR = "supabase/migrations";
const sql = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()
  .map((f) => readFileSync(`${DIR}/${f}`, "utf8").replace(/--[^\n]*/g, "")).join("\n");
const last = (re: RegExp) => [...sql.matchAll(re)].pop()?.[0] ?? "";

describe("public listing data", () => {
  it("never sends a facility's email", () => {
    const view = last(/CREATE OR REPLACE VIEW public\.public_facilities AS[\s\S]*?;/g);
    expect(view).toContain("NULL::text AS email");
    expect(view).not.toMatch(/^\s*email,/m);
  });

  it("keeps re-check dates and reasons to the facility's team and staff", () => {
    const rules = [...sql.matchAll(/(CREATE|DROP) POLICY (?:IF EXISTS )?"?(facility_verification_state_\w+)"?[\s\S]*?;/g)];
    const live = new Map<string, string>();
    for (const [text, verb, name] of rules) if (verb === "CREATE") live.set(name, text); else live.delete(name);
    expect(live.has("facility_verification_state_select_public")).toBe(false);
    expect(live.get("facility_verification_state_team_select")).toContain("user_can_access_facility(");
    expect(last(/(?:GRANT|REVOKE)[^;]*facility_badge_recency[^;]*;/g)).toMatch(/^REVOKE ALL/);
  });
});
