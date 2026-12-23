-- Data correction (2026-12-23): remove "Detoxification" from imports that mention detox only under
-- opioid treatment.
--
-- Why
--   20261223040300 removed the tag from imports whose survey mentions detox nowhere, and left 148
--   for the owner to decide: their survey reports no detox under Type of Care, under Service
--   Setting or in the Detoxification Services section, but its Type of Opioid Treatment answer
--   mentions "Lofexidine or Clonidine detoxification" (130) or "Maintenance service with medically
--   supervised withdrawal after stabilization" (63). Those describe how a facility treats opioid
--   dependence, not a detox programme a person can be admitted to. The owner decided on
--   2026-12-23 that the tag goes.
--   All 148 are approved listings. None is claimed.
--
-- What
--   For each unclaimed import that carries "Detoxification", has a survey, does not report detox in
--   the three places the import rule reads (backfill_samhsa_enrichment() since 20261223040200), and
--   does not have detox or withdrawal in its name:
--   1. Back up the tag row, with the facility's slug, description and updated_at, to
--      seo_recovery_backup.facility_detox_tags_opioid_only_20261223 (RLS-locked).
--   2. Take "Detoxification" out of the "Levels of care include …" sentence of the description.
--      The sentence is rebuilt from the facility's other levels of care, in the order
--      regenerate_facility_descriptions_canonical() uses, or dropped when none is left
--      (67 facilities). Nothing else in the description changes. One of the 148 has an older
--      description that does not mention detox; it is left as it is.
--   3. Delete the tag row.
--   The migration stops, changing nothing, if the set is empty or larger than expected, or if any
--   of those facilities would still carry the tag or still mention detox in its description.
--   updated_at is left to the table's normal behaviour (this is a change to the listing).
--
-- After this, an unclaimed import carries "Detoxification" only where the import rule would give
-- it, or where the facility has detox or withdrawal in its name (4 facilities, left alone).
--
-- Not changed
--   Every other tag (134 of the 148 carry "Medication-Assisted Treatment (MAT)" and keep it; each
--   of the 148 keeps at least three other tags), listings a facility has claimed, and imports
--   whose survey reports detox.
--
-- Rollback
--   supabase/rollbacks/20261223060000_remove_opioid_only_detox_tags.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facility_detox_tags_opioid_only_20261223 AS
  SELECT s.id AS service_id, s.facility_id, s.service_name, s.created_at AS service_created_at,
         f.slug, f.description, f.updated_at, now() AS backed_up_at
    FROM public.facility_services s
    JOIN public.facilities f ON f.id = s.facility_id
   WHERE s.service_name = 'Detoxification'
     AND f.data_source = 'samhsa_import'
     AND f.user_id IS NULL
     AND f.claimed_at IS NULL
     AND f.name !~* 'detox|withdrawal'
     -- the facility has a survey to read ...
     AND EXISTS (
       SELECT 1
         FROM public.facility_match_clusters c
         JOIN public.staged_samhsa st ON st.cluster_id = c.id
        WHERE c.promoted_to_facility_id = f.id)
     -- ... and it reports detox in none of the places the import rule reads
     AND NOT EXISTS (
       SELECT 1
         FROM public.facility_match_clusters c
         JOIN public.staged_samhsa st ON st.cluster_id = c.id
        CROSS JOIN LATERAL jsonb_array_elements(st.services) AS e
        WHERE c.promoted_to_facility_id = f.id
          AND (((e ->> 'f1') IN ('Type of Care', 'Service Setting') AND (e ->> 'f3') ~* 'detox')
            OR ((e ->> 'f2') = 'DETOX' AND (e ->> 'f3') IS NOT NULL)));

ALTER TABLE seo_recovery_backup.facility_detox_tags_opioid_only_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n FROM seo_recovery_backup.facility_detox_tags_opioid_only_20261223;
  IF n = 0 OR n > 160 THEN
    RAISE EXCEPTION 'Expected about 148 detox tags not supported by the survey, found %. Nothing was changed.', n;
  END IF;
END $$;

-- 2. Descriptions. Runs before the delete: the old sentence is rebuilt from the tags as they are.
WITH levels AS (
  SELECT DISTINCT b.facility_id,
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
                    'Detoxification','Sober Living','Telehealth/Virtual'
                  )
             ) AS x
            ORDER BY x.sort_key
         ) AS before
    FROM seo_recovery_backup.facility_detox_tags_opioid_only_20261223 b
),
sentences AS (
  SELECT l.facility_id,
         ' Levels of care include ' ||
           CASE WHEN cardinality(l.before) = 1 THEN l.before[1]
                WHEN cardinality(l.before) = 2 THEN l.before[1] || ' and ' || l.before[2]
                ELSE array_to_string(l.before[1:cardinality(l.before) - 1], ', ') || ', and ' || l.before[cardinality(l.before)]
           END || '.' AS old_sentence,
         CASE WHEN cardinality(a.after) = 0 THEN ''
              ELSE ' Levels of care include ' ||
                CASE WHEN cardinality(a.after) = 1 THEN a.after[1]
                     WHEN cardinality(a.after) = 2 THEN a.after[1] || ' and ' || a.after[2]
                     ELSE array_to_string(a.after[1:cardinality(a.after) - 1], ', ') || ', and ' || a.after[cardinality(a.after)]
                END || '.'
         END AS new_sentence
    FROM levels l
   CROSS JOIN LATERAL (SELECT array_remove(l.before, 'Detoxification') AS after) a
   WHERE 'Detoxification' = ANY (l.before)
)
UPDATE public.facilities f
   SET description = replace(f.description, s.old_sentence, s.new_sentence)
  FROM sentences s
 WHERE f.id = s.facility_id
   AND position(s.old_sentence IN f.description) > 0;

-- 3. Tags.
DELETE FROM public.facility_services s
 USING seo_recovery_backup.facility_detox_tags_opioid_only_20261223 b
 WHERE s.id = b.service_id;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(DISTINCT b.facility_id) INTO n
    FROM seo_recovery_backup.facility_detox_tags_opioid_only_20261223 b
    JOIN public.facilities f ON f.id = b.facility_id
   WHERE f.user_id IS NULL
     AND f.claimed_at IS NULL
     AND (f.description ~* 'detox'
       OR EXISTS (SELECT 1 FROM public.facility_services s
                   WHERE s.facility_id = b.facility_id AND s.service_name = 'Detoxification'));
  IF n > 0 THEN
    RAISE EXCEPTION '% facilities would still carry the tag or still mention detox in their description. Nothing was changed.', n;
  END IF;
END $$;

COMMIT;
