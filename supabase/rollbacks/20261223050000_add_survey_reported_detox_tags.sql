-- Takes away the "Detoxification" tags that 20261223050000 added and puts back the descriptions it
-- changed, from seo_recovery_backup.facility_detox_tags_added_20261223. Only the tag rows that
-- migration inserted are removed. A facility that has been claimed since keeps its tag and its
-- description as they are now.

DELETE FROM public.facility_services s
 USING seo_recovery_backup.facility_detox_tags_added_20261223 b, public.facilities f
 WHERE s.id = b.service_id
   AND f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL;

UPDATE public.facilities f
   SET description = b.description
  FROM seo_recovery_backup.facility_detox_tags_added_20261223 b
 WHERE f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.description IS DISTINCT FROM b.description;
