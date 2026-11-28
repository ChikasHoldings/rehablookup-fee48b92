-- Data correction (2026-11-28): two published articles linked to a deleted page.
--
-- Why
--   /resources/medical-visa-addiction-usa had no article of its own (a
--   doorway stub) and is deleted: it answers 410 Gone since Phase 1 batch 9
--   (src/lib/seo/retired.mjs). Two published articles still linked to it:
--     english-speaking-rehab-america  "[Medical visa guidance](…)"
--     best-rehab-usa-foreigners       "[Our visa guide](…) provides detailed information."
--   The visa information on the site is the "Visa Requirements" section of
--   /resources/international-patients-usa-rehab (B-2 visas, supporting
--   documentation), so both links now point there. The second sentence is
--   reworded so it does not promise a detailed guide that does not exist.
--
-- What
--   1. Back up id, slug, content and updated_at of the two rows to
--      seo_recovery_backup.blog_articles_visa_link_20261128 (RLS-locked,
--      not exposed through the Data API).
--   2. Replace only the two link passages.
--   3. updated_at is kept: a link correction is not an editorial update, so
--      the public "last updated" date and dateModified must not move. The
--      updated_at trigger is disabled for this statement only.
--   published_at and last_medically_reviewed_at are not touched.
--
-- Rollback
--   ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
--   UPDATE public.blog_articles a SET content = b.content, updated_at = b.updated_at
--     FROM seo_recovery_backup.blog_articles_visa_link_20261128 b
--    WHERE a.id = b.id;
--   ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.blog_articles_visa_link_20261128 AS
  SELECT id, slug, content, updated_at, now() AS backed_up_at
    FROM public.blog_articles
   WHERE content::text LIKE '%/resources/medical-visa-addiction-usa%';

ALTER TABLE seo_recovery_backup.blog_articles_visa_link_20261128 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;

UPDATE public.blog_articles a
   SET content = replace(
         replace(
           a.content::text,
           '[Our visa guide](/resources/medical-visa-addiction-usa) provides detailed information.',
           '[Our guide for international patients](/resources/international-patients-usa-rehab) covers visa requirements.'),
         '[Medical visa guidance](/resources/medical-visa-addiction-usa)',
         '[Medical visa guidance](/resources/international-patients-usa-rehab)')::jsonb
  FROM seo_recovery_backup.blog_articles_visa_link_20261128 b
 WHERE a.id = b.id;

ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.blog_articles WHERE content::text LIKE '%/resources/medical-visa-addiction-usa%') THEN
    RAISE EXCEPTION 'an article still links to /resources/medical-visa-addiction-usa';
  END IF;
END $$;
