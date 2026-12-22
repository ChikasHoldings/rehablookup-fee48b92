-- Restores the view that was live before 20261222160000 (as set by RehabRegistry migration 20261222150807).
-- Changes no rows and no columns. Every open RehabLookup claim hides its facility again.

CREATE OR REPLACE VIEW public.public_facilities AS
 SELECT id,
    name,
    slug,
    city,
    state,
    zip_code,
    address,
    -- PRO-GATED. Free / Featured-only / lapsed / unconfirmed → NULL.
    -- has_active_pro() is the single canonical, grace-aware entitlement rule;
    -- it is never re-implemented, and Featured is never consulted.
    CASE WHEN has_active_pro(id) THEN phone ELSE NULL::text END AS phone,
    website,
    description,
    facility_type,
    gender_served,
    bed_count,
    featured,
    featured_display_order,
    featured_pinned,
    CASE WHEN has_active_pro(id) THEN verified ELSE false END AS verified,
    year_established,
    logo_url,
    gallery_urls,
    status,
    calculated_ranking_score,
    listing_completeness_score,
    response_rate_score,
    accepts_international_patients,
    created_at,
    updated_at,
    email,
    user_id IS NOT NULL AS is_claimed,
    has_active_pro(id) AS is_pro,
    has_active_pro(id) AS is_premium_visible,
    data_source,
    hours_of_operation,
    languages_spoken,
    accessibility_features,
    accepting_admissions,
        CASE
            WHEN has_active_pro(id) THEN video_url
            ELSE NULL::text
        END AS video_url,
        CASE
            WHEN has_active_pro(id) THEN virtual_tour_url
            ELSE NULL::text
        END AS virtual_tour_url
   FROM facilities f
  WHERE status = 'approved'::text
    AND COALESCE(suspended, false) = false
    AND (
      NOT EXISTS (
        SELECT 1
        FROM public.facility_claim_requests fcr
        WHERE fcr.facility_id = f.id
          AND fcr.status IN ('pending', 'under_review')
          AND (
            fcr.verification_status = 'verified'
            OR NOT EXISTS (
              SELECT 1
              FROM public.registry_claims rc
              WHERE rc.claim_id = fcr.id
                AND rc.created_at <= fcr.created_at
            )
          )
      )
      OR EXISTS (
        SELECT 1
        FROM public.facility_claim_requests fcr
        WHERE fcr.facility_id = f.id
          AND fcr.status IN ('pending', 'under_review')
          AND fcr.claimant_user_id = (SELECT auth.uid())
      )
    );

COMMENT ON VIEW public.public_facilities IS
  'Public facility directory. Hides facilities that are non-approved, suspended, or under an active (pending/under_review) claim — EXCEPT from the claimant themselves, who must still be able to load the facility to resume their claim wizard. anon (auth.uid() IS NULL) never matches a claimant, so public search/profile/sitemap visibility is unchanged. phone/verified/video_url/virtual_tour_url are has_active_pro-masked: phone is a PAID CONTACT FEATURE and is NULL for Free, Featured-only and lapsed listings. is_claimed = user_id IS NOT NULL. Security DEFINER on purpose: the claim subqueries must bypass RLS on facility_claim_requests, and the phone mask must be able to read the raw column in order to hide it.';
