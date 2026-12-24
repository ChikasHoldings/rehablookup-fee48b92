-- Puts is_email_verified() back exactly as it was before 20261224184154.
CREATE OR REPLACE FUNCTION public.is_email_verified(p_email text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.email_verification_codes
    WHERE email = LOWER(p_email)
    AND verified = true
  );
$function$;

GRANT EXECUTE ON FUNCTION public.is_email_verified(text) TO PUBLIC, anon, authenticated, service_role;
