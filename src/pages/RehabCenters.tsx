import { useCallback, useEffect, useMemo, useRef } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { resolveFilterHubRedirect } from "@/lib/rehabCentersFilterRedirects";
import { Layout } from "@/components/layout/Layout";
import { SEO, generateDirectoryCollectionSchema } from "@/components/SEO";
import { BreadcrumbNav } from "@/components/seo/BreadcrumbNav";
import { LocationStatTile } from "@/components/seo/LocationStatTile";
import { SearchForm } from "@/components/search/SearchForm";
import { NoResultsDirectoryCTA } from "@/components/search/NoResultsDirectoryCTA";
import { TreatmentCenterCard } from "@/components/cards/TreatmentCenterCard";
import { TreatmentCenterCardSkeletonGrid } from "@/components/skeletons/TreatmentCenterCardSkeleton";
import { HomepageGeoFeaturedRail } from "@/components/featured/HomepageGeoFeaturedRail";
import { PaginationFooter } from "@/components/common/PaginationFooter";
import { treatmentCenters } from "@/data/treatmentCenters";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { usStates } from "@/data/usStates";
import { analytics } from "@/lib/analytics";
import { 
  Heart, 
  MapPin, 
  Phone,
  Star,
  Shield,
  Clock,
  ChevronRight,
  Building2,
  HelpCircle,
  Users,
  Award,
  Filter,
  Search,
  Sparkles,
  ArrowRight,
  X
} from "lucide-react";
import supportSpecialistImg from "@/assets/support-specialist.png";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  InternalLinkingSection,
  nearMeLinks,
  insuranceLinks,
  resourceLinks
} from "@/components/seo/InternalLinkingSection";
import {
  TREATMENT_FILTERS,
  INSURANCE_FILTERS,
  matchesTreatmentFilter,
  matchesInsuranceFilter,
  countTreatmentFacets,
  countInsuranceFacets,
  asSearchableFacility,
  type SearchableFacility,
} from "@/lib/searchFilters";

// Browse panel options live in src/lib/searchFilters.ts. We surface the same
// canonical set as /search-results so a saved filter or shareable link works
// identically on both surfaces.
//
// Pre-2026-05-21 these arrays lived inline with subtly different matching
// rules — most notably, the inline matcher could not bridge the whitespace
// gap between filter label "Self-Pay / Private Pay" and catalog value
// "Self-Pay/Private Pay" (silently excluding ~2,918 facilities). The shared
// matcher folds case + internal whitespace before testing.
const BROWSE_TREATMENTS = TREATMENT_FILTERS;
const BROWSE_INSURERS = INSURANCE_FILTERS;

function matchesTreatment(center: SearchableFacility & { facilityType?: string | null }, value: string): boolean {
  return matchesTreatmentFilter(center, value);
}

function matchesInsurance(center: SearchableFacility, value: string): boolean {
  return matchesInsuranceFilter(center, value);
}

const BROWSE_PAGE_SIZE = 12;


const RehabCenters = () => {
  const { data: approvedFacilities = [], isLoading: isFacilitiesLoading } = useStaticFacilities();
  // Static seed data is empty in production; show skeleton cards while the
  // database snapshot is loading so the page isn't blank for ~3s on cold
  // load (the lazy chunk arrives long before the data does).
  const showSkeletonCards = isFacilitiesLoading && approvedFacilities.length === 0;

  // Combine static data with approved facilities from database
  const allCenters = useMemo(() => {
    return [...treatmentCenters, ...approvedFacilities];
  }, [approvedFacilities]);

  const sorted = useMemo(() => {
    return [...allCenters].sort((a, b) => {
      const aF = (a as { hasFeaturedSubscription?: boolean }).hasFeaturedSubscription ? 1 : 0;
      const bF = (b as { hasFeaturedSubscription?: boolean }).hasFeaturedSubscription ? 1 : 0;
      if (bF !== aF) return bF - aF;
      if (b.featured !== a.featured) return b.featured ? 1 : -1;
      return b.rating - a.rating;
    });
  }, [allCenters]);

  const topRatedCenters = useMemo(() => sorted.slice(0, 6), [sorted]);

  const detoxCenters = useMemo(() =>
    sorted.filter(c => c.treatmentTypes?.some(t => /detox|withdrawal/i.test(t))).slice(0, 6),
    [sorted]);

  const inpatientCenters = useMemo(() =>
    sorted.filter(c => c.treatmentTypes?.some(t => /inpatient|residential/i.test(t))).slice(0, 6),
    [sorted]);

  const outpatientCenters = useMemo(() =>
    sorted.filter(c => c.treatmentTypes?.some(t => /outpatient|IOP/i.test(t))).slice(0, 6),
    [sorted]);

  const dualDiagnosisCenters = useMemo(() =>
    sorted.filter(c => c.treatmentTypes?.some(t => /dual.diagnosis|co.occurring|mental.health/i.test(t))).slice(0, 6),
    [sorted]);

  // Popular states for browse
  const popularStates = usStates.slice(0, 12);

  // ── Browse-all panel: URL-driven, single-select dropdowns + numeric pages ──
  // We use dedicated URL params (`browseTreatment`, `browseInsurance`,
  // `browsePage`) so this panel's state never collides with the search
  // form / /search-results query string and stays shareable on its own.
  const [searchParams, setSearchParams] = useSearchParams();
  const browseTreatment = searchParams.get("browseTreatment") ?? "";
  const browseInsurance = searchParams.get("browseInsurance") ?? "";
  const browsePage = Math.max(1, parseInt(searchParams.get("browsePage") ?? "1", 10) || 1);

  // Single-filter combos redirect to their dedicated, indexable hub page.
  // This keeps the filter URL safely shareable while consolidating SEO
  // signals on the hub. Dual-filter combos fall through and stay noindex.
  // Vercel-side 301 parity for these query→path mappings lives in vercel.json.
  const hubRedirect = resolveFilterHubRedirect({ browseTreatment, browseInsurance });

  const browseFiltered = useMemo(() => {
    return sorted.filter(
      (c) => matchesTreatment(c, browseTreatment) && matchesInsurance(c, browseInsurance),
    );
  }, [sorted, browseTreatment, browseInsurance]);

  // Facet counts power the "(N)" badges next to each dropdown option, so
  // users can see which filter values have results before clicking. Counted
  // against the *other* filter's selection so each dropdown shows
  // "given the current insurance selection, how many facilities match
  // each treatment" and vice versa — never self-suppressing.
  const treatmentFacetSource = useMemo(
    () => sorted.filter((c) => matchesInsurance(c, browseInsurance)).map(asSearchableFacility),
    [sorted, browseInsurance],
  );
  const insuranceFacetSource = useMemo(
    () => sorted.filter((c) => matchesTreatment(c, browseTreatment)).map(asSearchableFacility),
    [sorted, browseTreatment],
  );
  const treatmentFacets = useMemo(
    () => countTreatmentFacets(treatmentFacetSource),
    [treatmentFacetSource],
  );
  const insuranceFacets = useMemo(
    () => countInsuranceFacets(insuranceFacetSource),
    [insuranceFacetSource],
  );

  const browseTotalPages = Math.max(1, Math.ceil(browseFiltered.length / BROWSE_PAGE_SIZE));
  const browseSafePage = Math.min(browsePage, browseTotalPages);
  const browsePaginated = useMemo(() => {
    const start = (browseSafePage - 1) * BROWSE_PAGE_SIZE;
    return browseFiltered.slice(start, start + BROWSE_PAGE_SIZE);
  }, [browseFiltered, browseSafePage]);

  // Anchor for scroll-on-paginate; lets the page jump back to the panel when
  // users click a different page so they don't lose their place mid-results.
  const browseAnchorRef = useRef<HTMLDivElement | null>(null);

  const setBrowseParam = useCallback(
    (key: "browseTreatment" | "browseInsurance", value: string) => {
      const next = new URLSearchParams(searchParams);
      if (value && value !== "any") next.set(key, value);
      else next.delete(key);
      next.delete("browsePage"); // reset to page 1 on filter change
      setSearchParams(next, { replace: true });
      analytics.directoryFilter(value && value !== "any" ? "change" : "clear", {
        filter: key === "browseTreatment" ? "treatment" : "insurance",
        value: value && value !== "any" ? value : undefined,
        results_count: browseFiltered.length,
      });
    },
    [searchParams, setSearchParams, browseFiltered.length],
  );

  const setBrowsePage = useCallback(
    (page: number) => {
      const next = new URLSearchParams(searchParams);
      if (page <= 1) next.delete("browsePage");
      else next.set("browsePage", String(page));
      setSearchParams(next, { replace: true });
      analytics.directoryFilter("paginate", {
        page,
        results_count: browseFiltered.length,
      });
      // Defer scroll so DOM has rendered the new page before we move.
      requestAnimationFrame(() => {
        browseAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [searchParams, setSearchParams, browseFiltered.length],
  );

  const clearBrowseFilters = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete("browseTreatment");
    next.delete("browseInsurance");
    next.delete("browsePage");
    setSearchParams(next, { replace: true });
    analytics.directoryFilter("clear", { filter: "all" });
  }, [searchParams, setSearchParams]);

  // If the URL points to a page beyond the current filtered range (e.g. user
  // narrowed filters via back-button), normalize it so the visible state and
  // URL stay in sync without forcing a reload.
  useEffect(() => {
    if (browsePage > browseTotalPages && searchParams.get("browsePage")) {
      const next = new URLSearchParams(searchParams);
      next.delete("browsePage");
      setSearchParams(next, { replace: true });
    }
  }, [browsePage, browseTotalPages, searchParams, setSearchParams]);

  const browseHasFilter = Boolean(browseTreatment || browseInsurance);

  // Sliding window of up to 5 numeric page buttons, mirroring the convention
  // used on /search-results so users get a consistent pagination feel.
  const browsePageNumbers = useMemo(() => {
    const total = browseTotalPages;
    const current = browseSafePage;
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  }, [browseTotalPages, browseSafePage]);

  const handleSearchComplete = () => {
    // Search form handles navigation
  };

  const faqItems = [
    {
      question: "How do I find the right treatment center?",
      answer: "Start by considering your specific needs: the type of addiction, preferred location, insurance coverage, and treatment approach. Our search tools help filter centers by these criteria. You can also contact our specialists for personalized recommendations."
    },
    {
      question: "What types of treatment programs are available?",
      answer: "Common options include inpatient/residential treatment (24/7 care), outpatient programs (flexible scheduling), detox programs (medically supervised withdrawal), and dual diagnosis treatment (for co-occurring mental health conditions)."
    },
    {
      question: "Does insurance cover addiction treatment?",
      answer: "Most insurance plans provide coverage for addiction treatment under the Mental Health Parity Act. Coverage varies by plan and provider. Many treatment centers offer insurance verification to help you understand your benefits before admission."
    },
    {
      question: "How long does treatment typically last?",
      answer: "Treatment duration varies based on individual needs. Detox typically lasts 5-10 days, while residential programs often range from 30-90 days. Outpatient programs may continue for several months. Longer treatment is generally associated with better outcomes."
    },
    {
      question: "Are the treatment centers verified?",
      answer: "Yes, we verify state licensing, accreditation from organizations like The Joint Commission or CARF, and confirm that facilities meet quality standards. Look for the verified badge on center profiles."
    }
  ];

  // ── Per-variant SEO meta ──
  // Each unique combo of treatment + insurance + page must surface its own
  // title/description/canonical so crawlers don't see N URLs share the same
  // metadata. Filtered combos canonicalize back to the bare /rehab-centers
  // (and are noindexed) to avoid index-bloat from filter facets, while
  // paginated views self-canonicalize so page 2+ isn't dedup'd against page 1.
  const browseTreatmentLabel = browseTreatment
    ? (BROWSE_TREATMENTS.find((o) => o.value === browseTreatment)?.label ?? "")
    : "";
  const browseInsuranceLabel = browseInsurance
    ? (BROWSE_INSURERS.find((o) => o.value === browseInsurance)?.label ?? "")
    : "";

  const seoTitleParts: string[] = [];
  if (browseTreatmentLabel) seoTitleParts.push(browseTreatmentLabel);
  seoTitleParts.push("Rehab Centers");
  if (browseInsuranceLabel) seoTitleParts.push(`Accepting ${browseInsuranceLabel}`);
  const seoBaseTitle = browseHasFilter
    ? seoTitleParts.join(" ")
    : "Find Rehab Centers Near You";
  const seoTitle =
    browseSafePage > 1 ? `${seoBaseTitle} — Page ${browseSafePage}` : seoBaseTitle;

  const descSegments: string[] = [];
  descSegments.push(
    `Browse ${browseFiltered.length} verified addiction treatment centers${
      browseTreatmentLabel ? ` offering ${browseTreatmentLabel.toLowerCase()}` : ""
    }${browseInsuranceLabel ? ` that accept ${browseInsuranceLabel}` : ""}.`,
  );
  if (browseSafePage > 1) {
    descSegments.push(`Page ${browseSafePage} of ${browseTotalPages}.`);
  }
  descSegments.push(
    "Compare programs, check insurance, and find the right rehab facility for your recovery journey.",
  );
  const seoDescription = descSegments.join(" ");

  // Canonical: filtered combos collapse to the base URL (filter facets are
  // not indexable), but paginated variants of the unfiltered list keep
  // ?browsePage=N so each page is its own canonical target.
  const seoCanonical = browseHasFilter
    ? "/rehab-centers"
    : browseSafePage > 1
      ? `/rehab-centers?browsePage=${browseSafePage}`
      : "/rehab-centers";

  const seoNoindex = browseHasFilter;

  // rel="prev"/"next" — only emit on indexable (unfiltered) paginated views
  // so crawlers can stitch page 1 → N together without surfacing filter-facet
  // variants we intentionally noindex.
  const seoPrevUrl = !seoNoindex && browseSafePage > 1
    ? (browseSafePage - 1 === 1 ? "/rehab-centers" : `/rehab-centers?browsePage=${browseSafePage - 1}`)
    : undefined;
  const seoNextUrl = !seoNoindex && browseSafePage < browseTotalPages
    ? `/rehab-centers?browsePage=${browseSafePage + 1}`
    : undefined;

  // Early return: 301-equivalent client redirect for single-filter combos.
  // Placed after all hooks so React's rules-of-hooks aren't violated.
  if (hubRedirect) {
    return <Navigate to={hubRedirect} replace />;
  }

  return (
    <Layout>
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonical={seoCanonical}
        prevUrl={seoPrevUrl}
        nextUrl={seoNextUrl}
        noindex={seoNoindex}
        structuredData={!seoNoindex ? [
          generateDirectoryCollectionSchema({
            name: seoBaseTitle,
            description: seoDescription,
            canonicalUrl: seoCanonical,
            resultCount: browseFiltered.length,
            currentPage: browseSafePage,
            totalPages: browseTotalPages,
            pageSize: BROWSE_PAGE_SIZE,
            prevUrl: seoPrevUrl,
            nextUrl: seoNextUrl,
            facilities: browsePaginated.slice(0, 10).map((c: { name: string; city: string; state: string; slug: string; [k: string]: unknown }) => ({
              name: c.name,
              city: c.city,
              state: c.state,
              slug: c.slug,
            })),
          }),
        ] : undefined}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Find Rehab", url: "/rehab-centers" },
        ]}
      />
      
      {/* Hero — main DIRECTORY hub. Distinct from every other archetype
          by leading with a SEARCH FORM. Smaller footprint than the
          State page hero per the brief.
          NOTE: `overflow-hidden` removed because it clipped the
          SearchForm directory-variant dropdowns (treatment + insurance
          MultiSelectDropdown + ZIP LocationSuggestionsDropdown) when
          they extended below the hero's bottom edge. The background
          image already has `inset-0` + the section has its own
          rounded-2xl content card, so nothing visual relies on the
          clip. */}
      <section className="relative border-b border-white/5">
        <img
          src="https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1920&q=80"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/85 to-primary/70" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,255,255,0.06),_transparent_55%)]" />

        <div className="container relative z-10 py-7 md:py-10">
          <BreadcrumbNav
            className="mb-4 [&_*]:!text-white/70 [&_a:hover]:!text-white"
            variant="dark"
            items={[{ label: "Treatment Centers" }]}
          />
          <div className="mb-5 text-center max-w-2xl mx-auto">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm ring-1 ring-white/15">
              <Search className="h-3 w-3" />
              Directory · Search Enabled
            </div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-white md:text-3xl lg:text-4xl">
              Find Treatment Centers
            </h1>
            <p className="mt-2 text-sm md:text-base text-white/85 max-w-lg mx-auto">
              Search verified addiction treatment centers nationwide. Filter by city, treatment, or insurance.
            </p>
          </div>

          {/* Search form — the page's signature affordance, kept
              prominently in the hero. */}
          <SearchForm
            variant="directory"
            targetPath="/search-results"
            onSearchComplete={handleSearchComplete}
          />

          {/* Premium stat tiles — replaces the previous inline stats. */}
          <div className="mt-5 grid grid-cols-3 gap-2 max-w-2xl mx-auto">
            <LocationStatTile
              size="sm"
              label="Verified Centers"
              value={`${allCenters.length.toLocaleString()}+`}
              icon={Building2}
            />
            <LocationStatTile
              size="sm"
              label="Credentials"
              value="Verified"
              icon={Shield}
            />
            <LocationStatTile
              size="sm"
              label="Reviews"
              value="Real"
              icon={Star}
            />
          </div>
        </div>
      </section>

      {/* Featured facilities — geo-aware paid rotation; self-hides when the
          visitor's state / nearby / national pools are all empty. */}
      <HomepageGeoFeaturedRail />

      {/* Featured (paid) first, then by rating: not a "top rated" ranking */}
      <section className="bg-background py-10 md:py-14">
        <div className="container">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                <Award className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                Featured and Listed Programs
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Highly rated treatment centers trusted by thousands
              </p>
            </div>
            <Link 
              to="/search-results?sort=rating-high" 
              className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {showSkeletonCards ? (
            <TreatmentCenterCardSkeletonGrid count={6} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {topRatedCenters.map((center) => (
                <TreatmentCenterCard
                  key={center.id}
                  center={center}
                  featured={center.featured}
                />
              ))}
            </div>
          )}

          <div className="mt-6 text-center sm:hidden">
            <Link to="/search-results?sort=rating-high">
              <Button variant="outline" size="sm" className="gap-2">
                View All Programs
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Detox Programs */}
      {detoxCenters.length > 0 && (
        <section className="bg-secondary/30 border-t border-border py-10 md:py-14">
          <div className="container">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Clock className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  Detox Programs
                </h2>
                <p className="text-sm text-muted-foreground mt-1">Medical detoxification and withdrawal management</p>
              </div>
              <Link to="/search-results?treatmentType=detox" className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {detoxCenters.map((center) => (
                <TreatmentCenterCard key={center.id} center={center} featured={center.featured} />
              ))}
            </div>
            <div className="mt-6 text-center sm:hidden">
              <Link to="/search-results?treatmentType=detox">
                <Button variant="outline" size="sm" className="gap-2">View All Detox Programs <ChevronRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Inpatient / Residential */}
      {inpatientCenters.length > 0 && (
        <section className="bg-background py-10 md:py-14 border-t border-border">
          <div className="container">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Building2 className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  Inpatient &amp; Residential
                </h2>
                <p className="text-sm text-muted-foreground mt-1">24/7 residential treatment programs</p>
              </div>
              <Link to="/search-results?treatmentType=inpatient" className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {inpatientCenters.map((center) => (
                <TreatmentCenterCard key={center.id} center={center} featured={center.featured} />
              ))}
            </div>
            <div className="mt-6 text-center sm:hidden">
              <Link to="/search-results?treatmentType=inpatient">
                <Button variant="outline" size="sm" className="gap-2">View All Inpatient Programs <ChevronRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Outpatient Programs */}
      {outpatientCenters.length > 0 && (
        <section className="bg-secondary/30 py-10 md:py-14 border-t border-border">
          <div className="container">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Users className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  Outpatient Programs
                </h2>
                <p className="text-sm text-muted-foreground mt-1">Flexible outpatient and IOP treatment options</p>
              </div>
              <Link to="/search-results?treatmentType=outpatient" className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {outpatientCenters.map((center) => (
                <TreatmentCenterCard key={center.id} center={center} featured={center.featured} />
              ))}
            </div>
            <div className="mt-6 text-center sm:hidden">
              <Link to="/search-results?treatmentType=outpatient">
                <Button variant="outline" size="sm" className="gap-2">View All Outpatient Programs <ChevronRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Dual Diagnosis */}
      {dualDiagnosisCenters.length > 0 && (
        <section className="bg-background py-10 md:py-14 border-t border-border">
          <div className="container">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Heart className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  Dual Diagnosis Treatment
                </h2>
                <p className="text-sm text-muted-foreground mt-1">Programs for co-occurring mental health and substance use</p>
              </div>
              <Link to="/search-results?treatmentType=dual-diagnosis" className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {dualDiagnosisCenters.map((center) => (
                <TreatmentCenterCard key={center.id} center={center} featured={center.featured} />
              ))}
            </div>
            <div className="mt-6 text-center sm:hidden">
              <Link to="/search-results?treatmentType=dual-diagnosis">
                <Button variant="outline" size="sm" className="gap-2">View All Dual Diagnosis Programs <ChevronRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Browse all centers — single-select filters + numeric pagination.
          Lives between the curated rows and the State/FAQ blocks so users
          who scroll past the highlights still get a tool to narrow the full
          directory without leaving /rehab-centers. */}
      <section
        id="browse-all"
        ref={browseAnchorRef}
        className="bg-background border-t border-border py-10 md:py-14 scroll-mt-24"
      >
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                <Filter className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                Browse All Rehab Centers
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Narrow by treatment type or insurance — page through every verified facility.
              </p>
            </div>
            <p
              className="text-sm text-muted-foreground"
              aria-live="polite"
            >
              {browseFiltered.length === 0 ? (
                "No matches"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {(browseSafePage - 1) * BROWSE_PAGE_SIZE + 1}
                    –
                    {Math.min(browseSafePage * BROWSE_PAGE_SIZE, browseFiltered.length)}
                  </span>{" "}
                  of <span className="font-medium text-foreground">{browseFiltered.length}</span>
                </>
              )}
            </p>
          </div>

          {/* Filter row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[1fr_1fr_auto] gap-3 mb-6 p-4 rounded-xl border border-border bg-card">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> Treatment type
              </label>
              <Select
                value={browseTreatment || "any"}
                onValueChange={(v) => setBrowseParam("browseTreatment", v)}
              >
                <SelectTrigger className="w-full h-10 text-sm bg-background">
                  <SelectValue placeholder="Any treatment type" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border shadow-lg max-h-72">
                  <SelectItem value="any" className="text-sm">Any treatment type</SelectItem>
                  {BROWSE_TREATMENTS.map((opt) => {
                    const count = treatmentFacets[opt.value] ?? 0;
                    return (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="text-sm"
                        disabled={count === 0 && browseTreatment !== opt.value}
                      >
                        <span className="flex items-center gap-2">
                          <span>{opt.label}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">({count.toLocaleString()})</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" /> Insurance
              </label>
              <Select
                value={browseInsurance || "any"}
                onValueChange={(v) => setBrowseParam("browseInsurance", v)}
              >
                <SelectTrigger className="w-full h-10 text-sm bg-background">
                  <SelectValue placeholder="Any insurance" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border shadow-lg max-h-72">
                  <SelectItem value="any" className="text-sm">Any insurance</SelectItem>
                  {BROWSE_INSURERS.map((opt) => {
                    const count = insuranceFacets[opt.value] ?? 0;
                    return (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="text-sm"
                        disabled={count === 0 && browseInsurance !== opt.value}
                      >
                        <span className="flex items-center gap-2">
                          <span>{opt.label}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">({count.toLocaleString()})</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              {browseHasFilter ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 gap-2 w-full md:w-auto"
                  onClick={clearBrowseFilters}
                >
                  <X className="h-4 w-4" /> Clear
                </Button>
              ) : (
                <div className="hidden md:block h-10" aria-hidden="true" />
              )}
            </div>
          </div>

          {/* Results grid */}
          {browsePaginated.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {browsePaginated.map((center) => (
                <TreatmentCenterCard
                  key={center.id}
                  center={center}
                  featured={center.featured}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Friendly empty-state with actionable alternatives */}
              <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-card to-card p-6 sm:p-8 text-center">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 mb-4">
                  <Search className="h-6 w-6 text-primary" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl md:text-2xl font-bold text-foreground">
                  No centers match{" "}
                  {browseTreatmentLabel && browseInsuranceLabel
                    ? `${browseTreatmentLabel} + ${browseInsuranceLabel}`
                    : browseTreatmentLabel || browseInsuranceLabel || "your filters"}{" "}
                  yet
                </h3>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl mx-auto">
                  This combination is rare in our verified directory. Try one of the
                  options below — or widen the search and compare
                  with vetted centers nationwide, free.
                </p>

                {/* Prominent contact CTA — surfaced inside the empty card so the
                    fastest path forward (a phone call) is one tap away. */}
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <a
                    href="tel:1-800-662-4357"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors w-full sm:w-auto"
                    aria-label="Call SAMHSA national helpline 1-800-662-4357 — free, confidential, 24/7"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call 1-800-662-4357
                  </a>
                  <Link to="/search-results"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary/30 hover:text-primary transition-colors w-full sm:w-auto"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Browse all centers
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Free • Confidential • 24/7 helpline
                </p>

                {/* Quick filter-relaxation chips */}
                {browseHasFilter && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    {browseTreatment && browseInsurance && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 gap-1.5"
                          onClick={() => setBrowseParam("browseInsurance", "any")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Remove “{browseInsuranceLabel}”
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 gap-1.5"
                          onClick={() => setBrowseParam("browseTreatment", "any")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Remove “{browseTreatmentLabel}”
                        </Button>
                      </>
                    )}
                    <Button
                      variant="default"
                      size="sm"
                      className="h-9 gap-1.5"
                      onClick={clearBrowseFilters}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      See all listed centers
                    </Button>
                  </div>
                )}

                {/* Suggested alternative treatment filters */}
                {browseTreatment && (
                  <div className="mt-6 text-left max-w-2xl mx-auto">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      Try a related treatment type
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {BROWSE_TREATMENTS
                        .filter((t) => t.value !== browseTreatment)
                        .slice(0, 5)
                        .map((t) => (
                          <Button
                            key={t.value}
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => setBrowseParam("browseTreatment", t.value)}
                          >
                            {t.label}
                          </Button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Suggested alternative insurance filters */}
                {browseInsurance && (
                  <div className="mt-5 text-left max-w-2xl mx-auto">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      Try another insurance plan
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {BROWSE_INSURERS
                        .filter((i) => i.value !== browseInsurance)
                        .slice(0, 5)
                        .map((i) => (
                          <Button
                            key={i.value}
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => setBrowseParam("browseInsurance", i.value)}
                          >
                            {i.label}
                          </Button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Broaden by location — popular city hubs + all-states link.
                    Helps users widen their search when filter combos return zero. */}
                <div className="mt-7 text-left max-w-2xl mx-auto">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 text-center">
                    Or broaden your search by location
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      { label: "Los Angeles, CA", to: "/rehab-centers/california/los-angeles" },
                      { label: "Houston, TX", to: "/rehab-centers/texas/houston" },
                      { label: "Miami, FL", to: "/rehab-centers/florida/miami" },
                      { label: "New York, NY", to: "/rehab-centers/new-york/new-york-city" },
                      { label: "Phoenix, AZ", to: "/rehab-centers/arizona/phoenix" },
                      { label: "Chicago, IL", to: "/rehab-centers/illinois/chicago" },
                    ].map((c) => (
                      <Link
                        key={c.label}
                        to={c.to}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary transition-colors"
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {c.label}
                      </Link>
                    ))}
                  </div>
                  <div className="mt-3 text-center">
                    <Link
                      to="/locations"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      Browse all 50 states
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Zero-result recovery CTA (already wired with telemetry) */}
              <NoResultsDirectoryCTA
                treatmentTypes={browseTreatment ? [browseTreatmentLabel || browseTreatment] : []}
                insuranceTypes={browseInsurance ? [browseInsuranceLabel || browseInsurance] : []}
                source="rehab_centers_directory"
              />
            </div>
          )}

          {/* Pagination */}
          <PaginationFooter
            page={browseSafePage}
            pageSize={BROWSE_PAGE_SIZE}
            totalPages={browseTotalPages}
            totalItems={browseFiltered.length}
            onPageChange={setBrowsePage}
            onPageSizeChange={() => {
              /* page size fixed for canonical hub SEO stability */
            }}
            itemLabel="center"
            hidePageSize
          />
        </div>
      </section>


      <section className="bg-secondary/30 border-y border-border py-10 md:py-14">
        <div className="container">
          <div className="text-center mb-8">
            <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center justify-center gap-2">
              <MapPin className="h-5 w-5 md:h-6 md:w-6 text-primary" />
              Browse by State
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Find treatment centers in your area
            </p>
          </div>

          {/* Popular States Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
            {popularStates.map((state) => (
              <Link
                key={state.slug}
                to={`/rehab-centers/${state.slug}`}
                className="group flex items-center gap-2 rounded-lg border border-border bg-card p-3 hover:border-primary/50 hover:bg-primary/5 transition-all"
              >
                <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <span className="text-sm font-medium text-foreground truncate">
                  {state.name}
                </span>
              </Link>
            ))}
          </div>

          {/* All States Expandable */}
          <div className="text-center">
            <Accordion type="single" collapsible className="max-w-4xl mx-auto">
              <AccordionItem value="all-states" className="border-none">
                <AccordionTrigger className="justify-center gap-2 text-sm font-medium text-primary hover:no-underline py-2">
                  View All 50 States
                </AccordionTrigger>
                <AccordionContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-4">
                    {usStates.map((state) => (
                      <Link
                        key={state.slug}
                        to={`/rehab-centers/${state.slug}`}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors py-1"
                      >
                        {state.name}
                      </Link>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Treatment Types Quick Links */}
      <section className="bg-background py-10 md:py-14">
        <div className="container">
          <div className="text-center mb-8">
            <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">
              Treatment Options
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Explore different types of treatment programs
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { title: "Detox", icon: Clock, href: "/treatment-types/detox-programs", desc: "Medical detoxification" },
              { title: "Inpatient", icon: Building2, href: "/treatment-types/residential-inpatient", desc: "24/7 residential care" },
              { title: "Outpatient", icon: Users, href: "/treatment-types/outpatient-programs", desc: "Flexible scheduling" },
              { title: "Dual Diagnosis", icon: Heart, href: "/treatment-types/dual-diagnosis", desc: "Co-occurring disorders" },
              { title: "Alcohol Rehab", icon: Shield, href: "/treatment-types/alcohol-rehabilitation", desc: "Alcohol treatment" },
              { title: "Drug Rehab", icon: Award, href: "/treatment-types/drug-addiction", desc: "Drug addiction care" },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className="group flex flex-col items-center rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:shadow-sm transition-all text-center"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold text-sm text-foreground mb-1">{item.title}</h3>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-secondary/30 border-t border-border py-10 md:py-14">
        <div className="container">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                <HelpCircle className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Common questions about finding treatment
              </p>
            </div>

            <Accordion type="single" collapsible className="space-y-3">
              {faqItems.map((faq, index) => (
                <AccordionItem 
                  key={index} 
                  value={`faq-${index}`}
                  className="bg-card rounded-lg border border-border px-4 data-[state=open]:border-primary/30"
                >
                  <AccordionTrigger className="text-left text-sm font-medium hover:no-underline py-4">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>

            <div className="mt-6 text-center">
              <Link to="/faq">
                <Button variant="outline" size="sm" className="gap-2">
                  View All FAQs
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SEO Internal Linking Section */}
      <InternalLinkingSection
        title="Explore More Resources"
        description="Find treatment options by location, insurance, or learn more about recovery"
        variant="grid"
        groups={[
          { title: "Find Treatment Near You", links: nearMeLinks.slice(0, 5) },
          { title: "Insurance Coverage", links: insuranceLinks.slice(0, 5) },
          { title: "Recovery Guides", links: resourceLinks.slice(0, 5) },
        ]}
      />

      {/* CTA Banner */}
      <section className="border-t border-border bg-card py-10 md:py-12">
        <div className="container">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 md:flex-row rounded-xl border border-border bg-gradient-to-r from-primary/5 to-primary/10 p-5 md:p-6">
            <div className="relative shrink-0">
              <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 p-0.5 ring-1 ring-primary/10">
                <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-b from-background to-secondary/50">
                  <img 
                    src={supportSpecialistImg} 
                    alt="Support specialist ready to help" 
                    className="w-full h-full object-cover object-top scale-110"
                  />
                </div>
              </div>
              <div className="absolute bottom-0 right-0 flex items-center gap-1 rounded-full bg-card px-2 py-0.5 shadow-sm border border-border">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                </span>
                <span className="text-xs font-medium text-foreground">Online</span>
              </div>
            </div>
            
            <div className="flex-1 text-center md:text-left">
              <h2 className="mb-1 font-display text-base font-bold text-foreground md:text-lg">
                Need Help Finding the Right Center?
              </h2>
              <p className="text-muted-foreground text-sm max-w-md">
                Our specialists provide free, confidential guidance on treatment options.
              </p>
            </div>
            
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Link to="/search-results">
                <Button size="sm" className="w-full gap-2 sm:w-auto">
                  <Search className="h-4 w-4" />
                  Search Treatment Centers
                </Button>
              </Link>
              <Link to="/contact">
                <Button size="sm" variant="outline" className="w-full gap-2 sm:w-auto">
                  <Phone className="h-4 w-4" />
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default RehabCenters;
