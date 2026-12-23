-- Undoes 20261223040400: the build-made listing views count as real visitors again, and
-- facility_metrics_daily gets back the impressions it had. Every event of the recorded sessions
-- was unflagged before the migration, so clearing the flag on all of them restores them exactly.

UPDATE public.provider_events e
   SET is_bot = false
  FROM seo_recovery_backup.provider_events_build_sessions_20261223 b
 WHERE e.session_id = b.session_id
   AND e.is_bot = true;

UPDATE public.facility_metrics_daily m
   SET impressions = b.impressions,
       updated_at = now()
  FROM seo_recovery_backup.facility_metrics_daily_build_days_20261223 b
 WHERE m.facility_id = b.facility_id
   AND m.metric_date = b.metric_date;
