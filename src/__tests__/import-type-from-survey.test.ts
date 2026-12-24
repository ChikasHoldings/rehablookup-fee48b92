/**
 * Imported listings take their type from the directory's survey where the name says nothing, and are
 * never saved as verified. Both import functions must share the one rule.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/20261224174000_set_import_type_from_survey.sql", "utf8").replace(/^\s*--.*$/gm, "");
const part = (name: string) => {
  const from = sql.indexOf(`FUNCTION public.${name}(`);
  expect(from).toBeGreaterThan(-1);
  return sql.slice(from, sql.indexOf("$function$;", from));
};

describe.each(["promote_eligible_clusters", "promote_quality_two_source_clusters"])("%s", (name) => {
  const body = part(name);

  it("asks the shared rule for the type and keeps no guess of its own", () => {
    expect(body).toContain("v_facility_type := public.imported_facility_type(c.id, v_name);");
    expect(body).not.toContain("'Outpatient Program'");
  });

  it("saves the listing unverified and waiting for staff", () => {
    expect(body).toContain("'pending', 'samhsa_import', v_slug, false");
    expect(body).not.toMatch(/v_slug, true/);
  });
});

describe("the shared rule", () => {
  const body = part("imported_facility_type");

  it("reads the survey's care setting, and nothing else in the survey", () => {
    expect(body).toContain("(e ->> 'f1') = 'Service Setting'");
    expect(body).toContain("v_settings !~* 'outpatient|partial hospitalization'");
  });

  it("can be run by the server only", () => {
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.imported_facility_type(uuid, text) FROM PUBLIC, anon, authenticated;");
  });
});
