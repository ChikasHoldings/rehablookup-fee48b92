import { useMemo } from "react";
import { Navigate, useParams, useLocation } from "react-router-dom";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { getCityImage } from "@/data/locationImages";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { cityScope, filterExact, normalizeState } from "@/lib/location";
import { resolveCity } from "@/lib/cityLookup";
import { treatmentCenters } from "@/data/treatmentCenters";
import { substancePages } from "@/data/seoSubstanceConfig";
import { SmartInternalLinks } from "@/components/seo/SmartInternalLinks";
import { shouldEmitFAQSchema, validatePage } from "@/utils/seoPageValidator";

export default function SubstanceCityPage() {
  const { stateSlug, citySlug } = useParams<{ stateSlug: string; citySlug: string }>();
  const location = useLocation();
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const substanceSlug = useMemo(() => {
    const parts = location.pathname.replace(/^\//, "").split("/");
    return parts[0] || "";
  }, [location.pathname]);

  const substance = useMemo(() => substancePages.find((s) => s.slug === substanceSlug) || null, [substanceSlug]);
  const resolved = useMemo(() => resolveCity(stateSlug, citySlug), [stateSlug, citySlug]);
  const stateData = resolved?.state ?? null;
  const cityData = resolved?.city ?? null;

  const { facilities, directMatchCount, stateFallbackCount } = useMemo(() => {
    if (!substance || !stateData || !cityData) {
      return { facilities: [], directMatchCount: 0, stateFallbackCount: 0 };
    }
    const all = [...treatmentCenters, ...approvedFacilities];
    const keywords = substance.filterKeys.map((k) => k.toLowerCase());
    // ONE canonical membership predicate, shared with search and the
    // Node generators — not a private citiesMatch/normalizeState pair.
    const scope = cityScope(cityData.name, stateData.name);
    const scopeState = normalizeState(stateData.name);

    // Second dimension: this page's EXISTING keyword matcher, applied
    // UNCHANGED. Only the geography around it moved.
    const keyMatches = (f: typeof all[number]) =>
      Boolean(
        f.treatmentTypes?.some((t) => keywords.some((k) => t.toLowerCase().includes(k))) ||
          keywords.some((k) => f.description?.toLowerCase().includes(k)),
      );

    // The rendered set: exact city membership AND the keyword filter.
    // The old ladder dropped the keyword filter (city-all) and then the
    // city itself (state-all) whenever fewer than three matched, so a
    // sparse page listed facilities that were in neither the city nor
    // the facet. A sparse page is now a short page.
    const cityMatched = filterExact(all, scope).filter(keyMatches);

    // NOT rendered and NOT counted anywhere in the copy — the
    // pre-existing `validatePage` input, kept so correcting the LISTING
    // does not silently re-decide the unrelated indexability policy.
    const stateAll = all.filter((f) => normalizeState(f.state) === scopeState);

    return {
      facilities: cityMatched.slice(0, 12),
      directMatchCount: cityMatched.length,
      stateFallbackCount: stateAll.length,
    };
  }, [approvedFacilities, substance, stateData, cityData]);

  // Indexability is deliberately UNCHANGED by this correction:
  // `validatePage` already received `directMatchCount` before it, and
  // `stateFallbackCount` is still the same statewide tally. Fixing the
  // rendered list must not add or remove a single noindex URL.
  const validation = validatePage("substance-city", directMatchCount, { stateFallbackCount });

  if (!substance || !stateData || !cityData) {
    return <Navigate to="/treatment-types" replace />;
  }

  const { name: stateName, abbreviation } = stateData;
  const cityName = cityData.name;
  const pageTitle = `${substance.title} in ${cityName}, ${abbreviation}`;
  const canonicalPath = `/${substanceSlug}/${stateSlug}/${citySlug}`;

  const faqs = [
    {
      question: `What ${substance.conditionName.toLowerCase()} treatment options are available in ${cityName}?`,
      answer: `${cityName}, ${stateName} offers multiple treatment options for ${substance.conditionName.toLowerCase()} including medical detox, residential treatment, intensive outpatient programs (IOP), and outpatient counseling. Programs use evidence-based approaches such as CBT, DBT, and medication-assisted treatment (MAT).`,
    },
    {
      question: `Does insurance cover ${substance.conditionName.toLowerCase()} rehab in ${cityName}?`,
      answer: `Yes, under federal parity laws, most insurance plans must cover substance abuse treatment. Medicaid, Medicare, and private insurance all provide coverage for ${substance.conditionName.toLowerCase()} treatment in ${cityName}, ${stateName}. Contact your insurer and the facility to confirm what your specific plan covers.`,
    },
    {
      question: `How long does ${substance.conditionName.toLowerCase()} treatment take in ${cityName}?`,
      answer: `Treatment duration varies based on severity and individual needs. Programs in ${cityName} range from 30-day intensive programs to 90-day residential treatment and ongoing outpatient support. Longer treatment durations are generally associated with better outcomes.`,
    },
    {
      question: `How do I choose the right ${substance.conditionName.toLowerCase()} program in ${cityName}?`,
      answer: `Consider the facility's accreditation (JCAHO or CARF), available treatment modalities, staff qualifications, insurance acceptance, and aftercare support. RehabLookup does not independently verify licensing or treatment approaches, so confirm them with each facility.`,
    },
  ];

  const structuredData: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      name: pageTitle,
      description: `Find ${substance.conditionName.toLowerCase()} treatment in ${cityName}, ${stateName}.`,
      url: `https://rehablookup.com${canonicalPath}`,
      about: { "@type": "MedicalCondition", name: substance.conditionName },
      specialty: "Addiction Medicine",
      lastReviewed: new Date().toISOString().split("T")[0],
    },
  ];

  if (shouldEmitFAQSchema(faqs)) {
    structuredData.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    });
  }

  const nearbyCities = stateData.cities
    .filter((c) => c.slug !== citySlug)
    .slice(0, 6)
    .map((c) => ({
      title: `${substance.title} in ${c.name}`,
      href: `/${substanceSlug}/${stateSlug}/${c.slug}`,
    }));

  const otherSubstances = substancePages
    .filter((s) => s.slug !== substanceSlug)
    .slice(0, 6)
    .map((s) => ({
      title: `${s.title} in ${cityName}`,
      href: `/${s.slug}/${stateSlug}/${citySlug}`,
    }));

  return (
    <SEOLandingTemplate
      title={pageTitle}
      metaTitle={`${substance.title} in ${cityName}, ${abbreviation} — Find Help | RehabLookup`}
      metaDescription={`Find ${substance.conditionName.toLowerCase()} treatment centers in ${cityName}, ${stateName}. Compare listed programs, check insurance, get help today.`}
      canonical={`https://rehablookup.com${canonicalPath}`}
      noindex={!validation.shouldIndex}
      structuredData={structuredData}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: substance.title, url: `/${substanceSlug}` },
        { name: stateName, url: `/${substanceSlug}/${stateSlug}` },
        { name: cityName, url: canonicalPath },
      ]}
      heroTitle={pageTitle}
      heroSubtitle={`Find listed ${substance.conditionName.toLowerCase()} treatment programs in ${cityName}, ${stateName}. Licensing and accreditation are shown as each facility reports them; confirm them with the facility.`}
      heroLocation={`${cityName}, ${abbreviation}`}
      heroBadge="Listed Programs"
      heroImage={getCityImage(stateSlug, citySlug)}
      introContent={`Searching for ${substance.conditionName.toLowerCase()} treatment in ${cityName}, ${stateName}? RehabLookup lists treatment facilities from SAMHSA's public locator and facility updates. Whether you need medical detox, residential treatment, or outpatient support, the directory helps you compare programs and find the right fit in ${cityName}.`}
      sections={[
        {
          heading: `${substance.conditionName} Treatment Options in ${cityName}`,
          content: `${cityName} offers a range of ${substance.conditionName.toLowerCase()} treatment programs including medical detoxification, residential inpatient care, partial hospitalization (PHP), intensive outpatient (IOP), and traditional outpatient services. Evidence-based approaches like cognitive behavioral therapy, motivational interviewing, and medication-assisted treatment are widely available.`,
        },
        {
          heading: `Finding the Right Program in ${cityName}`,
          content: `When choosing a ${substance.conditionName.toLowerCase()} treatment program in ${cityName}, consider accreditation status, treatment modalities, staff qualifications, and aftercare support. Listings on RehabLookup are not independently verified, so confirm licensing and credentials with each program. Many programs will check your insurance benefits before admission.`,
        },
        {
          heading: `Insurance & Cost in ${cityName}`,
          content: `Each listing shows the insurance the facility reports accepting, such as private insurance, Medicaid or Medicare; confirm with the facility. Under federal parity laws, substance-use treatment is covered at the same level as other medical care. Out-of-pocket costs depend on plan, level of care, and length of stay — many facilities will check your benefits before admission and some offer sliding-scale or financing options.`,
        },
        {
          heading: `Levels of Care Available`,
          content: `Programs in ${cityName} span the full continuum of care: medically-supervised detox (3–10 days), residential inpatient (28–90 days), partial hospitalization (5–6 days/week clinic-based), intensive outpatient (3–5 days/week), standard outpatient, and recovery housing. Clinicians match level of care to severity, co-occurring conditions, and home environment.`,
        },
        {
          heading: `What Recovery Looks Like in ${cityName}`,
          content: `After treatment, ${cityName} residents have access to community support including 12-step meetings, SMART Recovery groups, alumni programs, and outpatient counseling. Sober living homes and recovery community centers provide structure and peer accountability. Ask each provider how aftercare planning is built into discharge.`,
        },
        {
          heading: `About These Listings in ${cityName}`,
          content: `Listings show state licensing, accreditation and clinical credential details when a facility reports them; RehabLookup does not independently verify them, so confirm with the facility or the issuing authority. Featured placements are paid advertising and are labelled; Pro subscribers get priority placement.`,
        },
      ]}
      whatToExpect={[
        `An intake assessment with the facility you contact`,
        `Ask the facility to check your insurance benefits before admission`,
        `A ${substance.conditionName.toLowerCase()} treatment plan based on that assessment`,
        `Medically-supervised detox first if clinically indicated`,
        `Therapy, group support, and family programming through the stay`,
        `Ask about aftercare and sober living referrals at discharge`,
      ]}
      benefits={[
        `Listings sourced from SAMHSA's public treatment locator and facility updates`,
        `Compare ${cityName} programs side by side, free`,
        `Insurance shown as listed by each facility`,
        `Specialized tracks for ${substance.conditionName.toLowerCase()} including MAT where clinically indicated`,
        `Dual-diagnosis support for co-occurring mental health conditions`,
        `Continuing-care planning and alumni community for long-term recovery`,
      ]}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={directMatchCount}
      showMoreLink={`/rehab-centers/${stateSlug}/${citySlug}`}
      faqs={faqs}
      faqTreatmentType={substance.title}
      faqLocation={{ city: cityName, state: stateName }}
      relatedCityLinks={nearbyCities}
      relatedStateLinks={otherSubstances}
      showTreatmentLinks
      showInsuranceLinks
      ctaTitle={`Get ${substance.title} Help in ${cityName}`}
      ctaSubtitle={`Search and compare listed ${substance.conditionName.toLowerCase()} programs in ${cityName}, then contact facilities directly. Free, no account needed.`}
    >
      <SmartInternalLinks
        pageType="city"
        stateSlug={stateSlug!}
        stateName={stateName}
        citySlug={citySlug}
      />
    </SEOLandingTemplate>
  );
}
