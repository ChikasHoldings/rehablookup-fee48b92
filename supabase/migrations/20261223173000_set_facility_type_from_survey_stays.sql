-- Data correction (2026-12-23): give imports whose survey reports only overnight care the right
-- facility type.
--
-- Why
--   promote_eligible_clusters() and promote_quality_two_source_clusters() set facility_type from
--   the facility's NAME: "detox" in the name gives 'Detox Center', "residential", "rtc" or
--   "inpatient" gives 'Residential Treatment Center', and every name without a keyword gives
--   'Outpatient Program'. The survey was never read. So 334 imports are typed 'Outpatient Program'
--   although their survey's Service Setting answer reports a residential stay and no outpatient
--   care of any kind.
--   facility_type is what the search filters fall back to (src/lib/searchFilters.ts), and no
--   listing carries a residential service tag. So today these 334 are found under "Outpatient",
--   which they do not offer, and never under "Inpatient / Residential", which returns 46 of the
--   3,796 public listings. Their profile pages also say "Facility Type: Outpatient Program".
--   All 334 are approved listings. None is claimed, verified, featured or suspended, and none has
--   an open claim.
--
-- What
--   For each unclaimed import typed 'Outpatient Program' whose survey has a Service Setting
--   answer that mentions no outpatient care and no partial hospitalization, and reports a
--   residential stay:
--   1. Back up its id, slug, type, settings and updated_at to
--      seo_recovery_backup.facility_type_survey_stays_20261223 (RLS-locked).
--   2. Set facility_type to
--      - 'Residential Treatment Center' where the survey reports long-term or short-term
--        residential treatment, or 24-hour residential care without residential detox (327);
--      - 'Detox Center' where the only stay it reports is residential detox (7). Each of the 7
--        already carries the "Detoxification" tag, so no "detox in a city" page changes.
--   The migration stops, changing nothing, if the set is empty or larger than expected, if any
--   of those facilities would keep the old type, or if any slug would change.
--   updated_at is left to the table's normal behaviour (this is a change to the listing).
--
-- Not changed
--   - Imports whose survey reports any outpatient care, including the 350 that report both
--     outpatient and residential care: 'Outpatient Program' is not wrong for them.
--   - 14 imports whose survey reports only hospital inpatient care: the type list has no
--     hospital type, so the right value is the owner's decision.
--   - 2 imports with "outpatient" in their name, although their survey reports none.
--   - Imports without a Service Setting answer, every other facility type, tags, descriptions,
--     and listings a facility has claimed.
--   - The two promote functions. They would repeat the guess for a future import; none is planned.
--
-- Rollback
--   supabase/rollbacks/20261223173000_set_facility_type_from_survey_stays.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facility_type_survey_stays_20261223 AS
  WITH survey AS (
    SELECT f.id AS facility_id, f.slug, f.facility_type, f.updated_at,
           -- a facility merged from several survey records reports the settings of all of them
           string_agg(e ->> 'f3', '; ') AS service_settings
      FROM public.facilities f
      JOIN public.facility_match_clusters c ON c.promoted_to_facility_id = f.id
      JOIN public.staged_samhsa st ON st.cluster_id = c.id
     CROSS JOIN LATERAL jsonb_array_elements(st.services) AS e
     WHERE f.data_source = 'samhsa_import'
       AND f.user_id IS NULL
       AND f.claimed_at IS NULL
       AND f.facility_type = 'Outpatient Program'
       AND f.name !~* 'outpatient'
       AND (e ->> 'f1') = 'Service Setting'
     GROUP BY f.id
  )
  SELECT s.facility_id, s.slug, s.facility_type AS old_facility_type,
         CASE WHEN s.service_settings ~* 'long-term residential|short-term residential'
                OR s.service_settings !~* 'residential detoxification'
              THEN 'Residential Treatment Center'
              ELSE 'Detox Center'
         END AS new_facility_type,
         s.service_settings, s.updated_at, now() AS backed_up_at
    FROM survey s
   WHERE s.service_settings !~* 'outpatient|partial hospitalization'
     AND s.service_settings ~* 'residential';

ALTER TABLE seo_recovery_backup.facility_type_survey_stays_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  n integer;
  n_detox integer;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE new_facility_type = 'Detox Center')
    INTO n, n_detox
    FROM seo_recovery_backup.facility_type_survey_stays_20261223;
  IF n = 0 OR n > 350 OR n_detox > 15 THEN
    RAISE EXCEPTION 'Expected about 334 imports with only overnight care (about 7 of them detox only), found % (% detox only). Nothing was changed.', n, n_detox;
  END IF;
END $$;

UPDATE public.facilities f
   SET facility_type = b.new_facility_type
  FROM seo_recovery_backup.facility_type_survey_stays_20261223 b
 WHERE f.id = b.facility_id
   AND f.user_id IS NULL
   AND f.claimed_at IS NULL
   AND f.facility_type = b.old_facility_type;

DO $$
DECLARE
  n_kept integer;
  n_slug integer;
BEGIN
  SELECT count(*) FILTER (WHERE f.facility_type IS DISTINCT FROM b.new_facility_type),
         count(*) FILTER (WHERE f.slug IS DISTINCT FROM b.slug)
    INTO n_kept, n_slug
    FROM seo_recovery_backup.facility_type_survey_stays_20261223 b
    JOIN public.facilities f ON f.id = b.facility_id
   WHERE f.user_id IS NULL
     AND f.claimed_at IS NULL;
  IF n_kept > 0 OR n_slug > 0 THEN
    RAISE EXCEPTION '% facilities would keep the old type and % would get a new address. Nothing was changed.', n_kept, n_slug;
  END IF;
END $$;

COMMIT;
