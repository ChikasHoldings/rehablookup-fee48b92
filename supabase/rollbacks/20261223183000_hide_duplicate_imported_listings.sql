-- Shows again the three listings that 20261223183000 hid, from
-- seo_recovery_backup.duplicate_listings_hidden_20261223. A listing that has been claimed since is
-- left as it is now. Also remove the three /center/ redirects that the same change added to
-- vercel.json, or the shown listings' addresses keep pointing at the other listing.

BEGIN;

UPDATE public.facilities f
   SET suspended = b.old_suspended
  FROM seo_recovery_backup.duplicate_listings_hidden_20261223 b
 WHERE f.id = b.hidden_facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.suspended = true;

COMMIT;
