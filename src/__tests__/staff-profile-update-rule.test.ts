import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const DIR = "supabase/migrations";
const sql = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(`${DIR}/${f}`, "utf8")).join("\n");
const last = (re: RegExp) => [...sql.matchAll(re)].pop()?.[0] ?? "";

const PROTECTED = [
  "status", "admin_role", "mfa_skip", "mfa_enabled", "force_password_change", "temp_password_hash",
  "temp_password_expires_at", "commission_rate", "employment_type", "hire_date", "created_by",
];

describe("staff saving their own profile", () => {
  it("doesn't read admin_user_profiles from inside its own rule, which Postgres refuses", () => {
    const rule = last(/(?:CREATE|ALTER) POLICY "?admin_user_profiles_update_consolidated"?[\s\S]*?;/g);
    expect(rule).toContain("admin_profile_protected_fields_unchanged(");
    expect(rule).not.toMatch(/FROM\s+(public\.)?admin_user_profiles/i);
  });

  it("still protects the fields only a super admin may change", () => {
    const check = last(/FUNCTION public\.admin_profile_protected_fields_unchanged[\s\S]*?AS (\$\w*\$)[\s\S]*?\1/g);
    expect(check).toMatch(/\bSTABLE\b/);
    for (const field of PROTECTED) {
      expect(check).toContain(`old.${field}`);
      expect(check).toContain(`_new.${field}`);
    }
  });
});
