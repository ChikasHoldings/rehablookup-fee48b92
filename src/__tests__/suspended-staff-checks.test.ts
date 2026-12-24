import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const DIR = "supabase/migrations";
const migrations = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(`${DIR}/${f}`, "utf8"));

/** The body of the last migration that defines this function. */
function latest(name: string): string {
  const re = new RegExp(`CREATE (?:OR REPLACE )?FUNCTION (?:public\\.)?${name}\\s*\\([\\s\\S]*?AS (\\$\\w*\\$)([\\s\\S]*?)\\1`, "gi");
  const bodies = migrations.flatMap((sql) => [...sql.matchAll(re)].map((m) => m[2]));
  expect(bodies.length, `${name} is defined in a migration`).toBeGreaterThan(0);
  return bodies[bodies.length - 1];
}

describe("staff checks refuse a suspended account", () => {
  it.each(["has_role", "is_admin", "has_admin_role", "user_is_admin", "is_super_admin", "can_moderate_users"])(
    "%s looks at the account's status",
    (name) => expect(latest(name)).toMatch(/suspended|status\s*=\s*'active'/),
  );

  it("hides a suspended person's own staff row, which some row rules read directly", () => {
    const rules = migrations.flatMap((sql) => [...sql.matchAll(/(?:CREATE|ALTER) POLICY "?user_roles_select_consolidated"?[\s\S]*?;/g)].map((m) => m[0]));
    expect(rules[rules.length - 1]).toMatch(/user_id = \(SELECT auth\.uid\(\)\) AND role <> 'admin'/);
  });
});
