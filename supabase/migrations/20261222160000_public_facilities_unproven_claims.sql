-- =============================================================================
-- An unproven claim no longer takes a facility off the public directory.
--
-- NOT DEPLOYED until the owner approves it.
--
-- FINDING
--   Any signed-in user can open a claim on any unowned facility, through
--   submit-facility-claim or by inserting the row directly (the INSERT policy
--   allows status 'pending', verification_status 'not_started'). The claim proves
--   nothing, yet it removed the facility from public search, profiles and
--   sitemaps at once, for as long as it stayed open. One account could remove
--   any number of facilities.
--
-- POLICY KEPT (20260515000000, 20260829004900, 20260830000000)
--   * A facility is hidden while a real claim is being decided, and returns once
--     it is approved, rejected or withdrawn.
--   * The claimant still sees their own facility.
--   * Pro masking, columns, owner, grants and SECURITY DEFINER are unchanged.
--
-- CHANGE
--   "Under active claim" now means the claimant has proven they represent the
--   facility, or staff have pressed "Mark under review". Submitting the form or
--   uploading a file no longer hides the listing by itself.
--
-- SHARED DATABASE
--   RehabRegistry uses this view too. Its migration 20261222150807
--   (registry_unproven_claims) must be applied first: it added the
--   registry_claims condition kept below. A registry_claims row as old as its
--   claim means the claim began on RehabRegistry, where only proof hides a
--   listing.
--
-- ROLLBACK: supabase/rollbacks/20261222160000_public_facilities_unproven_claims.sql
-- =============================================================================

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
            -- Proven: email, SMS or voice code confirmed, or staff marked it verified.
            fcr.verification_status = 'verified'
            -- Or a member of staff has taken a RehabLookup claim into review.
            OR (fcr.status = 'under_review' AND NOT EXISTS (
              SELECT 1
              FROM public.registry_claims rc
              WHERE rc.claim_id = fcr.id
                AND rc.created_at <= fcr.created_at
            ))
          )
      )
      -- The claimant always sees their own facility, so the wizard can resume.
      OR EXISTS (
        SELECT 1
        FROM public.facility_claim_requests fcr
        WHERE fcr.facility_id = f.id
          AND fcr.status IN ('pending', 'under_review')
          AND fcr.claimant_user_id = (SELECT auth.uid())
      )
    );

COMMENT ON VIEW public.public_facilities IS
  'Public facility directory, shared by RehabLookup and RehabRegistry. Hides facilities that are non-approved, suspended, or under an active claim — except from the claimant, who must be able to resume. An active claim hides a facility only once the claimant is proven (verification_status = verified) or RehabLookup staff have marked it under_review; an unproven submission does not. phone/verified/video_url/virtual_tour_url are has_active_pro-masked: phone is a PAID CONTACT FEATURE and is NULL for Free, Featured-only and lapsed listings. is_claimed = user_id IS NOT NULL. Security DEFINER on purpose: the claim subqueries must bypass RLS on facility_claim_requests, and the phone mask must read the raw column in order to hide it.';
