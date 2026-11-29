-- Data correction (2026-11-29): two published articles linked the retired
-- international application flow.
--
-- Why
--   /international/apply (the retired placement/concierge application) is a
--   301 to /international. The post-deploy crawl after PR #120 found two
--   articles still linking it ("Begin exploring options", "Start your
--   search"); the owner removed concierge and seeker features.
--
-- What
--   1. Back up id, slug, content and updated_at of both articles to
--      seo_recovery_backup.blog_articles_intl_apply_links_20261129 (RLS-locked).
--   2. Point the links at /international (programs that accept international
--      patients). One occurrence each.
--   3. updated_at kept (link correction): trigger disabled for this statement.
--
-- Rollback
--   ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
--   UPDATE public.blog_articles a SET content = b.content, updated_at = b.updated_at
--     FROM seo_recovery_backup.blog_articles_intl_apply_links_20261129 b WHERE a.id = b.id;
--   ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.blog_articles_intl_apply_links_20261129 AS
  SELECT id, slug, content, updated_at, now() AS backed_up_at
    FROM public.blog_articles
   WHERE slug IN ('english-speaking-rehab-america', 'best-rehab-usa-foreigners');
ALTER TABLE seo_recovery_backup.blog_articles_intl_apply_links_20261129 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON seo_recovery_backup.blog_articles_intl_apply_links_20261129 FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_articles DISABLE TRIGGER update_blog_articles_updated_at;
UPDATE public.blog_articles
   SET content = replace(content::text, '](/international/apply)', '](/international)')::jsonb
 WHERE slug IN ('english-speaking-rehab-america', 'best-rehab-usa-foreigners')
   AND content::text LIKE '%](/international/apply)%';
ALTER TABLE public.blog_articles ENABLE TRIGGER update_blog_articles_updated_at;
