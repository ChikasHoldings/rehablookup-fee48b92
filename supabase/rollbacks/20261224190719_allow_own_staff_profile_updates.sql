-- Puts the staff profile update rule back exactly as it was before 20261224190719. Staff can't save their own
-- profile while it is in place.

ALTER POLICY admin_user_profiles_update_consolidated ON public.admin_user_profiles
  WITH CHECK (
    public.is_super_admin((SELECT auth.uid()))
    OR (
      (SELECT auth.uid()) = user_id
      AND NOT (status IS DISTINCT FROM (SELECT aup.status FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (admin_role IS DISTINCT FROM (SELECT aup.admin_role FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (mfa_skip IS DISTINCT FROM (SELECT aup.mfa_skip FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (mfa_enabled IS DISTINCT FROM (SELECT aup.mfa_enabled FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (force_password_change IS DISTINCT FROM (SELECT aup.force_password_change FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (temp_password_hash IS DISTINCT FROM (SELECT aup.temp_password_hash FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (temp_password_expires_at IS DISTINCT FROM (SELECT aup.temp_password_expires_at FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (commission_rate IS DISTINCT FROM (SELECT aup.commission_rate FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (employment_type IS DISTINCT FROM (SELECT aup.employment_type FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (hire_date IS DISTINCT FROM (SELECT aup.hire_date FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
      AND NOT (created_by IS DISTINCT FROM (SELECT aup.created_by FROM public.admin_user_profiles aup WHERE aup.user_id = (SELECT auth.uid())))
    )
  );

DROP FUNCTION public.admin_profile_protected_fields_unchanged(public.admin_user_profiles);
