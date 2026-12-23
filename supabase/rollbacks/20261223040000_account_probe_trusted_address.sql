-- Restores _account_probe_allowed() as it was before 20261223040000: the address is taken from
-- x-forwarded-for first again. Changes no rows.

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

  v_ip := coalesce(
    split_part(v_headers ->> 'x-forwarded-for', ',', 1),
    v_headers ->> 'cf-connecting-ip',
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
