-- Email confirmation (2026-12-24): is_email_verified() answers a signed-in person about their own email.
--
-- Who uses it
--   * submit-qualified-lead, with the service role, about the email on an inquiry. Not changed.
--   * The review form, for the signed-in person's own email. Same answer as before.
-- Nothing else calls it: no policy, view or other function, and no page for visitors who aren't signed in.
--
-- Rollback: supabase/rollbacks/20261224184154_scope_email_confirmation_answer.sql

CREATE OR REPLACE FUNCTION public.is_email_verified(p_email text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (auth.role() IS DISTINCT FROM 'authenticated' OR LOWER(p_email) = LOWER(auth.jwt() ->> 'email'))
  AND EXISTS (
    SELECT 1 FROM public.email_verification_codes
    WHERE email = LOWER(p_email)
    AND verified = true
  );
$function$;

REVOKE ALL ON FUNCTION public.is_email_verified(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_email_verified(text) TO authenticated, service_role;
