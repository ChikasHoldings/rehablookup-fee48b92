-- Security (2026-12-24): the staff sign-in risk check is run by the server only.
--
-- What
--   EXECUTE on assess_login_risk is kept for the service role and removed for everyone else. Its
--   only caller is the assess-login-risk server function, which uses the service role and asks only
--   about the signed-in caller. The database function itself is unchanged.
--
-- Rollback: supabase/rollbacks/20261224170000_lock_login_risk_check.sql

REVOKE EXECUTE ON FUNCTION public.assess_login_risk(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assess_login_risk(uuid, text, text, text, text) TO service_role;
