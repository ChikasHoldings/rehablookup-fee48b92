-- Puts back the facility type that 20261223173000 changed, from
-- seo_recovery_backup.facility_type_survey_stays_20261223. A facility that has been claimed since,
-- or whose type has been changed again since, is left as it is now.

BEGIN;

UPDATE public.facilities f
   SET facility_type = b.old_facility_type
  FROM seo_recovery_backup.facility_type_survey_stays_20261223 b
 WHERE f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.facility_type = b.new_facility_type;

COMMIT;
