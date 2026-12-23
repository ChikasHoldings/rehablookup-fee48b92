-- Fix (2026-12-23): the Engagement tab counts real visitors only.
--
-- Why
--   provider_events marks each event as automated (is_bot) or staff (is_internal). The provider
--   dashboard, the free-tier teaser and the hourly rollup (refresh_facility_metrics_daily) all
--   leave those out. get_provider_engagement_summary(), which feeds the provider Engagement tab,
--   did not: it counted every event, so its numbers were higher than the dashboard's and included
--   crawlers and staff.
--
-- What
--   The five places that read provider_events (all-time totals, this period, the period before,
--   the per-facility table and the trend chart) now add
--     is_bot = false AND is_internal = false
--   Nothing else changes: same access check, same arguments, same shape of result. Both columns
--   are NOT NULL DEFAULT false. CREATE OR REPLACE keeps the function's owner and grants.
--
-- Rollback
--   supabase/rollbacks/20261223040100_engagement_summary_real_visitors.sql

CREATE OR REPLACE FUNCTION public.get_provider_engagement_summary(p_facility_ids uuid[], p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_owned uuid[];
  v_range_secs bigint;
  v_period_days int;
  v_use_weekly boolean;
  v_bucket_size_days int;
  v_prev_from timestamptz;
  v_prev_to timestamptz;
  v_totals jsonb;
  v_period jsonb;
  v_previous jsonb;
  v_facility_rows jsonb;
  v_daily_rows jsonb;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_facility_ids IS NULL OR array_length(p_facility_ids, 1) IS NULL THEN
    RETURN jsonb_build_object(
      'totals', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'period', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'previous', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'facilityBreakdown', '[]'::jsonb,
      'dailyTrends', '[]'::jsonb,
      'bucketSizeDays', 1
    );
  END IF;

  -- Caller can only request aggregates for facilities they own (or admin).
  IF is_admin(v_caller) THEN
    v_owned := p_facility_ids;
  ELSE
    SELECT array_agg(f.id)
    INTO v_owned
    FROM facilities f
    WHERE f.id = ANY(p_facility_ids)
      AND user_can_access_facility(f.id, v_caller);
  END IF;

  IF v_owned IS NULL OR array_length(v_owned, 1) IS NULL THEN
    RETURN jsonb_build_object(
      'totals', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'period', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'previous', jsonb_build_object('impressions', 0, 'profileViews', 0, 'clickToCalls', 0, 'websiteClicks', 0),
      'facilityBreakdown', '[]'::jsonb,
      'dailyTrends', '[]'::jsonb,
      'bucketSizeDays', 1
    );
  END IF;

  v_range_secs := GREATEST(1, EXTRACT(EPOCH FROM (p_to - p_from))::bigint);
  v_period_days := GREATEST(1, CEIL(v_range_secs::numeric / 86400)::int);
  v_use_weekly := v_period_days > 60;
  v_bucket_size_days := CASE WHEN v_use_weekly THEN 7 ELSE 1 END;
  v_prev_from := p_from - make_interval(secs => v_range_secs);
  v_prev_to := p_from - interval '1 microsecond';

  -- Every count below leaves out events marked automated (is_bot) or staff (is_internal), like the
  -- dashboard and the daily rollup do.
  -- All-time totals across the caller's facilities (no time bound).
  SELECT jsonb_build_object(
    'impressions', COALESCE(SUM((event_type = 'listing_impression')::int), 0),
    'profileViews', COALESCE(SUM((event_type = 'profile_view')::int), 0),
    'clickToCalls', COALESCE(SUM((event_type = 'click_to_call')::int), 0),
    'websiteClicks', COALESCE(SUM((event_type = 'website_click')::int), 0)
  ) INTO v_totals
  FROM provider_events
  WHERE facility_id = ANY(v_owned)
    AND is_bot = false AND is_internal = false;

  -- Current-period counts (bounded by p_from / p_to).
  SELECT jsonb_build_object(
    'impressions', COALESCE(SUM((event_type = 'listing_impression')::int), 0),
    'profileViews', COALESCE(SUM((event_type = 'profile_view')::int), 0),
    'clickToCalls', COALESCE(SUM((event_type = 'click_to_call')::int), 0),
    'websiteClicks', COALESCE(SUM((event_type = 'website_click')::int), 0)
  ) INTO v_period
  FROM provider_events
  WHERE facility_id = ANY(v_owned)
    AND created_at >= p_from
    AND created_at <= p_to
    AND is_bot = false AND is_internal = false;

  -- Previous-period counts for growth %.
  SELECT jsonb_build_object(
    'impressions', COALESCE(SUM((event_type = 'listing_impression')::int), 0),
    'profileViews', COALESCE(SUM((event_type = 'profile_view')::int), 0),
    'clickToCalls', COALESCE(SUM((event_type = 'click_to_call')::int), 0),
    'websiteClicks', COALESCE(SUM((event_type = 'website_click')::int), 0)
  ) INTO v_previous
  FROM provider_events
  WHERE facility_id = ANY(v_owned)
    AND created_at >= v_prev_from
    AND created_at <= v_prev_to
    AND is_bot = false AND is_internal = false;

  -- Per-facility breakdown (current window).
  SELECT COALESCE(jsonb_agg(to_jsonb(b)), '[]'::jsonb)
  INTO v_facility_rows
  FROM (
    SELECT
      f.id AS "facilityId",
      f.name AS "facilityName",
      COALESCE(SUM((e.event_type = 'listing_impression')::int), 0)::int AS impressions,
      COALESCE(SUM((e.event_type = 'profile_view')::int), 0)::int AS "profileViews",
      COALESCE(SUM((e.event_type IN ('listing_impression', 'profile_view'))::int), 0)::int AS "listingViews",
      COALESCE(SUM((e.event_type = 'click_to_call')::int), 0)::int AS "clickToCalls",
      COALESCE(SUM((e.event_type = 'website_click')::int), 0)::int AS "websiteClicks"
    FROM facilities f
    LEFT JOIN provider_events e
      ON e.facility_id = f.id
     AND e.created_at >= p_from
     AND e.created_at <= p_to
     AND e.is_bot = false AND e.is_internal = false
    WHERE f.id = ANY(v_owned)
    GROUP BY f.id, f.name
  ) b;

  -- Daily (or weekly) buckets for the trend chart. Bucket boundaries are
  -- aligned to p_to so the rightmost bucket always ends on p_to.
  SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY (d.bucket_end)), '[]'::jsonb)
  INTO v_daily_rows
  FROM (
    SELECT
      gs AS bucket_start,
      gs + make_interval(days => v_bucket_size_days) - interval '1 microsecond' AS bucket_end,
      to_char(gs + make_interval(days => v_bucket_size_days - 1), 'Mon DD') AS date,
      COALESCE(SUM((e.event_type = 'listing_impression')::int), 0)::int AS impressions,
      COALESCE(SUM((e.event_type = 'profile_view')::int), 0)::int AS "profileViews",
      COALESCE(SUM((e.event_type IN ('listing_impression', 'profile_view'))::int), 0)::int AS "listingViews",
      COALESCE(SUM((e.event_type = 'click_to_call')::int), 0)::int AS "clickToCalls",
      COALESCE(SUM((e.event_type = 'website_click')::int), 0)::int AS "websiteClicks"
    FROM generate_series(
      date_trunc('day', p_from),
      date_trunc('day', p_to),
      make_interval(days => v_bucket_size_days)
    ) gs
    LEFT JOIN provider_events e
      ON e.facility_id = ANY(v_owned)
     AND e.created_at >= gs
     AND e.created_at < gs + make_interval(days => v_bucket_size_days)
     AND e.is_bot = false AND e.is_internal = false
    GROUP BY gs
  ) d;

  RETURN jsonb_build_object(
    'totals', v_totals,
    'period', v_period,
    'previous', v_previous,
    'facilityBreakdown', v_facility_rows,
    'dailyTrends', v_daily_rows,
    'bucketSizeDays', v_bucket_size_days,
    'rangeFrom', p_from,
    'rangeTo', p_to
  );
END;
$function$;
