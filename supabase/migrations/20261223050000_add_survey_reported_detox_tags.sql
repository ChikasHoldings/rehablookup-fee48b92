-- Data correction (2026-12-23): add "Detoxification" to imports whose own survey reports detox.
--
-- Why
--   Until 20261223040200 the import tagged a facility "Detoxification" when its Service Setting
--   mentioned "residential", and for no other reason. A facility that reports detox in its survey
--   but has no residential setting (outpatient or hospital detox) never got the tag, so it is
--   missing from detox search results and from the detox pages of its city.
--   On 2026-12-23, 277 approved imports report detox in their survey and lack the tag. All 277 list
--   "Detoxification" under Type of Care; 266 also list a detoxification Service Setting and 273
--   answered the Detoxification Services section. None of the 277 is claimed.
--   20261223040300 removed the tag where the survey does not support it. This is the same rule
--   applied the other way.
--
-- What
--   The rule is the one backfill_samhsa_enrichment() has used since 20261223040200: "Detoxification"
--   under Type of Care, a detoxification Service Setting, or answers in the Detoxification Services
--   section. For each approved, unclaimed import the rule fits and that has no "Detoxification" tag:
--   1. Record the facility, with its slug, description and updated_at, and the id its new tag row
--      will get, in seo_recovery_backup.facility_detox_tags_added_20261223 (RLS-locked).
--   2. Put "Detoxification" into the "Levels of care include …" sentence of its description, first,
--      where regenerate_facility_descriptions_canonical() puts it. A facility with no other level
--      of care (8 facilities) gets the sentence after its opening sentence, where that function
--      writes it. Nothing else in the description changes.
--   3. Add the tag row.
--   The migration stops, changing nothing, if the set is empty or larger than expected, or if any
--   of those facilities ends without the tag or without detox named as a level of care.
--   updated_at is left to the table's normal behaviour (this is a change to the listing).
--
-- Not changed
--   Listings a facility has claimed, listings that are not approved, every other tag, and the 148
--   imports that mention detox only under opioid treatment. backfill_samhsa_enrichment() is not
--   run: it would add every missing tag of every kind to every import.
--
-- Rollback
--   supabase/rollbacks/20261223050000_add_survey_reported_detox_tags.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facility_detox_tags_added_20261223 AS
  SELECT gen_random_uuid() AS service_id, f.id AS facility_id, f.slug, f.description, f.updated_at,
         now() AS backed_up_at
    FROM public.facilities f
   WHERE f.data_source = 'samhsa_import'
     AND f.status = 'approved'
     AND f.user_id IS NULL
     AND f.claimed_at IS NULL
     AND NOT EXISTS (
       SELECT 1 FROM public.facility_services s
        WHERE s.facility_id = f.id AND s.service_name = 'Detoxification')
     -- the survey itself reports detox
     AND EXISTS (
       SELECT 1
         FROM public.facility_match_clusters c
         JOIN public.staged_samhsa st ON st.cluster_id = c.id
        CROSS JOIN LATERAL jsonb_array_elements(st.services) AS e
        WHERE c.promoted_to_facility_id = f.id
          AND (((e ->> 'f1') IN ('Type of Care', 'Service Setting') AND (e ->> 'f3') ~* 'detox')
            OR ((e ->> 'f2') = 'DETOX' AND (e ->> 'f3') IS NOT NULL)));

ALTER TABLE seo_recovery_backup.facility_detox_tags_added_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n FROM seo_recovery_backup.facility_detox_tags_added_20261223;
  IF n = 0 OR n > 300 THEN
    RAISE EXCEPTION 'Expected about 277 imports that report detox and lack the tag, found %. Nothing was changed.', n;
  END IF;
END $$;

-- 2. Descriptions. The sentence a facility has now is rebuilt from its other levels of care, in the
--    order regenerate_facility_descriptions_canonical() uses; "Detoxification" comes first in it.
WITH levels AS (
  SELECT b.facility_id,
         ARRAY(
           SELECT x.service_name
             FROM (
               SELECT DISTINCT s.service_name,
                      array_position(ARRAY[
                        'Detoxification','Partial Hospitalization (PHP)','Intensive Outpatient (IOP)',
                        'Outpatient','Sober Living','Telehealth/Virtual'
                      ]::text[], s.service_name) AS sort_key
                 FROM public.facility_services s
                WHERE s.facility_id = b.facility_id
                  AND s.service_name IN (
                    'Outpatient','Intensive Outpatient (IOP)','Partial Hospitalization (PHP)',
                    'Sober Living','Telehealth/Virtual'
                  )
             ) AS x
            ORDER BY x.sort_key
         ) AS before
    FROM seo_recovery_backup.facility_detox_tags_added_20261223 b
),
sentences AS (
  SELECT l.facility_id,
         cardinality(l.before) AS other_levels,
         CASE WHEN cardinality(l.before) = 0 THEN NULL
              ELSE ' Levels of care include ' ||
                CASE WHEN cardinality(l.before) = 1 THEN l.before[1]
                     WHEN cardinality(l.before) = 2 THEN l.before[1] || ' and ' || l.before[2]
                     ELSE array_to_string(l.before[1:cardinality(l.before) - 1], ', ') || ', and ' || l.before[cardinality(l.before)]
                END || '.'
         END AS old_sentence,
         ' Levels of care include ' ||
           CASE WHEN cardinality(a.after) = 1 THEN a.after[1]
                WHEN cardinality(a.after) = 2 THEN a.after[1] || ' and ' || a.after[2]
                ELSE array_to_string(a.after[1:cardinality(a.after) - 1], ', ') || ', and ' || a.after[cardinality(a.after)]
           END || '.' AS new_sentence
    FROM levels l
   CROSS JOIN LATERAL (SELECT ARRAY['Detoxification']::text[] || l.before AS after) a
)
UPDATE public.facilities f
   SET description = CASE
         WHEN s.other_levels = 0
           THEN o.opening || s.new_sentence || substr(f.description, length(o.opening) + 1)
         ELSE replace(f.description, s.old_sentence, s.new_sentence)
       END
  FROM sentences s
 CROSS JOIN LATERAL (
   SELECT f2.name || ' is a licensed addiction treatment provider in ' || f2.city || ', ' || f2.state || '.' AS opening
     FROM public.facilities f2 WHERE f2.id = s.facility_id) o
 WHERE f.id = s.facility_id
   AND position(' Levels of care include Detoxification' IN f.description) = 0
   AND CASE
         WHEN s.other_levels = 0
           THEN left(f.description, length(o.opening)) = o.opening
                AND position(' Levels of care include ' IN f.description) = 0
         ELSE position(s.old_sentence IN f.description) > 0
       END;

-- 3. Tags.
INSERT INTO public.facility_services (id, facility_id, service_name)
SELECT b.service_id, b.facility_id, 'Detoxification'
  FROM seo_recovery_backup.facility_detox_tags_added_20261223 b
 WHERE NOT EXISTS (
   SELECT 1 FROM public.facility_services s
    WHERE s.facility_id = b.facility_id AND s.service_name = 'Detoxification');

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n
    FROM seo_recovery_backup.facility_detox_tags_added_20261223 b
    JOIN public.facilities f ON f.id = b.facility_id
   WHERE f.user_id IS NULL
     AND f.claimed_at IS NULL
     AND (position(' Levels of care include Detoxification' IN f.description) = 0
       OR NOT EXISTS (SELECT 1 FROM public.facility_services s
                       WHERE s.facility_id = b.facility_id AND s.service_name = 'Detoxification'));
  IF n > 0 THEN
    RAISE EXCEPTION '% facilities would end without the tag or without detox named as a level of care. Nothing was changed.', n;
  END IF;
END $$;

COMMIT;
