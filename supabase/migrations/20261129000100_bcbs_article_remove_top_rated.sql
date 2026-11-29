-- Data correction (2026-11-29): one published article called listings "top-rated".
--
-- Why
--   RehabLookup has no rating data behind a "top-rated" label; listings are
--   facility-reported directory data. The article best-rehab-bcbs-2026 said
--   "top-rated" in its excerpt and meta description only (not in the body).
--   check-trust-claims now rejects "top-rated <facilities|rehab|…>" on public
--   surfaces.
--
-- What
--   1. Back up id, slug, excerpt, meta_description and updated_at to
--      seo_recovery_backup.blog_articles_top_rated_20261129 (RLS-locked).
--   2. Replace "top-rated " in those two fields of that one row.
--   3. updated_at is kept (a wording correction, not an editorial update):
--      the trigger is disabled for this statement only.
--
-- Rollback
--   ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
--   UPDATE public.blog_articles a SET excerpt = b.excerpt, meta_description = b.meta_description,
--          updated_at = b.updated_at
--     FROM seo_recovery_backup.blog_articles_top_rated_20261129 b WHERE a.id = b.id;
--   ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.blog_articles_top_rated_20261129 AS
  SELECT id, slug, excerpt, meta_description, updated_at, now() AS backed_up_at
    FROM public.blog_articles
   WHERE slug = 'best-rehab-bcbs-2026';

ALTER TABLE seo_recovery_backup.blog_articles_top_rated_20261129 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;

UPDATE public.blog_articles
   SET excerpt = replace(excerpt, 'breakdown of top-rated rehab facilities', 'breakdown of rehab facilities'),
       meta_description = replace(meta_description, 'Find top-rated rehab centers accepting', 'Find rehab centers that list')
 WHERE slug = 'best-rehab-bcbs-2026';

ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;
