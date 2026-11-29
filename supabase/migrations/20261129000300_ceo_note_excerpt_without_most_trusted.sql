-- Data correction (2026-11-29): the CEO note's excerpt claimed "the most
-- trusted rehab discovery platform in America".
--
-- Why
--   The article body and meta description are already rewritten at render time
--   (src/lib/directoryArticleOverride.ts, an earlier owner-approved pass), but
--   the excerpt is not overridden. It is what the page's Article JSON-LD
--   "description" and article cards show, and it still made an unsupported
--   superlative claim.
--
-- What
--   1. Back up id, slug, excerpt and updated_at to
--      seo_recovery_backup.blog_articles_ceo_excerpt_20261129 (RLS-locked).
--   2. End the excerpt on the article's own title wording instead
--      ("scale RehabLookup for every family").
--   3. updated_at is kept (wording correction): the trigger is disabled for
--      this statement only.
--
-- Rollback
--   ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
--   UPDATE public.blog_articles a SET excerpt = b.excerpt, updated_at = b.updated_at
--     FROM seo_recovery_backup.blog_articles_ceo_excerpt_20261129 b WHERE a.id = b.id;
--   ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.blog_articles_ceo_excerpt_20261129 AS
  SELECT id, slug, excerpt, updated_at, now() AS backed_up_at
    FROM public.blog_articles
   WHERE slug = 'ceo-chiedu-kabakwu-scaling-rehablookup';

ALTER TABLE seo_recovery_backup.blog_articles_ceo_excerpt_20261129 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
UPDATE public.blog_articles
   SET excerpt = replace(excerpt,
         'scale RehabLookup into the most trusted rehab discovery platform in America.',
         'scale RehabLookup for every family.')
 WHERE slug = 'ceo-chiedu-kabakwu-scaling-rehablookup';
ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;
