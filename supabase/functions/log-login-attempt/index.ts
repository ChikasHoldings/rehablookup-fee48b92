/**
 * log-login-attempt: called by the two sign-in pages, before a sign-in (actionType ending in
 * "_precheck") and after it.
 *
 * Anyone can call this, and the caller says what happened, so nothing here may let one person affect
 * another. Limits therefore count only failures reported from the caller's own address, which comes
 * from the platform and not from the request body. Password guessing itself is limited by Supabase Auth.
 *
 * One failed sign-in writes one row. check-brute-force-alerts counts those rows per address.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2?target=denonext";
import { clientIp } from "../_shared/client-ip.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ACTIONS = ["unified_login", "admin_login"];
const PRECHECK = "_precheck";
const WINDOW_MINUTES = 15;
const MAX_PER_EMAIL = 5;
const MAX_PER_ADDRESS = 10;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { identifier, success, actionType } = await req.json();

    const email = typeof identifier === "string" ? identifier.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(400, { error: "A valid email is required" });
    }
    const isPrecheck = typeof actionType === "string" && actionType.endsWith(PRECHECK);
    const action = isPrecheck ? actionType.slice(0, -PRECHECK.length) : actionType;
    if (!ACTIONS.includes(action) || typeof success !== "boolean") {
      return json(400, { error: "Invalid request" });
    }

    const ip = clientIp(req);
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (ip) {
      const { data: isBlocked } = await supabase.rpc("is_identifier_blocked", { p_identifier: ip });
      if (isBlocked) {
        console.log("[LOG-LOGIN-ATTEMPT] Address is blocked");
        return json(403, {
          error: "Access denied",
          blocked: true,
          message: "Your IP address has been temporarily blocked due to suspicious activity.",
        });
      }
    }

    // Seconds until this address may try again, 0 if it may now. A failed lookup never stops a sign-in.
    const secondsToWait = async (): Promise<number> => {
      if (!ip) return 0;
      const { data, error } = await supabase
        .from("rate_limit_log")
        .select("identifier, created_at")
        .eq("action_type", action)
        .eq("success", false)
        .eq("metadata->>ip_address", ip)
        .gte("created_at", new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString())
        .order("created_at", { ascending: false })
        .limit(MAX_PER_ADDRESS);
      if (error) console.error("[LOG-LOGIN-ATTEMPT] Limit lookup failed:", error.message);

      const failures = (data ?? []) as Array<{ identifier: string; created_at: string }>;
      const wait = (rows: typeof failures, max: number) =>
        rows.length < max
          ? 0
          : Math.max(1, Math.ceil((Date.parse(rows[max - 1].created_at) + WINDOW_MINUTES * 60_000 - Date.now()) / 1000));
      return Math.max(
        wait(failures, MAX_PER_ADDRESS),
        wait(failures.filter((f) => f.identifier === email), MAX_PER_EMAIL),
      );
    };

    let retryAfter = await secondsToWait();

    // A precheck only asks. An address that is already over the limit adds no more rows.
    if (!isPrecheck && (success || retryAfter === 0)) {
      const { error } = await supabase.rpc("log_rate_limit_event", {
        p_identifier: email,
        p_action_type: action,
        p_success: success,
        p_metadata: {
          ip_address: ip,
          user_agent: (req.headers.get("user-agent") ?? "unknown").slice(0, 300),
          timestamp: new Date().toISOString(),
        },
      });
      if (error) console.error("[LOG-LOGIN-ATTEMPT] Logging failed:", error.message);
      if (!success) retryAfter = await secondsToWait();
    }

    return json(200, { success: true, rate_limited: retryAfter > 0, retry_after_seconds: retryAfter });
  } catch (error) {
    console.error("[LOG-LOGIN-ATTEMPT] Error:", error);
    return json(500, { error: "Something went wrong" });
  }
});
