-- Switches the process_lead_redistribution cron job back on, as it was before 20261223075500
-- (every 30 minutes, calling scheduled.call_edge_function('process-lead-redistribution')).
-- The schedule and the command were never changed, so setting it active again restores it.
-- A silent no-op where the job does not exist.

SELECT cron.alter_job(job_id := j.jobid, active := true)
  FROM cron.job j
 WHERE j.jobname = 'process_lead_redistribution';
