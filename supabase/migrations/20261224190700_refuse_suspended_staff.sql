-- Suspended staff (2026-12-24): suspending a staff account takes effect in every row rule at once.
--
-- user_is_admin(), is_super_admin() and can_moderate_users() already look at admin_user_profiles.status.
-- has_role(), is_admin() and has_admin_role() now look at it too. Rules that read user_roles directly see
-- it through that table's own rule, which no longer shows a suspended person their staff row.
--
-- Active staff, providers and visitors get the same answers as before. purge_provider_data() and
-- registry_closing_blockers() read user_roles as the owner, so a suspended staff account still counts
-- as staff there and can't be removed by mistake.
--
-- Rollback: supabase/rollbacks/20261224190700_refuse_suspended_staff.sql

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  ) AND (_role <> 'admin' OR NOT EXISTS (
    SELECT 1 FROM public.admin_user_profiles
    WHERE user_id = _user_id AND status = 'suspended'
  ))
$function$;

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = 'admin'
  ) AND NOT EXISTS (
    SELECT 1 FROM public.admin_user_profiles
    WHERE user_id = p_user_id AND status = 'suspended'
  );
$function$;

CREATE OR REPLACE FUNCTION public.has_admin_role(_user_id uuid, _admin_role admin_role_type)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_user_profiles
    WHERE user_id = _user_id AND admin_role = _admin_role AND status <> 'suspended'
  )
$function$;

ALTER POLICY user_roles_select_consolidated ON public.user_roles
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::app_role)
    OR (user_id = (SELECT auth.uid()) AND role <> 'admin'::app_role)
  );
