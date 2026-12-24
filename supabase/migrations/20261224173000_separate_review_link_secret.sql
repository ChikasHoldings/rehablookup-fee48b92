-- Review invitations (2026-12-24): the link carries its own secret, known only to the recipient.
--
-- What
--   1. review_request_tokens holds a SHA-256 hash of each link's secret. Only the service role can
--      reach it. The secret itself is never stored.
--   2. issue_review_request_token makes a secret for one invitation and returns it once, to the
--      server function that puts it in the email.
--   3. get_review_request_by_token and submit_review_via_token look an invitation up by that secret,
--      not by its record number. Their signatures and grants are unchanged, so the review page needs
--      no change: p_request_id is the value in the link, and it is handed back as request_id because
--      the page submits what it was given.
--   4. Invitations are written by the server functions only. Facilities keep read access for their
--      history list. No site code writes to the table directly.
--   5. Only submit_review_via_token can mark a review as invited (facility_reviews.review_request_id).
--
-- review_requests and facility_reviews were both empty when this was written, so no link in
-- anyone's inbox stops working.
--
-- Rollback: supabase/rollbacks/20261224173000_separate_review_link_secret.sql

CREATE TABLE public.review_request_tokens (
  token_hash bytea PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.review_requests(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX review_request_tokens_request_id_idx ON public.review_request_tokens (request_id);
COMMENT ON TABLE public.review_request_tokens IS
  'Hashes of the secrets in review invitation links. Service role only: no policies, no client grants.';
ALTER TABLE public.review_request_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.review_request_tokens FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.review_request_tokens TO service_role;

CREATE FUNCTION public.issue_review_request_token(p_request_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_token uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.review_request_tokens (token_hash, request_id)
  VALUES (sha256(convert_to(v_token::text, 'UTF8')), p_request_id);
  RETURN v_token;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.issue_review_request_token(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_review_request_token(uuid) TO service_role;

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
  INTO v_request FROM public.review_requests WHERE id = (
    SELECT t.request_id FROM public.review_request_tokens t
    WHERE t.token_hash = sha256(convert_to(p_request_id::text, 'UTF8'))
  );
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
    'state','valid','request_id',p_request_id,'recipient_name',v_request.recipient_name,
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
  INTO v_request FROM public.review_requests WHERE id = (
    SELECT t.request_id FROM public.review_request_tokens t
    WHERE t.token_hash = sha256(convert_to(p_request_id::text, 'UTF8'))
  ) FOR UPDATE;
  IF v_request.id IS NULL THEN RAISE EXCEPTION 'Invalid link'; END IF;
  IF v_request.review_submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Review already submitted for this link'; END IF;
  IF v_request.expires_at < now() THEN RAISE EXCEPTION 'This link has expired'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.facilities
    WHERE id = v_request.facility_id AND status = 'approved' AND COALESCE(suspended, false) = false
  ) THEN RAISE EXCEPTION 'Facility unavailable'; END IF;
  INSERT INTO public.facility_reviews (facility_id, user_id, review_request_id, rating, review_text, reviewer_display_name, status)
  VALUES (v_request.facility_id, NULL, v_request.id, p_rating, NULLIF(v_text,''), v_name, 'pending')
  RETURNING id INTO v_review_id;
  UPDATE public.review_requests
  SET review_submitted_at = now(), status='submitted', updated_at = now()
  WHERE id = v_request.id;
  RETURN jsonb_build_object('review_id',v_review_id,'state','submitted');
END;
$function$;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.review_requests FROM PUBLIC, anon, authenticated;

DROP POLICY "Authenticated users can insert reviews" ON public.facility_reviews;
DROP POLICY facility_reviews_update_consolidated ON public.facility_reviews;
CREATE POLICY "Authenticated users can insert reviews" ON public.facility_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND facility_id IN (SELECT facilities.id FROM public.facilities WHERE facilities.status = 'approved')
    AND NOT public.user_owns_facility(facility_id, (SELECT auth.uid()))
    AND status = 'pending'
    AND review_request_id IS NULL
  );
CREATE POLICY facility_reviews_update_consolidated ON public.facility_reviews
  FOR UPDATE
  USING (
    public.can_moderate_users((SELECT auth.uid()))
    OR ((SELECT auth.uid()) = user_id AND status = 'pending')
  )
  WITH CHECK (
    public.can_moderate_users((SELECT auth.uid()))
    OR ((SELECT auth.uid()) = user_id AND status = 'pending' AND review_request_id IS NULL)
  );
