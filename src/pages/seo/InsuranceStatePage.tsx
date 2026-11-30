import { useMemo } from "react";
import { normalizeState } from "@/lib/location";
import { Navigate, useParams } from "react-router-dom";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { getStateImage } from "@/data/locationImages";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { treatmentCenters } from "@/data/treatmentCenters";
import {
  insurerConfigs,
  stateInsuranceConfigs,
  getInsuranceStateFAQs,
} from "@/data/seoInsuranceStateConfig";
import { SmartInternalLinks } from "@/components/seo/SmartInternalLinks";
import { shouldEmitFAQSchema, validatePage } from "@/utils/seoPageValidator";
import { matchesInsuranceFilter, asSearchableFacility } from "@/lib/searchFilters";
import { insurerSoldIn, insurerLinesIn } from "@/data/insurerFootprints.mjs";
import { insurerInStateSection } from "@/lib/seo/insurerInState";

export default function InsuranceStatePage() {
  const { slug, stateSlug } = useParams<{ slug: string; stateSlug: string }>();
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const insurer = useMemo(() => {
    if (!slug) return null;
    return insurerConfigs.find((i) => i.slug === slug) || null;
  }, [slug]);

  const stateConfig = useMemo(() => {
    if (!stateSlug) return null;
    return stateInsuranceConfigs.find((s) => s.slug === stateSlug) || null;
  }, [stateSlug]);

  const { facilities, directMatchCount, stateFallbackCount, fallbackPayer } = useMemo(() => {
    if (!insurer || !stateConfig) {
      return { facilities: [], directMatchCount: 0, stateFallbackCount: 0, fallbackPayer: null as "Medicaid" | "Medicare" | null };
    }
    const allFacilities = [...treatmentCenters, ...approvedFacilities];
    // Canonical state normalization (handles CA/California and DC).
    const scopeState = normalizeState(stateConfig.state);

    const exactMatch = allFacilities.filter((f) => {
      const stateMatch = normalizeState(f.state) === scopeState;
      const insuranceMatch = matchesInsuranceFilter(
        asSearchableFacility(f),
        insurer.name,
      );
      return stateMatch && insuranceMatch;
    });

    const stateAll = allFacilities.filter((f) => normalizeState(f.state) === scopeState);

    // No listing names this insurer (most listings name only Medicaid,
    // Medicare, TRICARE or self-pay). Show what is relevant to the plans the
    // insurer actually sells here: programs that list Medicaid when it runs
    // Medicaid plans in the state, else Medicare when it sells Medicare
    // Advantage. For commercial-only insurers no listing says anything
    // about them, so no list is shown. (Until 2026-11-30 every such page
    // showed the same 12 statewide programs: the 2026-11-29 audit's
    // near-duplicate pairs between insurers in one state.)
    let fallbackPayer: "Medicaid" | "Medicare" | null = null;
    let display = exactMatch;
    if (exactMatch.length === 0) {
      const lines = insurerLinesIn(insurer.slug, stateConfig.slug);
      fallbackPayer = lines.includes("medicaid") ? "Medicaid" : lines.includes("medicare_advantage") ? "Medicare" : null;
      display = fallbackPayer
        ? stateAll.filter((f) => matchesInsuranceFilter(asSearchableFacility(f), fallbackPayer as string)).slice(0, 6)
        : [];
    }

    return {
      facilities: display.slice(0, 12),
      directMatchCount: exactMatch.length,
      stateFallbackCount: stateAll.length,
      fallbackPayer,
    };
  }, [approvedFacilities, insurer, stateConfig]);

  // `directMatchCount` is the truthful count for this page's scope.
  // It is what the hero tile renders — never `facilities.length`,
  // which may include the wider fallback list shown below when too
  // few exact matches exist.
  const validation = validatePage("insurance-state", directMatchCount, { stateFallbackCount });

  const faqs = useMemo(() => {
    if (!insurer || !stateConfig) return [];
    return getInsuranceStateFAQs(insurer, stateConfig);
  }, [insurer, stateConfig]);

  if (!insurer || !stateConfig) {
    return <Navigate to="/insurance" replace />;
  }

  const pageTitle = `${insurer.name} Rehab Coverage in ${stateConfig.state}`;
  const inState = insurerInStateSection(insurer.slug, insurer.name, stateConfig.slug, stateConfig.state);

  const structuredData: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: pageTitle,
      description: `Find rehab centers that list ${insurer.name} in ${stateConfig.state}. Compare facilities, then confirm coverage with ${insurer.name} and the facility.`,
      url: `https://rehablookup.com/insurance/${slug}/${stateSlug}`,
    },
  ];

  // Only emit FAQPage schema if we have 3+ meaningful FAQs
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

  // Only states and insurers with a published page (src/data/insurerFootprints.mjs).
  const relatedStateLinks = stateInsuranceConfigs
    .filter((s) => s.slug !== stateSlug && insurerSoldIn(insurer.slug, s.slug))
    .slice(0, 8)
    .map((s) => ({
      title: `${insurer.name} in ${s.state}`,
      href: `/insurance/${slug}/${s.slug}`,
    }));

  const relatedInsuranceLinks = insurerConfigs
    .filter((i) => i.slug !== slug && insurerSoldIn(i.slug, stateConfig.slug))
    .map((i) => ({
      title: `${i.name} in ${stateConfig.state}`,
      href: `/insurance/${i.slug}/${stateSlug}`,
    }));

  return (
    <SEOLandingTemplate
      title={pageTitle}
      metaTitle={`${insurer.name} Rehab Coverage in ${stateConfig.state} — Find Treatment | RehabLookup`}
      metaDescription={`Find rehab centers accepting ${insurer.name} in ${stateConfig.state}. ${stateConfig.medicaidExpanded ? "Medicaid expanded state." : ""} ${directMatchCount > 0 ? `Compare ${directMatchCount} listed ${directMatchCount === 1 ? "facility" : "facilities"}` : `Compare programs in ${stateConfig.state}`} and confirm coverage with your insurer.`}
      canonical={`https://rehablookup.com/insurance/${slug}/${stateSlug}`}
      noindex={!validation.shouldIndex}
      structuredData={[structuredData, { "@context": "https://schema.org", "@type": "MedicalWebPage", specialty: "Addiction Medicine", lastReviewed: new Date().toISOString().split("T")[0] }]}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Insurance", url: "/insurance" },
        { name: insurer.name, url: `/insurance/${insurer.mainPagePath}` },
        { name: stateConfig.state, url: `/insurance/${slug}/${stateSlug}` },
      ]}
      heroTitle={pageTitle}
      heroSubtitle={`Find treatment facilities in ${stateConfig.state} that list ${insurer.name} as accepted, then confirm your benefits with ${insurer.name} and the facility.`}
      heroLocation={stateConfig.state}
      heroImage={getStateImage(stateSlug)}
      heroBadge="Insurance as Listed"
      introContent={`Looking for rehab centers that accept ${insurer.name} in ${stateConfig.state}? Under the Mental Health Parity and Addiction Equity Act, ${insurer.name} is required to cover substance abuse treatment at the same level as other medical conditions. ${stateConfig.medicaidExpanded ? `${stateConfig.state} has expanded Medicaid, providing additional coverage options for qualifying residents.` : ""} RehabLookup lists facilities in ${stateConfig.state} that report accepting ${insurer.name} so you can compare programs; confirm coverage with ${insurer.name} and the facility before admission.`}
      sections={[
        ...(inState ? [inState] : []),
        {
          heading: `${insurer.name} Coverage in ${stateConfig.state}`,
          content: `${insurer.name} plans in ${stateConfig.state} generally cover addiction treatment, which can include medical detoxification, inpatient rehabilitation, outpatient programs (IOP/PHP), medication-assisted treatment, and therapy sessions. Coverage specifics depend on your plan type, network status, and whether pre-authorization is obtained. ${stateConfig.state} ${stateConfig.medicaidExpanded ? "has expanded Medicaid under the ACA, providing additional options for individuals who qualify based on income." : "provides state-funded treatment programs for residents without adequate insurance coverage."}`,
        },
        {
          heading: `How to Verify Your ${insurer.name} Benefits`,
          content: `To check your ${insurer.name} coverage for rehab in ${stateConfig.state}: 1) Call the member services number on your insurance card, 2) Ask about "substance use disorder" or "behavioral health" benefits, 3) Inquire about in-network vs. out-of-network coverage levels, 4) Confirm pre-authorization requirements, 5) Ask about the number of covered treatment days. Many facilities will also check your ${insurer.name} benefits if you ask their admissions team.`,
        },
        {
          heading: `Treatment Options in ${stateConfig.state}`,
          content: `${stateConfig.state} offers a range of treatment settings for ${insurer.name} members, including medical detox facilities, residential inpatient programs, partial hospitalization programs (PHP), intensive outpatient programs (IOP), and outpatient counseling. ${stateConfig.notableInfo} ${directMatchCount > 0 ? `RehabLookup lists ${directMatchCount} ${directMatchCount === 1 ? "facility" : "facilities"} in ${stateConfig.state} that list ${insurer.name} as accepted.` : `RehabLookup has no ${stateConfig.state} facility listing ${insurer.name} yet.`}`,
        },
        {
          heading: `Federal Parity Protections`,
          content: `Under the Mental Health Parity & Addiction Equity Act, ${insurer.name} must cover substance-use treatment at the same level as other medical care — equal visit limits, equal deductibles, equal out-of-pocket maximums. ${stateConfig.state} regulators add state-level enforcement: parity-violation complaints can be filed with the ${stateConfig.state} insurance commissioner when plans deny treatment that comparable medical care would cover.`,
        },
        {
          heading: `Out-of-Pocket Cost in ${stateConfig.state}`,
          content: `Your share after ${insurer.name} pays depends on plan tier, deductible status, in-network vs out-of-network, and level of care. Ask each facility for a written cost estimate before admission to avoid surprise bills. Many offer payment plans, sliding-scale fees, or scholarship beds for portions insurance doesn't cover.`,
        },
        {
          heading: `If Coverage Is Denied`,
          content: `If ${insurer.name} denies authorization or coverage for treatment, you have a right to appeal. Most denials come down to medical-necessity documentation; many facilities have utilization-review staff who can help with an appeal, so ask the facility. The state insurance commissioner and federal parity-compliance offices provide additional escalation paths if internal appeals are unsuccessful.`,
        },
      ]}
      whatToExpect={[
        `Call ${insurer.name} member services to confirm your substance use disorder benefits`,
        `Ask the facility whether it is in-network for your specific plan`,
        `Pre-authorization is often handled by the facility's admissions team; confirm with them`,
        `Ask for a written cost estimate before admission`,
        `Medical detox first if clinically indicated`,
        `Continued-care authorization reviewed during discharge planning`,
      ]}
      benefits={[
        `Facilities across ${stateConfig.state} that list ${insurer.name} (confirm with each facility)`,
        `Parity-protected coverage equal to other medical care`,
        `Facility admissions teams can often help with pre-authorization`,
        `Dual-diagnosis programs covered for co-occurring conditions`,
        `Full continuum: detox, residential, PHP, IOP, outpatient, MAT`,
        `Right to appeal if coverage is initially denied`,
      ]}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={directMatchCount}
      listHeading={
        directMatchCount > 0
          ? undefined
          : fallbackPayer
            ? `${stateConfig.state} programs that list ${fallbackPayer}`
            : `No ${stateConfig.state} listing names ${insurer.name} yet`
      }
      listNote={
        directMatchCount > 0
          ? undefined
          : fallbackPayer
            ? `No ${stateConfig.state} listing names ${insurer.name} yet. ${insurer.name} sells ${fallbackPayer === "Medicaid" ? "Medicaid managed care" : "Medicare Advantage"} plans in ${stateConfig.state}, and these programs list ${fallbackPayer}: ask each one whether it is in ${insurer.name}'s network for your plan.`
            : `Listings record mostly Medicaid, Medicare, TRICARE and self-pay, and none in ${stateConfig.state} names ${insurer.name}. Browse ${stateConfig.state}'s programs and ask each one whether it is in network for your ${insurer.name} plan.`
      }
      showMoreLink={`/rehab-centers/${stateSlug}`}
      faqs={faqs}
      faqTreatmentType={`${insurer.name} Coverage`}
      faqLocation={{ state: stateConfig.state }}
      relatedCityLinks={relatedInsuranceLinks}
      relatedStateLinks={relatedStateLinks}
      showTreatmentLinks
      showInsuranceLinks
      ctaTitle={`Compare Programs That List ${insurer.name}`}
      ctaSubtitle={`Search listed programs in ${stateConfig.state}, then confirm your ${insurer.name} benefits with your insurer and the facility. RehabLookup does not verify insurance benefits.`}
      ctaButtonText="Search Treatment Centers"
    >
      <SmartInternalLinks
        pageType="insurance-state"
        stateSlug={stateSlug}
        stateName={stateConfig.state}
        insurerSlug={slug}
      />
    </SEOLandingTemplate>
  );
}
