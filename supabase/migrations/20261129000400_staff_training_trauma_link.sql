-- Data correction (2026-11-29): a dead internal link in a published article.
--
-- Why
--   The 2026-11-29 production audit (SEO_TECHNICAL_AUDIT_2026-11-29_post-117.md,
--   finding 9) found /resources/treatment-center-staff-training linking
--   /resources/trauma-informed-care-guide, which answers 404. The article on
--   that topic is /resources/trauma-informed-care.
--
-- What
--   1. Back up id, slug, content and updated_at to
--      seo_recovery_backup.blog_articles_staff_training_link_20261129 (RLS-locked).
--   2. Replace the link target in that article's content (one occurrence).
--   3. updated_at is kept (link correction, not a content revision): the
--      trigger is disabled for this statement only.
--
-- Rollback
--   ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
--   UPDATE public.blog_articles a SET content = b.content, updated_at = b.updated_at
--     FROM seo_recovery_backup.blog_articles_staff_training_link_20261129 b WHERE a.id = b.id;
--   ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.blog_articles_staff_training_link_20261129 AS
  SELECT id, slug, content, updated_at, now() AS backed_up_at
    FROM public.blog_articles
   WHERE slug = 'treatment-center-staff-training';
ALTER TABLE seo_recovery_backup.blog_articles_staff_training_link_20261129 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON seo_recovery_backup.blog_articles_staff_training_link_20261129 FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
UPDATE public.blog_articles
   SET content = replace(content::text, '](/resources/trauma-informed-care-guide)', '](/resources/trauma-informed-care)')::jsonb
 WHERE slug = 'treatment-center-staff-training'
   AND content::text LIKE '%](/resources/trauma-informed-care-guide)%';
ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;
