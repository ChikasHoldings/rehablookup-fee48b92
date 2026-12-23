-- Data correction (2026-12-23): mark the listing views made by this site's own build as automated.
--
-- Why
--   The build opens the site's pages in a browser to save what crawlers are served
--   (scripts/render-crawler-snapshots.mjs). Until this release that browser sent the same
--   "listing seen" events a visitor's does, and its user agent matched no automated pattern, so
--   provider_events stored them as real visitors: about 4,300 per build, on preview builds too.
--   On 2026-12-23 that was 666,172 of the 742,880 events ever recorded, and the same numbers are
--   in facility_metrics_daily, which facilities see as their listing views.
--   On 22 December all 21,687 events of the day fell inside the five builds of that day.
--
-- Which events
--   A build browser is one session that, within ten minutes, records 100 or more listing
--   impressions for 95 or more different facilities and nothing else: no profile view, no call,
--   no website click. 1,541 sessions fit, all on 23, 24, 28, 29 and 30 November and 22 December.
--   Before 23 November no session fits (the four sessions that large are older, and are left alone).
--   About 19,000 more events on the same days sit in short sessions that cannot be told from real
--   visits. They are left as they are.
--
-- What
--   1. Record the sessions in seo_recovery_backup.provider_events_build_sessions_20261223 and the
--      daily numbers about to change in seo_recovery_backup.facility_metrics_daily_build_days_20261223
--      (both RLS-locked).
--   2. Set is_bot = true on those sessions' events. No event is deleted.
--   3. Recount impressions in facility_metrics_daily for the facility-days those events touched,
--      the way refresh_facility_metrics_daily() counts them. The hourly refresh cannot do this:
--      it only writes days that still have events. Other columns are not touched.
--   The migration stops, changing nothing, if it finds fewer sessions than were counted on
--   2026-12-23 or far more.
--
-- Rollback
--   supabase/rollbacks/20261223040400_flag_build_made_listing_views.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.provider_events_build_sessions_20261223 AS
  SELECT e.session_id,
         min(e.created_at) AS first_event_at,
         max(e.created_at) AS last_event_at,
         count(*)::integer AS events,
         count(DISTINCT e.facility_id)::integer AS facilities,
         now() AS backed_up_at
    FROM public.provider_events e
   WHERE e.session_id IS NOT NULL
   GROUP BY e.session_id
  HAVING min(e.created_at) >= timestamptz '2026-11-23 00:00:00+00'
     AND count(*) >= 100
     AND count(DISTINCT e.facility_id) >= 95
     AND bool_and(e.event_type = 'listing_impression')
     AND NOT bool_or(e.is_bot)
     AND NOT bool_or(e.is_internal)
     AND max(e.created_at) - min(e.created_at) <= interval '10 minutes';

ALTER TABLE seo_recovery_backup.provider_events_build_sessions_20261223 ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  n_sessions integer;
  n_events bigint;
BEGIN
  SELECT count(*), coalesce(sum(events), 0) INTO n_sessions, n_events
    FROM seo_recovery_backup.provider_events_build_sessions_20261223;
  IF n_sessions < 1541 OR n_sessions > 2000 OR n_events < 666172 THEN
    RAISE EXCEPTION 'Expected 1,541 or a few more build sessions (666,172 events), found % (% events). Nothing was changed.',
      n_sessions, n_events;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facility_metrics_daily_build_days_20261223 AS
  SELECT m.*, now() AS backed_up_at
    FROM public.facility_metrics_daily m
   WHERE (m.facility_id, m.metric_date) IN (
     SELECT e.facility_id, e.created_at::date
       FROM public.provider_events e
       JOIN seo_recovery_backup.provider_events_build_sessions_20261223 b ON b.session_id = e.session_id);

ALTER TABLE seo_recovery_backup.facility_metrics_daily_build_days_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

-- 2. The events.
UPDATE public.provider_events e
   SET is_bot = true
  FROM seo_recovery_backup.provider_events_build_sessions_20261223 b
 WHERE e.session_id = b.session_id
   AND e.is_bot = false;

-- 3. The daily numbers facilities see.
UPDATE public.facility_metrics_daily m
   SET impressions = coalesce(r.impressions, 0),
       updated_at = now()
  FROM seo_recovery_backup.facility_metrics_daily_build_days_20261223 b
  LEFT JOIN (
    SELECT e.facility_id, e.created_at::date AS metric_date, count(*)::integer AS impressions
      FROM public.provider_events e
     WHERE e.event_type = 'listing_impression'
       AND e.is_bot = false AND e.is_internal = false
     GROUP BY e.facility_id, e.created_at::date
  ) r ON r.facility_id = b.facility_id AND r.metric_date = b.metric_date
 WHERE m.facility_id = b.facility_id
   AND m.metric_date = b.metric_date
   AND m.impressions IS DISTINCT FROM coalesce(r.impressions, 0);

COMMIT;
