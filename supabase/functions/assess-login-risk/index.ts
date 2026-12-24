import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2?target=denonext";
import { checkRateLimit, logRateLimitAttempt, rateLimitResponse } from "../_shared/rate-limit.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-forwarded-for, x-real-ip, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // People can only ask about their own account: the id comes from the verified session, and a
    // userId in the body is ignored.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    const userId = token ? (await supabase.auth.getUser(token)).data?.user?.id : undefined;
    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Sign in required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { deviceTokenHash, browser, os } = await req.json();

    // Extract client IP
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfConnectingIp = req.headers.get('cf-connecting-ip');
    let clientIp = 'unknown';
    if (cfConnectingIp) clientIp = cfConnectingIp;
    else if (forwardedFor) clientIp = forwardedFor.split(',')[0].trim();
    else if (realIp) clientIp = realIp;

    // Rate limiting: max 30 login risk assessments per user per 10 minutes
    const rateLimitResult = await checkRateLimit(supabase, {
      identifier: `user:${userId}`,
      actionType: 'assess_login_risk',
      maxAttempts: 30,
      windowMinutes: 10,
    });
    if (!rateLimitResult.allowed) {
      return rateLimitResponse(corsHeaders);
    }

    const { data, error } = await supabase.rpc('assess_login_risk', {
      p_user_id: userId,
      p_device_token_hash: deviceTokenHash || null,
      p_browser: browser || null,
      p_os: os || null,
      p_ip_address: clientIp,
    });

    await logRateLimitAttempt(supabase, `user:${userId}`, 'assess_login_risk', !error);

    if (error) {
      console.error('[ASSESS-LOGIN-RISK] RPC error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ...data, client_ip: clientIp }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[ASSESS-LOGIN-RISK] Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
