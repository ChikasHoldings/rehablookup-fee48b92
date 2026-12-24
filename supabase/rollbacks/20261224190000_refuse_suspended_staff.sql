-- Puts the staff checks back exactly as they were before 20261224190000.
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
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role::text = 'admin'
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
    WHERE user_id = _user_id AND admin_role = _admin_role
  )
$function$;

ALTER POLICY user_roles_select_consolidated ON public.user_roles
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::app_role)
    OR user_id = (SELECT auth.uid())
  );
