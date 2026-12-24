-- Staff profiles (2026-12-24): staff can save their own profile again.
--
-- admin_user_profiles_update_consolidated compared the protected fields by reading admin_user_profiles
-- from inside its own rule. Postgres refuses that ("infinite recursion detected in policy"), so every
-- update by a signed-in staff member failed: photo, notification choices, last sign-in and the two-step
-- login marker. The comparison moves into a function. The protected fields are the same 11 as before,
-- and a suspended person can't change their own profile.
--
-- Rollback: supabase/rollbacks/20261224190719_allow_own_staff_profile_updates.sql

-- STABLE matters: the function has to read the row as it was before the update.
CREATE OR REPLACE FUNCTION public.admin_profile_protected_fields_unchanged(_new public.admin_user_profiles)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_user_profiles old
    WHERE old.id = _new.id
      AND old.user_id = _new.user_id
      AND old.user_id = auth.uid()
      AND old.status <> 'suspended'
      AND (old.status, old.admin_role, old.mfa_skip, old.mfa_enabled, old.force_password_change,
           old.temp_password_hash, old.temp_password_expires_at, old.commission_rate,
           old.employment_type, old.hire_date, old.created_by)
          IS NOT DISTINCT FROM
          (_new.status, _new.admin_role, _new.mfa_skip, _new.mfa_enabled, _new.force_password_change,
           _new.temp_password_hash, _new.temp_password_expires_at, _new.commission_rate,
           _new.employment_type, _new.hire_date, _new.created_by)
  );
$function$;

REVOKE ALL ON FUNCTION public.admin_profile_protected_fields_unchanged(public.admin_user_profiles) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_profile_protected_fields_unchanged(public.admin_user_profiles) TO authenticated, service_role;

ALTER POLICY admin_user_profiles_update_consolidated ON public.admin_user_profiles
  WITH CHECK (
    public.is_super_admin((SELECT auth.uid()))
    OR ((SELECT auth.uid()) = user_id AND public.admin_profile_protected_fields_unchanged(admin_user_profiles.*))
  );
