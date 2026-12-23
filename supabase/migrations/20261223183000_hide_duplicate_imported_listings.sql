-- Data correction (2026-12-23): hide three imported listings that list a facility a second time.
--
-- Why
--   The import built some facilities twice: once from the federal survey record and once from
--   directory sources only. The second copy has no survey record and no service tags, so it shows
--   the same facility again with less information, and it is typed 'Outpatient Program' by the
--   name-based guess (see 20261223173000).
--   A count on 2026-12-23 of approved listings that share a street address and ZIP code found three
--   pairs where both listings carry the same organisation name (ignoring "The" and
--   "Inc."/"Incorporated"), one has a survey record, and the other has none:
--     - Anza Wellness and Recovery, San Bernardino, CA
--     - Greenhouse Treatment Center, Grand Prairie, TX (same website on both)
--     - Tadiso, Pittsburgh, PA (same phone and website on both)
--   None of the six is claimed, verified or featured. The three copies have no claim request, lead,
--   review, saved-list entry, subscription or featured placement.
--
-- What
--   1. Record the three pairs in seo_recovery_backup.duplicate_listings_hidden_20261223
--      (RLS-locked).
--   2. Set suspended = true on the copy without a survey record. This is the switch staff use to
--      hide a listing: the public listing view, the search, the sitemap and the RehabRegistry feed
--      all leave suspended listings out. Nothing is deleted, and the stored events stay.
--      (The view itself is not read or changed here.)
--   vercel.json (same change) sends each hidden listing's address to the listing that stays.
--   The migration stops, changing nothing, if any of the six listings is no longer as described.
--
-- Not changed
--   - The 48 groups of listings that share a name and city but sit at different addresses: these
--     are separate locations.
--   - Pairs at one address where each listing has its own survey record: the survey lists them as
--     separate programmes (for example an outpatient and a residential programme).
--   - Three pairs that look alike but that the data alone does not settle (Stout Street Foundation
--     in Commerce City, CO; Montgomery County Recovery Center in Norristown, PA; C. K. Post
--     Addiction Treatment Center in Brentwood, NY). They are the owner's decision.
--
-- Rollback
--   supabase/rollbacks/20261223183000_hide_duplicate_imported_listings.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.duplicate_listings_hidden_20261223 AS
  WITH pairs (hidden_slug, kept_slug) AS (
    VALUES
      ('anza-wellness-and-recovery-san-bernardino-ca-aa6baada',
       'anza-wellness-and-recovery-san-bernardino-ca-c05ee3d6'),
      ('the-greenhouse-treatment-center-grand-prairie-tx-e522930b',
       'greenhouse-treatment-center-grand-prairie-tx-ea640aef'),
      ('tadiso-inc--pittsburgh-pa-7a095d1f',
       'tadiso-incorporated-pittsburgh-pa-ac79c815')
  )
  SELECT h.id AS hidden_facility_id, h.slug AS hidden_slug, h.name AS hidden_name,
         k.id AS kept_facility_id, k.slug AS kept_slug, k.name AS kept_name,
         h.suspended AS old_suspended, h.updated_at, now() AS backed_up_at
    FROM pairs p
    JOIN public.facilities h ON h.slug = p.hidden_slug
    JOIN public.facilities k ON k.slug = p.kept_slug
   WHERE -- the copy: an approved, unclaimed import with no survey record and no service tags
         h.status = 'approved'
     AND COALESCE(h.suspended, false) = false
     AND h.data_source = 'samhsa_import'
     AND h.user_id IS NULL
     AND h.claimed_at IS NULL
     AND COALESCE(h.verified, false) = false
     AND COALESCE(h.featured, false) = false
     AND NOT EXISTS (SELECT 1 FROM public.facility_match_clusters c
                       JOIN public.staged_samhsa st ON st.cluster_id = c.id
                      WHERE c.promoted_to_facility_id = h.id)
     AND NOT EXISTS (SELECT 1 FROM public.facility_services s WHERE s.facility_id = h.id)
     AND NOT EXISTS (SELECT 1 FROM public.facility_claim_requests r WHERE r.facility_id = h.id)
     AND NOT EXISTS (SELECT 1 FROM public.leads l WHERE l.facility_id = h.id)
     AND NOT EXISTS (SELECT 1 FROM public.facility_reviews r WHERE r.facility_id = h.id)
         -- the listing that stays: public, at the same ZIP code, with a survey record
     AND k.status = 'approved'
     AND COALESCE(k.suspended, false) = false
     AND k.zip_code = h.zip_code
     AND EXISTS (SELECT 1 FROM public.facility_match_clusters c
                   JOIN public.staged_samhsa st ON st.cluster_id = c.id
                  WHERE c.promoted_to_facility_id = k.id);

ALTER TABLE seo_recovery_backup.duplicate_listings_hidden_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n FROM seo_recovery_backup.duplicate_listings_hidden_20261223;
  IF n <> 3 THEN
    RAISE EXCEPTION 'Expected 3 duplicate pairs still as described, found %. Nothing was changed.', n;
  END IF;
END $$;

UPDATE public.facilities f
   SET suspended = true
  FROM seo_recovery_backup.duplicate_listings_hidden_20261223 b
 WHERE f.id = b.hidden_facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND COALESCE(f.suspended, false) = false;

DO $$
DECLARE
  n_hidden integer;
  n_kept_shown integer;
  n_slug integer;
BEGIN
  SELECT count(*) FILTER (WHERE f.suspended),
         count(*) FILTER (WHERE f.slug IS DISTINCT FROM b.hidden_slug OR k.slug IS DISTINCT FROM b.kept_slug),
         count(*) FILTER (WHERE k.status = 'approved' AND COALESCE(k.suspended, false) = false)
    INTO n_hidden, n_slug, n_kept_shown
    FROM seo_recovery_backup.duplicate_listings_hidden_20261223 b
    JOIN public.facilities f ON f.id = b.hidden_facility_id
    JOIN public.facilities k ON k.id = b.kept_facility_id;
  IF n_hidden <> 3 OR n_slug > 0 OR n_kept_shown <> 3 THEN
    RAISE EXCEPTION 'After the change: % hidden, % kept listings still shown, % addresses changed. Expected 3, 3, 0. Nothing was changed.',
      n_hidden, n_kept_shown, n_slug;
  END IF;
END $$;

COMMIT;
