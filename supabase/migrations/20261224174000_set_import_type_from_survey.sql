-- Imports (2026-12-24): a new listing's type comes from the survey, and an import is never saved as verified.
--
-- Why
--   promote_eligible_clusters() and promote_quality_two_source_clusters() turn staged directory
--   records into listings. Both set facility_type from the facility's name, and gave every name
--   without a keyword 'Outpatient Program', even where the survey reports only overnight care.
--   20261223173000 corrected the 334 listings that came out wrong; this corrects the cause.
--   Both also saved the new listing as verified. The rule on facilities.verified (since
--   20260720000000) refuses that for an unclaimed import, so today every import stops with an error.
--
-- What
--   1. imported_facility_type(cluster, name): a keyword in the name gives the type, as before.
--      Where there is none, the survey's Service Setting answers decide, by the rule of
--      20261223173000: overnight care and no outpatient care or partial hospitalization gives
--      'Residential Treatment Center', or 'Detox Center' where residential detox is the only stay.
--      Everything else stays 'Outpatient Program'.
--   2. Both functions use it, and save the listing with verified = false. Nothing else in them
--      changes. New listings still start as 'pending', for staff to approve.
--
-- Not changed
--   No listing is touched, and nothing is imported. Neither function runs on a schedule and no site
--   code calls them. A survey that reports only hospital inpatient care still gives
--   'Outpatient Program', because the type list has no hospital type; that is the owner's decision.
--
-- Rollback: supabase/rollbacks/20261224174000_set_import_type_from_survey.sql

CREATE FUNCTION public.imported_facility_type(p_cluster_id uuid, p_name text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_type text;
  v_settings text;
BEGIN
  v_type := CASE
    WHEN p_name ~* '\m(telehealth|virtual|online|remote|tele.med)\M' THEN 'Telehealth/Virtual'
    WHEN p_name ~* '\mdetox\M'                                       THEN 'Detox Center'
    WHEN p_name ~* '\m(residential|rtc|inpatient)\M'                 THEN 'Residential Treatment Center'
    WHEN p_name ~* '\msober living\M'                                THEN 'Sober Living'
    WHEN p_name ~* '\mluxury\M'                                      THEN 'Luxury Rehab'
    WHEN p_name ~* '\m(php|partial hospitalization)\M'               THEN 'Partial Hospitalization (PHP)'
    WHEN p_name ~* '\m(iop|intensive outpatient)\M'                  THEN 'Intensive Outpatient (IOP)'
    WHEN p_name ~* '\mdual diagnosis\M'                              THEN 'Dual Diagnosis'
    ELSE 'Outpatient Program'
  END;

  IF v_type <> 'Outpatient Program' OR p_name ~* 'outpatient' THEN
    RETURN v_type;
  END IF;

  -- a facility merged from several survey records reports the settings of all of them
  SELECT string_agg(e ->> 'f3', '; ') INTO v_settings
    FROM public.staged_samhsa st
   CROSS JOIN LATERAL jsonb_array_elements(st.services) AS e
   WHERE st.cluster_id = p_cluster_id
     AND (e ->> 'f1') = 'Service Setting';

  IF v_settings ~* 'residential' AND v_settings !~* 'outpatient|partial hospitalization' THEN
    IF v_settings ~* 'long-term residential|short-term residential'
       OR v_settings !~* 'residential detoxification' THEN
      RETURN 'Residential Treatment Center';
    END IF;
    RETURN 'Detox Center';
  END IF;

  RETURN v_type;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.imported_facility_type(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.imported_facility_type(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.promote_eligible_clusters(p_dry_run boolean DEFAULT true)
 RETURNS TABLE(action text, out_cluster_id uuid, out_facility_name text, out_city text, out_state text, out_phone text, out_source_count integer, out_existing_facility_id uuid, out_generated_slug text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  c record;
  v_existing uuid;
  v_slug text;
  v_facility_id uuid;
  v_facility_type text;
  v_name text;
BEGIN
  FOR c IN
    SELECT * FROM public.facility_match_clusters
    WHERE promotion_decision = 'auto_eligible'
    ORDER BY (match_signals->>'distinct_count')::int DESC, cluster_key
  LOOP
    IF c.winning_name IS NULL OR c.winning_street IS NULL OR c.winning_city IS NULL
       OR c.winning_state IS NULL OR c.winning_zip IS NULL THEN
      RETURN QUERY SELECT 'SKIP_MISSING_DATA'::text, c.id, c.winning_name, c.winning_city, c.winning_state, c.winning_phone,
        (c.match_signals->>'distinct_count')::int, NULL::uuid, NULL::text;
      IF NOT p_dry_run THEN
        UPDATE public.facility_match_clusters
        SET promotion_decision = 'pending_review', rejected_reason = 'missing required fields'
        WHERE id = c.id;
      END IF;
      CONTINUE;
    END IF;

    -- Clean name: strip "DBA:..." and "T/A..." suffixes, parenthetical acronyms, truncate to 100
    v_name := c.winning_name;
    v_name := regexp_replace(v_name, '\s*(DBA:|T/A|d/b/a).*$', '', 'i');  -- strip DBA suffixes
    v_name := regexp_replace(v_name, '\s*\([A-Z0-9\-]+\)\s*$', '', '');    -- strip trailing acronyms like (KVSAP-TC)
    v_name := trim(v_name);
    IF length(v_name) > 100 THEN
      v_name := substring(v_name from 1 for 97) || '...';
    END IF;
    IF length(v_name) < 2 THEN
      v_name := substring(c.winning_name from 1 for 100);  -- fallback
    END IF;

    SELECT f.id INTO v_existing
    FROM public.facilities f
    WHERE public.normalize_phone(f.phone) = public.normalize_phone(c.winning_phone)
      AND public.normalize_phone(f.phone) IS NOT NULL
    LIMIT 1;

    IF v_existing IS NOT NULL THEN
      RETURN QUERY SELECT 'SKIP_DUPLICATE_OF_EXISTING'::text, c.id, v_name, c.winning_city, c.winning_state, c.winning_phone,
        (c.match_signals->>'distinct_count')::int, v_existing, NULL::text;
      IF NOT p_dry_run THEN
        UPDATE public.facility_match_clusters
        SET promotion_decision = 'superseded', promoted_to_facility_id = v_existing,
            review_notes = 'matched existing facility by phone'
        WHERE id = c.id;
      END IF;
      CONTINUE;
    END IF;

    v_facility_type := public.imported_facility_type(c.id, v_name);

    v_slug := lower(regexp_replace(v_name, '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || lower(regexp_replace(c.winning_city, '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || lower(c.winning_state);
    v_slug := regexp_replace(v_slug, '^-+|-+$', '', 'g');
    v_slug := substring(v_slug from 1 for 90) || '-' || substring(c.id::text from 1 for 8);

    IF p_dry_run THEN
      RETURN QUERY SELECT 'WOULD_PROMOTE'::text, c.id, v_name, c.winning_city, c.winning_state, c.winning_phone,
        (c.match_signals->>'distinct_count')::int, NULL::uuid, v_slug;
    ELSE
      INSERT INTO public.facilities (
        name, facility_type, phone, website, address, city, state, zip_code,
        status, data_source, slug, verified
      )
      VALUES (
        v_name, v_facility_type, c.winning_phone, c.winning_website,
        c.winning_street, c.winning_city, c.winning_state, c.winning_zip,
        'pending', 'samhsa_import', v_slug, false
      )
      RETURNING id INTO v_facility_id;

      UPDATE public.facility_match_clusters
      SET promotion_decision = 'promoted', promoted_to_facility_id = v_facility_id, promoted_at = now()
      WHERE id = c.id;

      RETURN QUERY SELECT 'PROMOTED'::text, c.id, v_name, c.winning_city, c.winning_state, c.winning_phone,
        (c.match_signals->>'distinct_count')::int, v_facility_id, v_slug;
    END IF;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.promote_quality_two_source_clusters(p_dry_run boolean DEFAULT true)
 RETURNS TABLE(action text, out_cluster_id uuid, out_facility_name text, out_city text, out_state text, out_phone text, out_website text, out_sources text, out_facility_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  c record;
  v_existing uuid;
  v_slug text;
  v_facility_id uuid;
  v_facility_type text;
  v_name text;
  v_sources text;
BEGIN
  FOR c IN
    SELECT *,
      (SELECT array_to_string(array_agg(s ORDER BY s), '+')
       FROM jsonb_array_elements_text(match_signals->'sources') s) AS source_list
    FROM public.facility_match_clusters
    WHERE promotion_decision = 'admin_review'
      -- All required fields populated
      AND winning_name IS NOT NULL
      AND winning_phone IS NOT NULL
      AND winning_website IS NOT NULL
      AND winning_street IS NOT NULL
      AND winning_city IS NOT NULL
      AND winning_state IS NOT NULL
      AND winning_zip IS NOT NULL
      -- Valid website (must have domain after scheme; reject "https://" alone)
      AND length(winning_website) >= 12
      AND winning_website ~ '\.[a-z]'
      -- Source whitelist: at least one addiction-specific source
      AND (match_signals->'sources' ?| ARRAY['samhsa','carf'])
      -- Name blacklist: not obviously non-addiction
      AND winning_name !~* '\m(aba|applied behavior|autism)\M'
      AND winning_name !~* '\mhome (care|health)\M'
      AND winning_name !~* '\m(skilled nursing|nursing facility|nursing home|snf|long.term care)\M'
      AND winning_name !~* '\m(physical|occupational|speech) (therapy|rehab)'
      AND winning_name !~* '\m(eye|vision|optometry|optical|dental|dentist|ortho)\M'
      AND winning_name !~* '\m(cardio|gastro|orthopedic|dermat|gyne|urology|oncology|radiology|chiropract)\M'
      AND winning_name !~* '\m(pediatric|children|childrens)\M'
      AND winning_name !~* '\m(school|college|university|kindergarten)\M'
      AND winning_name !~* '\m(church|ministry|missionary)\M'
      -- Hospital/medical center must explicitly mention addiction/mental health
      AND NOT (
        winning_name ~* '\m(hospital|medical center|health system)\M'
        AND winning_name !~* '\m(recovery|addiction|substance|behavioral|mental|psych|drug|alcohol|sud|detox|opioid|methadone|suboxone|treatment|rehab|wellness)\M'
      )
    ORDER BY
      -- Prefer CARF+SAMHSA (highest quality) then alphabetical
      CASE WHEN match_signals->'sources' ?& ARRAY['samhsa','carf'] THEN 0 ELSE 1 END,
      cluster_key
  LOOP
    v_name := c.winning_name;
    v_name := regexp_replace(v_name, '\s*(DBA:|T/A|d/b/a).*$', '', 'i');
    v_name := regexp_replace(v_name, '\s*\([A-Z0-9\-]+\)\s*$', '', '');
    v_name := trim(v_name);
    IF length(v_name) > 100 THEN v_name := substring(v_name from 1 for 97) || '...'; END IF;
    IF length(v_name) < 2 THEN v_name := substring(c.winning_name from 1 for 100); END IF;

    -- Dedup by phone
    SELECT f.id INTO v_existing
    FROM public.facilities f
    WHERE public.normalize_phone(f.phone) = public.normalize_phone(c.winning_phone)
      AND public.normalize_phone(f.phone) IS NOT NULL
    LIMIT 1;

    v_sources := c.source_list;

    IF v_existing IS NOT NULL THEN
      RETURN QUERY SELECT 'SKIP_DUPLICATE'::text, c.id, v_name, c.winning_city, c.winning_state,
        c.winning_phone, c.winning_website, v_sources, v_existing;
      IF NOT p_dry_run THEN
        UPDATE public.facility_match_clusters
        SET promotion_decision = 'superseded', promoted_to_facility_id = v_existing,
            review_notes = '2-source: matched existing facility by phone'
        WHERE id = c.id;
      END IF;
      CONTINUE;
    END IF;

    v_facility_type := public.imported_facility_type(c.id, v_name);

    v_slug := lower(regexp_replace(v_name, '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || lower(regexp_replace(c.winning_city, '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || lower(c.winning_state);
    v_slug := regexp_replace(v_slug, '^-+|-+$', '', 'g');
    v_slug := substring(v_slug from 1 for 90) || '-' || substring(c.id::text from 1 for 8);

    IF p_dry_run THEN
      RETURN QUERY SELECT 'WOULD_PROMOTE'::text, c.id, v_name, c.winning_city, c.winning_state,
        c.winning_phone, c.winning_website, v_sources, NULL::uuid;
    ELSE
      INSERT INTO public.facilities (
        name, facility_type, phone, website, address, city, state, zip_code,
        status, data_source, slug, verified, admin_notes
      )
      VALUES (
        v_name, v_facility_type, c.winning_phone, c.winning_website,
        c.winning_street, c.winning_city, c.winning_state, c.winning_zip,
        'pending', 'samhsa_import', v_slug, false,
        '2-SOURCE-TIER: ' || v_sources
      )
      RETURNING id INTO v_facility_id;

      UPDATE public.facility_match_clusters
      SET promotion_decision = 'promoted', promoted_to_facility_id = v_facility_id, promoted_at = now()
      WHERE id = c.id;

      RETURN QUERY SELECT 'PROMOTED'::text, c.id, v_name, c.winning_city, c.winning_state,
        c.winning_phone, c.winning_website, v_sources, v_facility_id;
    END IF;
  END LOOP;
END;
$function$;
