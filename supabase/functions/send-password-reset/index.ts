// ============================================================================
// send-password-reset v2.0.0
// ----------------------------------------------------------------------------
// Sends a 6-digit OTP for password reset. Replaces the previous magic-link
// flow (admin.generateLink type='recovery') so the product has NO Supabase
// magic-link surface anywhere.
//
// Body: { email }
// Returns: { success: true } (always 200 to prevent email enumeration)
// ============================================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2?target=denonext";
import { Resend } from "https://esm.sh/resend@2.0.0?target=denonext";

const VERSION = "2.0.0";
const OTP_TTL_MIN = 15;
const MAX_RESETS_PER_15MIN = 3;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function sixDigit(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1_000_000).padStart(6, "0");
}

function emailHtml(code: string, minutes: number): string {
  return `<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head>
<body style=\"margin:0;padding:0;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;\">
<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"padding:40px 20px;\"><tr><td align=\"center\">
<table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:480px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);\">
<tr><td style=\"background:#1B365D;padding:36px 32px;text-align:center;\">
<p style=\"margin:0 0 4px 0;font-size:11px;color:rgba(255,255,255,0.8);text-transform:uppercase;letter-spacing:1.5px;\">REHABLOOKUP</p>
<h1 style=\"margin:0;color:#fff;font-size:22px;font-weight:700;\">Reset your password</h1></td></tr>
<tr><td style=\"padding:36px 32px;text-align:center;\">
<p style=\"margin:0 0 24px 0;color:#374151;font-size:15px;line-height:1.6;\">Enter this 6-digit code on the password reset page to choose a new password.</p>
<div style=\"display:inline-block;padding:18px 28px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;\">
<p style=\"margin:0;font-family:'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#1B365D;\">${code}</p></div>
<p style=\"margin:24px 0 0 0;color:#6b7280;font-size:13px;\">Expires in <strong>${minutes} minutes</strong>. If you didn't request this, ignore this email.</p></td></tr>
<tr><td style=\"background:#1B365D;padding:18px;text-align:center;\">
<p style=\"margin:0;color:rgba(255,255,255,0.7);font-size:11px;\">© ${new Date().getFullYear()} RehabLookup</p></td></tr>
</table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const respondOk = () => new Response(JSON.stringify({ success: true, _version: VERSION }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!resendApiKey) {
      console.error("[SEND-PASSWORD-RESET] Missing RESEND_API_KEY");
      return respondOk();
    }

    const { email } = await req.json().catch(() => ({}));
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respondOk();
    const normalized = String(email).toLowerCase().trim();

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from("email_verification_codes")
      .select("id", { count: "exact", head: true })
      .eq("email", normalized)
      .eq("purpose", "password_reset")
      .gte("created_at", fifteenMinAgo);
    if ((count ?? 0) >= MAX_RESETS_PER_15MIN) {
      console.log(`[SEND-PASSWORD-RESET] rate limited ${normalized.substring(0, 3)}***`);
      return respondOk();
    }

    // deno-lint-ignore no-explicit-any
    const { data: usersData } = await (supabase.auth.admin as any).listUsers({
      filter: `email.eq.${normalized}`,
      perPage: 1,
    });
    // deno-lint-ignore no-explicit-any
    const users = (usersData as any)?.users ?? [];
    const user = users.find((u: { email?: string }) => u.email?.toLowerCase() === normalized);
    if (!user) {
      console.log(`[SEND-PASSWORD-RESET] no user for ${normalized.substring(0, 3)}***`);
      return respondOk();
    }

    // Invalidate prior unused reset codes for this email.
    await supabase
      .from("email_verification_codes")
      .update({ expires_at: new Date(0).toISOString() })
      .eq("email", normalized)
      .eq("purpose", "password_reset")
      .eq("verified", false);

    const code = sixDigit();
    const expiresAt = new Date(Date.now() + OTP_TTL_MIN * 60 * 1000).toISOString();
    const { error: insErr } = await supabase.from("email_verification_codes").insert({
      email: normalized,
      code,
      expires_at: expiresAt,
      attempts: 0,
      verified: false,
      purpose: "password_reset",
    });
    if (insErr) {
      console.error("[SEND-PASSWORD-RESET] insert failed", insErr.message);
      return respondOk();
    }

    try {
      const resend = new Resend(resendApiKey);
      // deno-lint-ignore no-explicit-any
      await (resend.emails as any).send({
        from: "RehabLookup <no-reply@rehablookup.com>",
        to: [normalized],
        subject: "Your password reset code",
        html: emailHtml(code, OTP_TTL_MIN),
      });
    } catch (sendErr) {
      console.error("[SEND-PASSWORD-RESET] resend error", String(sendErr));
    }

    return respondOk();
  } catch (error) {
    console.error("[SEND-PASSWORD-RESET] unhandled", error instanceof Error ? error.message : String(error));
    return respondOk();
  }
});
