-- Puts back the "Detoxification" tags and the descriptions that 20261223040300 changed, from
-- seo_recovery_backup.facility_detox_tags_20261223. A facility that has been claimed since keeps
-- its description as it is now. Run supabase/rollbacks/20261223040200_samhsa_detox_tag_from_survey.sql
-- as well only if the old import rule is wanted back too.

INSERT INTO public.facility_services (id, facility_id, service_name, created_at)
SELECT b.service_id, b.facility_id, b.service_name, b.service_created_at
  FROM seo_recovery_backup.facility_detox_tags_20261223 b
  JOIN public.facilities f ON f.id = b.facility_id
 WHERE NOT EXISTS (
   SELECT 1 FROM public.facility_services s
    WHERE s.facility_id = b.facility_id AND s.service_name = b.service_name);

UPDATE public.facilities f
   SET description = b.description
  FROM seo_recovery_backup.facility_detox_tags_20261223 b
 WHERE f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.description IS DISTINCT FROM b.description;
