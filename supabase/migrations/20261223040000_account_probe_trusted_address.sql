-- Security fix (2026-12-23): count account probes by the address Supabase's edge saw.
--
-- Why
--   _account_probe_allowed() limits how often one address may ask "does this email have an
--   account?" (is_email_admin, is_email_provider, is_email_seeker): 60 a minute. It took the
--   address from the first entry of x-forwarded-for, and that entry is whatever the caller sent.
--   Checked on production on 2026-12-23: a made-up x-forwarded-for reaches the database exactly
--   as written, so a caller who changed it on every request was never limited.
--   cf-connecting-ip cannot be set by the caller (Cloudflare refuses the request), and a made-up
--   x-real-ip is overwritten. Real requests carry cf-connecting-ip here: registry_track, which
--   reads the same header, recorded 33 different addresses and no empty one in its first day.
--
-- What
--   Only the lines that choose the address change. The limit, the window, the table and the
--   "let the request through if anything fails" behaviour are as before. CREATE OR REPLACE keeps
--   the function's owner and grants.
--
-- Rollback
--   supabase/rollbacks/20261223040000_account_probe_trusted_address.sql

CREATE OR REPLACE FUNCTION public._account_probe_allowed()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_headers json;
  v_ip      text;
  v_window  timestamptz := date_trunc('minute', now());
  v_count   integer;
  v_limit   constant integer := 60;
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    return true;
  end;
  if v_headers is null then
    return true;
  end if;

  -- Set by Supabase's edge on every request. x-forwarded-for is not read: its first entry is
  -- whatever the caller wrote.
  v_ip := coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    v_headers ->> 'x-real-ip'
  );
  v_ip := nullif(btrim(v_ip), '');
  if v_ip is null then
    return true;
  end if;

  insert into public.account_probe_rate (ip, window_start, hits)
       values (v_ip, v_window, 1)
  on conflict (ip, window_start)
       do update set hits = public.account_probe_rate.hits + 1
    returning hits into v_count;

  if random() < 0.005 then
    delete from public.account_probe_rate where window_start < now() - interval '2 hours';
  end if;

  return v_count <= v_limit;
exception when others then
  return true;
end;
$function$;
