-- Fix (2026-12-23): tag a SAMHSA import "Detoxification" only when its survey reports detox.
--
-- Why
--   backfill_samhsa_enrichment() turns each imported facility's SAMHSA survey into service tags.
--   Its rule for "Detoxification" was: the Service Setting mentions "residential". So every
--   residential facility was tagged as offering detox, whether or not it does. On 2026-12-23,
--   722 imports carried the tag and all 722 have a residential setting; 448 of them report no
--   detoxification under Type of Care, Service Setting or Detoxification Services.
--   A person looking for detox should not be sent to a facility that does not offer it.
--
-- What
--   The rule now reads the three places where the survey itself reports detox:
--     - Type of Care lists "Detoxification"
--     - Service Setting lists a detoxification setting (outpatient, residential or hospital inpatient)
--     - the facility answered the "Detoxification (medical withdrawal) Services" section
--   Nothing else in the function changes. It only ever adds tags, and nothing runs it on a
--   schedule, so this migration changes no rows. The tags already stored are corrected in
--   20261223040300.
--
-- Rollback
--   supabase/rollbacks/20261223040200_samhsa_detox_tag_from_survey.sql

CREATE OR REPLACE FUNCTION public.backfill_samhsa_enrichment()
 RETURNS TABLE(facilities_processed integer, services_inserted integer, insurance_inserted integer, age_groups_inserted integer, descriptions_generated integer, gender_updated integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_facilities_processed integer := 0;
  v_services_inserted integer := 0;
  v_insurance_inserted integer := 0;
  v_age_inserted integer := 0;
  v_desc integer := 0;
  v_gender integer := 0;
BEGIN
  -- Build aggregated SAMHSA payload per facility
  WITH samhsa_per_facility AS (
    SELECT
      c.promoted_to_facility_id AS facility_id,
      -- Concatenate all service text from all staged records in this cluster
      string_agg(svc.f3, '; ') AS all_services_text,
      string_agg(ins.f3, '; ') AS all_payment_text,
      string_agg(age.f3, '; ') AS all_age_text,
      string_agg(sex.f3, '; ') AS all_sex_text,
      string_agg(setting.f3, '; ') AS all_setting_text,
      string_agg(approach.f3, '; ') AS all_approach_text,
      string_agg(type_care.f3, '; ') AS all_type_care_text,
      string_agg(trans.f3, '; ') AS all_trans_text,
      string_agg(pharma.f3, '; ') AS all_pharma_text,
      string_agg(opioid.f3, '; ') AS all_opioid_text,
      string_agg(detox.f3, '; ') AS all_detox_text
    FROM public.facility_match_clusters c
    JOIN public.staged_samhsa s ON s.cluster_id = c.id
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS svc(f1 text, f2 text, f3 text) ON svc.f1 = 'Service Setting'
    LEFT JOIN LATERAL jsonb_to_recordset(s.insurance)
      AS ins(f1 text, f2 text, f3 text) ON ins.f1 = 'Payment/Insurance/Funding Accepted'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS age(f1 text, f2 text, f3 text) ON age.f1 = 'Age Groups Accepted'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS sex(f1 text, f2 text, f3 text) ON sex.f1 = 'Sex Accepted'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS setting(f1 text, f2 text, f3 text) ON setting.f1 = 'Service Setting'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS approach(f1 text, f2 text, f3 text) ON approach.f1 = 'Treatment Approaches'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS type_care(f1 text, f2 text, f3 text) ON type_care.f1 = 'Type of Care'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS trans(f1 text, f2 text, f3 text) ON trans.f1 = 'Transitional Services'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS pharma(f1 text, f2 text, f3 text) ON pharma.f1 = 'Pharmacotherapies'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS opioid(f1 text, f2 text, f3 text) ON opioid.f1 = 'Type of Opioid Treatment'
    LEFT JOIN LATERAL jsonb_to_recordset(s.services)
      AS detox(f1 text, f2 text, f3 text) ON detox.f2 = 'DETOX'
    WHERE c.promoted_to_facility_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.facilities f WHERE f.id = c.promoted_to_facility_id AND f.data_source = 'samhsa_import')
    GROUP BY c.promoted_to_facility_id
  ),
  -- Map SAMHSA text to canonical service_name values used by the SPA
  service_mappings AS (
    SELECT
      facility_id,
      ARRAY_REMOVE(ARRAY[
        -- Service Setting / Approach mappings
        CASE WHEN all_setting_text ~* '\mintensive outpatient\M'  THEN 'Intensive Outpatient (IOP)' END,
        CASE WHEN all_setting_text ~* '(partial hospitalization|outpatient day treatment)' THEN 'Partial Hospitalization (PHP)' END,
        CASE WHEN all_setting_text ~* '\moutpatient\M' AND NOT all_setting_text ~* 'intensive outpatient' THEN 'Outpatient' END,
        -- Detoxification only when the survey says the facility offers it: "Detoxification" under Type of
        -- Care, a detoxification setting, or answers in the Detoxification Services section. A residential
        -- setting says nothing about detox.
        CASE WHEN all_type_care_text ~* 'detox' OR all_setting_text ~* 'detox' OR all_detox_text IS NOT NULL THEN 'Detoxification' END,
        CASE WHEN all_type_care_text ~* 'co-occurring' OR all_approach_text ~* 'mental health' THEN 'Dual Diagnosis' END,
        -- Treatment Approaches
        CASE WHEN all_approach_text ~* 'cognitive behavioral therapy' THEN 'Cognitive Behavioral Therapy (CBT)' END,
        CASE WHEN all_approach_text ~* '12-step' THEN '12-Step Programs' END,
        CASE WHEN all_approach_text ~* 'trauma' THEN 'Trauma Therapy' END,
        CASE WHEN all_approach_text ~* '(family counseling|family therapy)' OR all_services_text ~* 'family counseling' THEN 'Family Therapy' END,
        CASE WHEN all_approach_text ~* 'group counseling' OR all_services_text ~* 'group counseling' THEN 'Group Therapy' END,
        -- Other
        CASE WHEN all_trans_text ~* 'aftercare' THEN 'Aftercare/Continuing Care' END,
        CASE WHEN all_pharma_text ~* '(buprenorphine|methadone|naltrexone|disulfiram|acamprosate)' OR all_opioid_text ~* '(buprenorphine|methadone)' THEN 'Medication-Assisted Treatment (MAT)' END
      ], NULL) AS service_names
    FROM samhsa_per_facility
  ),
  -- Map SAMHSA payment text → canonical insurance_name
  insurance_mappings AS (
    SELECT
      facility_id,
      ARRAY_REMOVE(ARRAY[
        CASE WHEN all_payment_text ~* '\mmedicare\M' THEN 'Medicare' END,
        CASE WHEN all_payment_text ~* '\mmedicaid\M' THEN 'Medicaid' END,
        CASE WHEN all_payment_text ~* '(tricare|federal military)' THEN 'Tricare' END,
        CASE WHEN all_payment_text ~* '(cash or self-payment|self-pay)' THEN 'Self-Pay/Private Pay' END,
        CASE WHEN all_payment_text ~* '(payment assistance|sliding|sliding-scale|state-financed)' THEN 'Sliding Scale/Financial Assistance' END
      ], NULL) AS insurance_names
    FROM samhsa_per_facility
  ),
  age_mappings AS (
    SELECT
      facility_id,
      ARRAY_REMOVE(ARRAY[
        CASE WHEN all_age_text ~* '(children|adolescent)' THEN 'Adolescents (13-17)' END,
        CASE WHEN all_age_text ~* 'young adult' THEN 'Young Adults (18-25)' END,
        CASE WHEN all_age_text ~* '\madult\M' OR all_age_text ~* 'adults' THEN 'Adults (18+)' END,
        CASE WHEN all_age_text ~* 'senior' THEN 'Seniors (65+)' END
      ], NULL) AS age_groups
    FROM samhsa_per_facility
  ),
  -- Determine gender_served
  gender_mappings AS (
    SELECT
      facility_id,
      CASE
        WHEN all_sex_text ~* 'female' AND all_sex_text ~* 'male' THEN 'All Genders'
        WHEN all_sex_text ~* 'female' AND NOT all_sex_text ~* 'male' THEN 'Women Only'
        WHEN all_sex_text ~* 'male'   AND NOT all_sex_text ~* 'female' THEN 'Men Only'
        ELSE 'All Genders'
      END AS gender_served
    FROM samhsa_per_facility
  )

  -- Insert services (one row per facility per unique service)
  , inserted_services AS (
    INSERT INTO public.facility_services (facility_id, service_name)
    SELECT sm.facility_id, sn
    FROM service_mappings sm, unnest(sm.service_names) AS sn
    WHERE NOT EXISTS (
      SELECT 1 FROM public.facility_services fs
      WHERE fs.facility_id = sm.facility_id AND fs.service_name = sn
    )
    RETURNING facility_id
  )
  , inserted_insurance AS (
    INSERT INTO public.facility_insurance (facility_id, insurance_name)
    SELECT im.facility_id, ins
    FROM insurance_mappings im, unnest(im.insurance_names) AS ins
    WHERE NOT EXISTS (
      SELECT 1 FROM public.facility_insurance fi
      WHERE fi.facility_id = im.facility_id AND fi.insurance_name = ins
    )
    RETURNING facility_id
  )
  , inserted_ages AS (
    INSERT INTO public.facility_age_groups (facility_id, age_group)
    SELECT am.facility_id, ag
    FROM age_mappings am, unnest(am.age_groups) AS ag
    WHERE NOT EXISTS (
      SELECT 1 FROM public.facility_age_groups fa
      WHERE fa.facility_id = am.facility_id AND fa.age_group = ag
    )
    RETURNING facility_id
  )
  , updated_gender AS (
    UPDATE public.facilities f
    SET gender_served = gm.gender_served
    FROM gender_mappings gm
    WHERE f.id = gm.facility_id
      AND (f.gender_served IS NULL OR f.gender_served = '')
    RETURNING f.id
  )
  SELECT
    (SELECT count(DISTINCT facility_id) FROM samhsa_per_facility)::int,
    (SELECT count(*) FROM inserted_services)::int,
    (SELECT count(*) FROM inserted_insurance)::int,
    (SELECT count(*) FROM inserted_ages)::int,
    0::int,
    (SELECT count(*) FROM updated_gender)::int
  INTO v_facilities_processed, v_services_inserted, v_insurance_inserted, v_age_inserted, v_desc, v_gender;

  RETURN QUERY SELECT v_facilities_processed, v_services_inserted, v_insurance_inserted, v_age_inserted, v_desc, v_gender;
END;
$function$;
