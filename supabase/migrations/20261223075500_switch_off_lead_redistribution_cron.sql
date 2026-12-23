-- Operations (2026-12-23): switch off the cron job that still calls the retired
-- process-lead-redistribution edge function.
--
-- Why
--   process_lead_redistribution (every 30 minutes) calls
--   scheduled.call_edge_function('process-lead-redistribution'). That function belonged to the
--   per-lead-sale product: exclusive windows, and unfulfilled leads rotated to other facilities
--   for resale. The product was retired in the flat-fee rebuild and the function was removed
--   from this repository. submit-qualified-lead must never call it and no longer sets
--   exclusive_until or extended_until, which the function selects on.
--   The job itself was left running. 20260901000200 flagged it and deliberately did not sweep
--   it up ("belongs to the upcoming provider retirement pass").
--   In production the function is still deployed. Each of its 48 runs in the 24 hours before
--   this change logged redistributedCount 0, notificationsSent 0, expiredCount 0: the three
--   rows in leads have no exclusive_until. Its last version in this repository inserts
--   lead_distributions rows and emails providers about redistributed leads, so it could act for
--   a retired product if a lead ever matched.
--   The owner decided on 2026-12-23 to switch the job off.
--
-- What
--   Sets the job inactive with cron.alter_job. It is not unscheduled: the row, its schedule and
--   its command stay in cron.job, so the admin "Scheduled jobs" card shows it as "paused" and
--   the rollback is one statement. Nothing else changes: no other job, no table, no row. The
--   edge function stays deployed.
--   A silent no-op where the job does not exist.
--
-- Rollback: supabase/rollbacks/20261223075500_switch_off_lead_redistribution_cron.sql
--
-- Verification (run after deploy; expect one row with active = false):
--   select jobid, jobname, schedule, active
--     from cron.job
--    where jobname = 'process_lead_redistribution';

SELECT cron.alter_job(job_id := j.jobid, active := false)
  FROM cron.job j
 WHERE j.jobname = 'process_lead_redistribution';
