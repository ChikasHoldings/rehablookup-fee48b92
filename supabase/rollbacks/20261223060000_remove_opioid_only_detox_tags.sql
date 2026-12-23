-- Puts back the "Detoxification" tags and the descriptions that 20261223060000 changed, from
-- seo_recovery_backup.facility_detox_tags_opioid_only_20261223. A facility that has been claimed
-- since is left as it is now: neither its tags nor its description are touched.

BEGIN;

INSERT INTO public.facility_services (id, facility_id, service_name, created_at)
SELECT b.service_id, b.facility_id, b.service_name, b.service_created_at
  FROM seo_recovery_backup.facility_detox_tags_opioid_only_20261223 b
  JOIN public.facilities f ON f.id = b.facility_id
 WHERE f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM public.facility_services s
      WHERE s.facility_id = b.facility_id AND s.service_name = b.service_name);

UPDATE public.facilities f
   SET description = b.description
  FROM seo_recovery_backup.facility_detox_tags_opioid_only_20261223 b
 WHERE f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.description IS DISTINCT FROM b.description;

COMMIT;
