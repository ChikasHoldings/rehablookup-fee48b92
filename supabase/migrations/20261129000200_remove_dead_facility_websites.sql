-- Data correction (2026-11-29): stop linking dead facility websites.
--
-- Why
--   The nightly link check (2026-11-29 04:25 UTC, broken-links-report) flagged
--   182 external links. Rechecked with a browser user agent the same day:
--     - 15 return 404 (page gone), and
--     - 24 domains no longer resolve in DNS (no A record / NXDOMAIN).
--   These 39 URLs are on 45 listings, all imported from SAMHSA
--   (data_source = 'samhsa_import'), none claimed by the facility.
--   A dead "Visit website" link fails the person looking for help and is a
--   broken outbound link for crawlers. The other external failures (bot
--   blocking, timeouts from GitHub runners, domains that still resolve) are
--   left alone: they cannot be confirmed dead from here.
--
-- What
--   1. Back up id, slug, website and updated_at of the 45 rows to
--      seo_recovery_backup.facilities_dead_website_20261129 (RLS-locked).
--   2. Set website = NULL on those rows. The listing keeps its phone,
--      address and services; a facility can add a working website by
--      claiming its listing.
--   updated_at is left to the table's normal behaviour (this is a data
--   change to the listing).
--
-- Note
--   samhsa-import-batch upserts website from the import file, so re-running an
--   import with the same SAMHSA data would restore these URLs. The nightly
--   link check would flag them again.
--
-- Rollback
--   UPDATE public.facilities f SET website = b.website
--     FROM seo_recovery_backup.facilities_dead_website_20261129 b WHERE f.id = b.id;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facilities_dead_website_20261129 AS
  WITH dead AS (SELECT unnest(array['http://www.crossroadstreatmentcenters.com/opiate-treatment-centers','https://changingpathsncllc.com/','https://daymarkrecovery.org/locations/bhuc-mecklenburg','https://espertreatment.com/','https://freedombh.org/','https://texastreatment.com/index.html','https://turningcornersinc.com/','https://www.aaandassociatesky.com/','https://www.apalacheecenter.org/','https://www.aradamarillo.com/','https://www.arsdelray.com/','https://www.battlecreek.va.gov/','https://www.bcounselingllc.com/','https://www.beaconofhopenp.com/','https://www.bighornbasincounseling.com/','https://www.cambodianusa.com/','https://www.cedarcreekintegratedhealth.org/','https://www.chihealth.com/PRTF','https://www.ciprianocounseling.com/','https://www.dconc.gov/county-departments/departmen','https://www.fmhealingcenter.com/','https://www.gamcounselingservices.com/','https://www.guidingmindsed.com/','https://www.hagerstownadachelp.org/','https://www.harmonyfoundationinc.com/','https://www.healthqwest.us/','https://www.hopefieldhealthcare.com/','https://www.idahoaddictioncenters.com/','https://www.mycottonwood.us/','https://www.nptreatmentservices.com/','https://www.pbhs1.com/','https://www.phoenix.va.gov/','https://www.pyramidhealthcarepa.com/','https://www.recoverynewmexico.com/','https://www.secondchance2.org/','https://www.servicesofhopecounseling.com/','https://www.theacademyschools.com/','https://www.ultimatetreatmentcenter.co/','https://www.weeksandvietricounseling.com/']) AS u)
  SELECT DISTINCT f.id, f.slug, f.website, f.updated_at, now() AS backed_up_at
    FROM public.facilities f
    JOIN dead d ON rtrim(lower(f.website), '/') = rtrim(lower(d.u), '/')
                OR lower(f.website) LIKE lower(d.u) || '%'
   WHERE f.data_source = 'samhsa_import' AND f.claimed_at IS NULL;

ALTER TABLE seo_recovery_backup.facilities_dead_website_20261129 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

UPDATE public.facilities f
   SET website = NULL
  FROM seo_recovery_backup.facilities_dead_website_20261129 b
 WHERE f.id = b.id;
