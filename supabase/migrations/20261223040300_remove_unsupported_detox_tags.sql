-- Data correction (2026-12-23): remove "Detoxification" from imports whose survey reports none.
--
-- Why
--   Until 20261223040200 every SAMHSA import with a residential setting was tagged
--   "Detoxification". The tag puts the facility in detox search results, on its card and profile,
--   and in its description ("Levels of care include Detoxification…"). A person looking for
--   detox should not be sent to a facility that does not offer it.
--   On 2026-12-23, 722 imports carried the tag. Read against each facility's own survey:
--     - 274 report detox under Type of Care, Service Setting or Detoxification Services: kept.
--     - 148 report none there, but their Type of Opioid Treatment mentions detoxification or
--       medically supervised withdrawal: kept. Whether that is enough for the tag is the
--       owner's decision, not this migration's.
--     -   4 report none, but have detox or withdrawal management in their name: kept.
--     - 296 mention detoxification or withdrawal nowhere in their survey or name: removed here.
--   None of the 296 is claimed. All are approved listings.
--
-- What
--   1. Back up the 296 tag rows, with each facility's slug, description and updated_at, to
--      seo_recovery_backup.facility_detox_tags_20261223 (RLS-locked).
--   2. Take "Detoxification" out of the "Levels of care include …" sentence of each description.
--      The sentence is rebuilt from the facility's other levels of care, in the order
--      regenerate_facility_descriptions_canonical() uses, or dropped when none is left
--      (168 facilities). Nothing else in the description changes.
--   3. Delete the 296 tag rows.
--   The migration stops, changing nothing, if the set is empty or larger than expected, or if any
--   of those descriptions still names detox as a level of care afterwards.
--   updated_at is left to the table's normal behaviour (this is a change to the listing).
--
-- Not changed
--   Facility types, the 277 imports whose survey reports detox but which lack the tag, and any
--   listing a facility has claimed.
--
-- Rollback
--   supabase/rollbacks/20261223040300_remove_unsupported_detox_tags.sql

-- One transaction: if any check below stops the migration, nothing it did is kept.
BEGIN;

CREATE SCHEMA IF NOT EXISTS seo_recovery_backup;
REVOKE ALL ON SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS seo_recovery_backup.facility_detox_tags_20261223 AS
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
     -- ... and no answer in it mentions detoxification or withdrawal
     AND NOT EXISTS (
       SELECT 1
         FROM public.facility_match_clusters c
         JOIN public.staged_samhsa st ON st.cluster_id = c.id
        CROSS JOIN LATERAL jsonb_array_elements(st.services) AS e
        WHERE c.promoted_to_facility_id = f.id
          AND (e ->> 'f3') ~* 'detox|withdrawal');

ALTER TABLE seo_recovery_backup.facility_detox_tags_20261223 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seo_recovery_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n FROM seo_recovery_backup.facility_detox_tags_20261223;
  IF n = 0 OR n > 320 THEN
    RAISE EXCEPTION 'Expected about 296 unsupported detox tags, found %. Nothing was changed.', n;
  END IF;
END $$;

-- 2. Descriptions. Runs before the delete: the old sentence is rebuilt from the tags as they are.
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
                    'Detoxification','Sober Living','Telehealth/Virtual'
                  )
             ) AS x
            ORDER BY x.sort_key
         ) AS before
    FROM seo_recovery_backup.facility_detox_tags_20261223 b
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
 USING seo_recovery_backup.facility_detox_tags_20261223 b
 WHERE s.id = b.service_id;

DO $$
DECLARE
  n integer;
BEGIN
  SELECT count(*) INTO n
    FROM seo_recovery_backup.facility_detox_tags_20261223 b
    JOIN public.facilities f ON f.id = b.facility_id
   WHERE f.description ~ 'Levels of care include[^.]*Detoxification'
      OR EXISTS (SELECT 1 FROM public.facility_services s
                  WHERE s.facility_id = b.facility_id AND s.service_name = 'Detoxification');
  IF n > 0 THEN
    RAISE EXCEPTION '% corrected facilities still name detox as a level of care. Nothing was changed.', n;
  END IF;
END $$;

COMMIT;
