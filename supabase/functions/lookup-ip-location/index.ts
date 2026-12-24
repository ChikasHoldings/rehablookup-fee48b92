import { requireAdmin } from "../_shared/require-admin.ts";

// Used by the staff security page only. Each lookup spends a small shared allowance at ip-api.com.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface IpLookupResult {
  query: string;
  country: string;
  countryCode: string;
  region: string;
  regionName: string;
  city: string;
  zip: string;
  lat: number;
  lon: number;
  timezone: string;
  isp: string;
  org: string;
  as: string;
  status: string;
  message?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.response;

    const { ip } = await req.json();

    // It becomes part of the lookup's address below, so nothing but an IP address may pass.
    if (ip !== 'localhost' && (typeof ip !== 'string' || !/^(?:\d{1,3}(?:\.\d{1,3}){3}|(?=[^:]*:[^:]*:)[0-9a-fA-F:.]{2,45})$/.test(ip))) {
      return new Response(
        JSON.stringify({ error: 'A valid IP address is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Skip lookup for localhost/private IPs
    if (ip === '127.0.0.1' || ip === 'localhost' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      return new Response(
        JSON.stringify({
          ip,
          city: 'Local',
          regionName: 'Network',
          country: 'Private',
          countryCode: '--',
          isp: 'Local Network',
          status: 'success'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use ip-api.com (free, no API key required, 45 requests per minute)
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query`);
    
    if (!response.ok) {
      throw new Error(`IP API returned status ${response.status}`);
    }

    const data: IpLookupResult = await response.json();

    if (data.status === 'fail') {
      return new Response(
        JSON.stringify({
          ip,
          city: 'Unknown',
          regionName: '',
          country: 'Unknown',
          countryCode: '--',
          isp: '',
          status: 'fail',
          message: data.message || 'IP lookup failed'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        ip: data.query || ip,
        city: data.city || 'Unknown',
        regionName: data.regionName || '',
        country: data.country || 'Unknown',
        countryCode: data.countryCode || '--',
        region: data.region || '',
        zip: data.zip || '',
        lat: data.lat,
        lon: data.lon,
        timezone: data.timezone || '',
        isp: data.isp || '',
        org: data.org || '',
        as: data.as || '',
        status: 'success'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('IP lookup error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to lookup IP location',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
