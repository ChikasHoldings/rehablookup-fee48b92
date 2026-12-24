-- Puts review invitations back exactly as they were before 20261224171204.
-- Invitation links sent since then stop working, and the old server functions must be released again.

CREATE OR REPLACE FUNCTION public.get_review_request_by_token(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_request record;
  v_facility record;
BEGIN
  IF p_request_id IS NULL THEN RETURN NULL; END IF;
  SELECT id, facility_id, recipient_name, sent_at, review_submitted_at, expires_at, status
  INTO v_request FROM public.review_requests WHERE id = p_request_id LIMIT 1;
  IF v_request.id IS NULL THEN RETURN NULL; END IF;
  IF v_request.review_submitted_at IS NOT NULL THEN
    RETURN jsonb_build_object('state','submitted','recipient_name',v_request.recipient_name);
  END IF;
  IF v_request.expires_at < now() THEN
    RETURN jsonb_build_object('state','expired','recipient_name',v_request.recipient_name);
  END IF;
  SELECT id, name, slug, city, state, logo_url, has_active_pro(id) AS is_pro
  INTO v_facility FROM public.facilities
  WHERE id = v_request.facility_id AND status = 'approved' AND COALESCE(suspended, false) = false;
  IF v_facility.id IS NULL THEN
    RETURN jsonb_build_object('state','expired','recipient_name',v_request.recipient_name);
  END IF;
  RETURN jsonb_build_object(
    'state','valid','request_id',v_request.id,'recipient_name',v_request.recipient_name,
    'facility', jsonb_build_object(
      'id',v_facility.id,'name',v_facility.name,'slug',v_facility.slug,
      'city',v_facility.city,'state',v_facility.state,'logo_url',v_facility.logo_url,
      'is_pro',v_facility.is_pro,
      'profile_url','https://rehablookup.com/center/' || v_facility.slug
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_review_via_token(p_request_id uuid, p_rating integer, p_review_text text, p_reviewer_display_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_request record;
  v_review_id uuid;
  v_text text;
  v_name text;
BEGIN
  IF p_request_id IS NULL THEN RAISE EXCEPTION 'Missing request id'; END IF;
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN RAISE EXCEPTION 'Rating must be 1-5'; END IF;
  v_text := btrim(coalesce(p_review_text, ''));
  v_name := btrim(coalesce(p_reviewer_display_name, ''));
  IF length(v_text) > 2000 THEN RAISE EXCEPTION 'Review text too long (2000 char max)'; END IF;
  IF length(v_name) = 0 OR length(v_name) > 80 THEN RAISE EXCEPTION 'Display name must be 1..80 chars'; END IF;
  SELECT id, facility_id, review_submitted_at, expires_at
  INTO v_request FROM public.review_requests WHERE id = p_request_id FOR UPDATE;
  IF v_request.id IS NULL THEN RAISE EXCEPTION 'Invalid link'; END IF;
  IF v_request.review_submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Review already submitted for this link'; END IF;
  IF v_request.expires_at < now() THEN RAISE EXCEPTION 'This link has expired'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.facilities
    WHERE id = v_request.facility_id AND status = 'approved' AND COALESCE(suspended, false) = false
  ) THEN RAISE EXCEPTION 'Facility unavailable'; END IF;
  INSERT INTO public.facility_reviews (facility_id, user_id, review_request_id, rating, review_text, reviewer_display_name, status)
  VALUES (v_request.facility_id, NULL, p_request_id, p_rating, NULLIF(v_text,''), v_name, 'pending')
  RETURNING id INTO v_review_id;
  UPDATE public.review_requests
  SET review_submitted_at = now(), status='submitted', updated_at = now()
  WHERE id = p_request_id;
  RETURN jsonb_build_object('review_id',v_review_id,'state','submitted');
END;
$function$;

DROP FUNCTION public.issue_review_request_token(uuid);
DROP TABLE public.review_request_tokens;

GRANT INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.review_requests TO anon, authenticated;

DROP POLICY "Authenticated users can insert reviews" ON public.facility_reviews;
DROP POLICY facility_reviews_update_consolidated ON public.facility_reviews;
CREATE POLICY "Authenticated users can insert reviews" ON public.facility_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND facility_id IN (SELECT facilities.id FROM public.facilities WHERE facilities.status = 'approved')
    AND NOT public.user_owns_facility(facility_id, (SELECT auth.uid()))
    AND status = 'pending'
  );
CREATE POLICY facility_reviews_update_consolidated ON public.facility_reviews
  FOR UPDATE
  USING (
    public.can_moderate_users((SELECT auth.uid()))
    OR ((SELECT auth.uid()) = user_id AND status = 'pending')
  )
  WITH CHECK (
    public.can_moderate_users((SELECT auth.uid()))
    OR ((SELECT auth.uid()) = user_id AND status = 'pending')
  );
