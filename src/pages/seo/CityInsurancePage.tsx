import { useMemo } from "react";
import { Navigate, useParams } from "react-router-dom";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { getCityImage } from "@/data/locationImages";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { cityScope, citiesMatch, filterExact } from "@/lib/location";
import { treatmentCenters } from "@/data/treatmentCenters";
import { SmartInternalLinks } from "@/components/seo/SmartInternalLinks";
import { shouldEmitFAQSchema, validatePage } from "@/utils/seoPageValidator";
import {
  insurerConfigs,
  stateInsuranceConfigs,
} from "@/data/seoInsuranceStateConfig";
import { statesData } from "@/data/locationSeoData";
import { matchesInsuranceFilter, asSearchableFacility } from "@/lib/searchFilters";

export default function CityInsurancePage() {
  const { insurerSlug, stateSlug, citySlug } = useParams<{
    insurerSlug: string;
    stateSlug: string;
    citySlug: string;
  }>();

  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const insurer = useMemo(() => insurerConfigs.find((i) => i.slug === insurerSlug) || null, [insurerSlug]);
  const stateConfig = useMemo(() => stateInsuranceConfigs.find((s) => s.slug === stateSlug) || null, [stateSlug]);
  const stateData = useMemo(() => statesData.find((s) => s.slug === stateSlug) || null, [stateSlug]);

  const cityName = useMemo(() => {
    if (!citySlug) return null;
    return citySlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }, [citySlug]);

  const { facilities, exactMatchCount, indexabilityInventoryCount } = useMemo(() => {
    if (!insurer || !stateConfig || !cityName) {
      return { facilities: [], exactMatchCount: 0, indexabilityInventoryCount: 0 };
    }
    const allFacilities = [...treatmentCenters, ...approvedFacilities];
    // ONE canonical membership predicate, shared with search and the
    // Node generators — not a private citiesMatch/normalizeState pair.
    const scope = cityScope(cityName, stateConfig.state);

    // Use the shared insurance matcher (normalized + alias-aware). The
    // matcher resolves the insurer name to its canonical filter key so
    // "Self-Pay / Private Pay" lands on facilities tagged "Self-Pay/Private
    // Pay" (no spaces) — the inline `.includes()` here previously dropped
    // those silently. See docs/search-audit-2026-05-21.md §F1.
    //
    // The matcher itself is UNCHANGED by this correction. Insurance
    // semantics — what counts as accepting a plan, and the fact that
    // acceptance is not in-network status — are out of scope here; only
    // the geography wrapped around the matcher moved.
    const insMatch = (f: typeof allFacilities[number]) =>
      matchesInsuranceFilter(asSearchableFacility(f), insurer.name);

    // THE page's inventory: exact city membership AND the insurer
    // matcher. Nothing else. This page used to widen twice — first
    // dropping the insurer filter, then dropping the city — so a
    // "Cigna in Berkeley" page with no Cigna facility in Berkeley
    // listed Berkeley facilities that take other plans, or Cigna
    // facilities in Fresno, and reported that number as the answer to
    // "how many Cigna-accepting centers are in Berkeley".
    const exact = filterExact(allFacilities, scope).filter(insMatch);

    // NOT inventory. This reproduces the OLD widening ladder for the
    // sole purpose of feeding `validatePage`, so that correcting the
    // public list does not also flip this page family's pre-existing
    // indexability. It is never rendered, never counted in copy, and
    // never described as local inventory. It goes away with the
    // dedicated SEO indexability phase.
    //
    // FROZEN, deliberately. It uses the raw `.toLowerCase()` state
    // comparison main shipped — NOT `normalizeState` and NOT the
    // canonical scope above. That looks like a bug and is the opposite:
    // the two agree on every row in the live catalogue (every facility
    // state is a full name, e.g. "California"), but only the verbatim
    // copy makes "this correction changes zero noindex URLs" true by
    // construction instead of true-because-today's-data-happens-to-
    // agree. A future row stored as "CA" would join the public list via
    // the canonical predicate and still be invisible here, which is
    // correct: indexability policy is a later phase's call to change,
    // not a side effect of fixing geography.
    const legacyStateLower = stateConfig.state.toLowerCase();
    const legacyCityStateMatch = (f: typeof allFacilities[number]) =>
      citiesMatch(f.city, cityName) && f.state.toLowerCase() === legacyStateLower;

    const legacyInventory = () => {
      const legacyExact = allFacilities.filter((f) => legacyCityStateMatch(f) && insMatch(f));
      if (legacyExact.length >= 3) return legacyExact.slice(0, 12).length;
      const cityFallback = allFacilities.filter(legacyCityStateMatch);
      if (cityFallback.length >= 3) return cityFallback.slice(0, 12).length;
      return allFacilities
        .filter((f) => f.state.toLowerCase() === legacyStateLower && insMatch(f))
        .slice(0, 12).length;
    };

    return {
      facilities: exact.slice(0, 12),
      // The ONLY number this page may publish as "N facilities
      // accepting <insurer> in <city>". Uncapped — `facilities` is
      // capped at 12 for page weight, the count is not.
      exactMatchCount: exact.length,
      indexabilityInventoryCount: legacyInventory(),
    };
  }, [approvedFacilities, insurer, stateConfig, cityName]);

  if (!insurer || !stateConfig || !cityName) {
    return <Navigate to="/insurance" replace />;
  }

  // See `indexabilityInventoryCount` above: the pre-PR validator input,
  // preserved verbatim so this correction introduces zero new noindex
  // URLs and zero newly indexable ones.
  const validation = validatePage("city-insurance", indexabilityInventoryCount);
  const pageTitle = `${insurer.name} Rehab Coverage in ${cityName}, ${stateData?.abbreviation || stateConfig.state}`;

  const faqs = [
    {
      question: `Does ${insurer.name} cover rehab in ${cityName}?`,
      answer: `Yes, ${insurer.name} is required to cover substance abuse treatment under the Mental Health Parity and Addiction Equity Act. In ${cityName}, ${stateConfig.state}, this includes medical detox, inpatient and outpatient rehabilitation, medication-assisted treatment, and therapy sessions. Coverage specifics depend on your plan type and network status. ${stateConfig.medicaidExpanded ? `${stateConfig.state} has expanded Medicaid, providing additional coverage options.` : ""}`,
    },
    {
      question: `How do I verify ${insurer.name} benefits in ${cityName}?`,
      answer: `Call the member services number on your ${insurer.name} card and ask about "substance use disorder" or "behavioral health" benefits. Inquire about in-network facilities in ${cityName}, pre-authorization requirements, and covered treatment days. You can also ask each facility's admissions team to check your ${insurer.name} benefits.`,
    },
    {
      question: `How many ${insurer.name}-accepting rehab centers are in ${cityName}?`,
      answer: `RehabLookup lists ${exactMatchCount > 0 ? `${exactMatchCount} ${exactMatchCount === 1 ? "facility" : "facilities"} in ${cityName}, ${stateConfig.state}` : `no facility in ${cityName}, ${stateConfig.state}`} that list ${insurer.name} as accepted. ${exactMatchCount > 0 ? "Compare programs and confirm insurance acceptance with the facility before choosing." : `The ${stateConfig.state} directory covers the rest of the state.`}`,
    },
  ];

  const structuredData: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      name: pageTitle,
      description: `Find rehab centers accepting ${insurer.name} in ${cityName}, ${stateConfig.state}.`,
      url: `https://rehablookup.com/insurance/${insurerSlug}/${stateSlug}/${citySlug}`,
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

  const otherInsurers = insurerConfigs.filter((i) => i.slug !== insurerSlug).slice(0, 6);

  return (
    <SEOLandingTemplate
      title={pageTitle}
      metaTitle={`${insurer.name} Rehab in ${cityName}, ${stateData?.abbreviation || ""} — Find Coverage | RehabLookup`}
      metaDescription={`Find rehab centers accepting ${insurer.name} in ${cityName}, ${stateConfig.state}. Compare ${exactMatchCount} listed facilities and confirm coverage with your insurer.`}
      canonical={`https://rehablookup.com/insurance/${insurerSlug}/${stateSlug}/${citySlug}`}
      noindex={!validation.shouldIndex}
      structuredData={structuredData}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Insurance", url: "/insurance" },
        { name: insurer.name, url: `/insurance/${insurer.mainPagePath}` },
        { name: stateConfig.state, url: `/insurance/${insurerSlug}/${stateSlug}` },
        { name: cityName, url: `/insurance/${insurerSlug}/${stateSlug}/${citySlug}` },
      ]}
      heroTitle={pageTitle}
      heroSubtitle={`Find rehab facilities in ${cityName} that list ${insurer.name} as accepted, then confirm your benefits with ${insurer.name} and the facility.`}
      heroLocation={`${cityName}, ${stateConfig.state}`}
      heroBadge="Insurance as Listed"
      heroImage={getCityImage(stateSlug, citySlug)}
      introContent={`Looking for rehab centers that accept ${insurer.name} in ${cityName}, ${stateConfig.state}? Under federal law, ${insurer.name} must cover substance abuse treatment at the same level as other medical conditions. RehabLookup lists facilities in ${cityName} that report accepting ${insurer.name} so you can compare programs; confirm coverage with ${insurer.name} and the facility before admission.${stateConfig.medicaidExpanded ? ` ${stateConfig.state} has expanded Medicaid, providing additional coverage options for qualifying residents.` : ""}`}
      sections={[
        {
          heading: `${insurer.name} Coverage in ${cityName}`,
          content: `${insurer.name} provides addiction treatment coverage in ${cityName} including medical detoxification, inpatient rehabilitation, outpatient programs (IOP/PHP), medication-assisted treatment, and therapy sessions. Coverage specifics depend on your plan type, network status, and whether pre-authorization is obtained. Contact the facilities listed below and your insurer to confirm what your plan covers.`,
        },
        {
          heading: `Finding In-Network Providers in ${cityName}`,
          content: `To maximize your ${insurer.name} benefits in ${cityName}: 1) Confirm which facilities are in-network for your specific plan, 2) Ask about pre-authorization requirements before admission, 3) Verify the number of covered treatment days, 4) Understand your copay and deductible obligations. Many facilities will check your benefits if you ask their admissions team.`,
        },
        {
          heading: `Parity, Pre-Auth, and What's Required`,
          content: `Under the Mental Health Parity & Addiction Equity Act, ${insurer.name} must cover substance-use treatment at the same level as other medical care — same visit limits, same deductibles, same out-of-pocket caps. Most levels of care require pre-authorization; many facilities handle the paperwork at intake, so ask what days and services are approved before admission.`,
        },
        {
          heading: `Out-of-Pocket Cost in ${cityName}`,
          content: `What you pay depends on plan tier, deductible status, in-network vs out-of-network, and the level of care. After ${insurer.name} pays its share, ask the facility to estimate your share — typically a copay per outpatient visit or a percentage coinsurance for inpatient. Many facilities offer payment plans, sliding-scale fees, or scholarship beds for residual costs not covered by insurance.`,
        },
        {
          heading: `Levels of Care ${insurer.name} Typically Covers`,
          content: `${insurer.name} plans generally cover the full continuum: medical detox, residential inpatient, partial hospitalization (PHP), intensive outpatient (IOP), standard outpatient counseling, medication-assisted treatment (MAT), and aftercare/continuing care. The specific number of days and visit limits depend on medical necessity reviews; facilities document clinical justification to support continued authorization.`,
        },
        {
          heading: `When Coverage Is Denied — Your Options`,
          content: `If ${insurer.name} denies authorization or coverage for treatment, you have a right to appeal. Most denials come down to medical-necessity documentation; many facilities have utilization-review staff who can help with an appeal, so ask the facility. State insurance commissioners and federal parity-compliance offices provide additional escalation paths if internal appeals fail.`,
        },
      ]}
      whatToExpect={[
        `Call ${insurer.name} member services to confirm your substance use disorder benefits`,
        `Ask the facility whether it is in-network for your specific plan`,
        `${insurer.name} pre-authorization is often handled by the facility's admissions team; confirm with them`,
        `Ask for a treatment plan and written cost estimate before admission`,
        `Medical detox first if clinically indicated`,
        `Continued-care authorization reviewed during discharge planning`,
      ]}
      benefits={[
        `Facilities in ${cityName} that list ${insurer.name} (confirm with each facility)`,
        `Parity-protected coverage equal to other medical care`,
        `Many intake teams help with pre-authorization and utilization review`,
        `Dual-diagnosis programs covered for co-occurring mental health conditions`,
        `MAT, detox, residential, PHP, IOP, and outpatient levels of care`,
        `Right to appeal if coverage is initially denied`,
      ]}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={exactMatchCount}
      showMoreLink={`/insurance/${insurerSlug}/${stateSlug}`}
      faqs={faqs}
      faqTreatmentType={`${insurer.name} Coverage`}
      faqLocation={{ city: cityName, state: stateConfig.state }}
      relatedCityLinks={otherInsurers.map((ins) => ({
        title: `${ins.name} in ${cityName}`,
        href: `/insurance/${ins.slug}/${stateSlug}/${citySlug}`,
      }))}
      relatedStateLinks={[
        { title: `All ${insurer.name} in ${stateConfig.state}`, href: `/insurance/${insurerSlug}/${stateSlug}` },
        { title: `Rehab in ${cityName}`, href: `/rehab-centers/${stateSlug}/${citySlug}` },
      ]}
      showTreatmentLinks
      showInsuranceLinks
      ctaTitle={`Compare ${cityName} Programs That List ${insurer.name}`}
      ctaSubtitle={`Search listed programs in ${cityName}, then confirm your ${insurer.name} benefits with your insurer and the facility. RehabLookup does not verify insurance benefits.`}
      ctaButtonText="Search Treatment Centers"
    >
      <SmartInternalLinks
        pageType="insurance-state"
        stateSlug={stateSlug}
        stateName={stateConfig.state}
        insurerSlug={insurerSlug}
      />
    </SEOLandingTemplate>
  );
}
