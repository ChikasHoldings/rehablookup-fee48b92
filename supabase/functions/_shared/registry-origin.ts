/**
 * RehabRegistry is a separate product that shares this database. A provider who
 * claims or lists a facility there should hear from RehabRegistry only, so the
 * decision emails here ask first where the work started.
 *
 *   claim    registry_claims has a row as old as the claim itself. A claim that
 *            began on RehabLookup and was later opened on RehabRegistry has a
 *            newer row, and stays RehabLookup's to email.
 *   listing  registry_listing_submissions has a row for the facility.
 */

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseClient = any;

export type DecisionKind = "claim" | "listing";

/** True when the claim (by claim id) or listing (by facility id) started on RehabRegistry. */
export async function startedOnRegistry(svc: SupabaseClient, kind: DecisionKind, id: string): Promise<boolean> {
  const { data, error } = kind === "claim"
    ? await svc.from("registry_claims").select("created_at, facility_claim_requests!inner(created_at)").eq("claim_id", id).maybeSingle()
    : await svc.from("registry_listing_submissions").select("facility_id").eq("facility_id", id).maybeSingle();
  if (error) {
    // Unknown origin: carry on as RehabLookup's own, so its providers never miss an email.
    console.error("[REGISTRY-ORIGIN] lookup failed", error.message);
    return false;
  }
  if (!data) return false;
  return kind === "listing" || Date.parse(data.created_at) <= Date.parse(data.facility_claim_requests.created_at);
}

/** Has RehabRegistry send its own email about the decision just saved. False if it couldn't. */
export async function notifyThroughRegistry(kind: DecisionKind, id: string): Promise<boolean> {
  try {
    const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/registry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify({ action: "decision.notify", kind, id }),
    });
    if (!res.ok) console.error("[REGISTRY-ORIGIN] RehabRegistry refused", res.status);
    await res.body?.cancel();
    return res.ok;
  } catch (e) {
    console.error("[REGISTRY-ORIGIN] RehabRegistry unreachable", String(e));
    return false;
  }
}
