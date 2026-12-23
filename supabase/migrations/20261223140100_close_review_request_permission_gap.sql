-- Security (2026-12-23): close two gaps found in the safety review of the shared database.
--
-- Why
--   1. user_can_edit_facility answered "unknown" (NULL), not "no", for a person with no role at
--      a facility: facility_role returns NULL for them, and NULL IN ('owner', 'manager') is NULL.
--      create_review_request tests the helper with IF NOT ..., and IF NOT NULL does not fire, so
--      any signed-in person passed that check for a facility with an active Pro subscription.
--      They could then create review requests in the facility's name and receive the request id
--      that submit_review_via_token accepts without login.
--      No facility had an active Pro subscription and review_requests was empty when this was
--      found, so nothing was created through the gap.
--   2. try_acquire_auto_reload_lock takes a session-level advisory lock for any id it is given
--      and was callable by every signed-in person. No site code, database function or policy
--      calls it. Repeated calls could pile up locks that are not released.
--
-- What
--   1. user_can_edit_facility now answers false where it answered NULL. Its signature, owner,
--      grants and search_path are unchanged. The 14 row-level policies that use it already
--      treat NULL as "no", and none negates it, so nothing changes for them.
--   2. EXECUTE on try_acquire_auto_reload_lock is revoked from PUBLIC, anon and authenticated.
--      The service role keeps it.
--
-- Rollback: supabase/rollbacks/20261223140100_close_review_request_permission_gap.sql

CREATE OR REPLACE FUNCTION public.user_can_edit_facility(_facility_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT COALESCE(public.facility_role(_facility_id, _user_id) IN ('owner', 'manager'), false); $function$;

REVOKE EXECUTE ON FUNCTION public.try_acquire_auto_reload_lock(uuid) FROM PUBLIC, anon, authenticated;
