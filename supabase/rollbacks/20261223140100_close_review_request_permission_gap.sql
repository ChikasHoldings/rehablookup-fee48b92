-- Puts both functions back exactly as they were before 20261223140100.
-- This reopens the gap in create_review_request for facilities with an active Pro subscription,
-- and lets every signed-in person call try_acquire_auto_reload_lock again.

CREATE OR REPLACE FUNCTION public.user_can_edit_facility(_facility_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT public.facility_role(_facility_id, _user_id) IN ('owner', 'manager'); $function$;

GRANT EXECUTE ON FUNCTION public.try_acquire_auto_reload_lock(uuid) TO authenticated;
