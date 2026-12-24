/**
 * RETIRED — 2026-12-24.
 *
 * The inquiry form used to ask this whether an email was confirmed in the last day. The form now
 * remembers that itself while the page is open (src/components/lead-intake/confirmedEmails.ts). A page
 * opened before the change treats this answer as "not confirmed" and sends a code.
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  return new Response(JSON.stringify({ error: "gone", code: "function_retired" }), {
    status: 410,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
