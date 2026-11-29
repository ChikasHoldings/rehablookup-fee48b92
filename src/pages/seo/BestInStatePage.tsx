import { useMemo } from "react";
import { normalizeState } from "@/lib/location";
import { useLocation } from "react-router-dom";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { getStateImage } from "@/data/locationImages";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { treatmentCenters } from "@/data/treatmentCenters";
import { bestInStateConfigs } from "@/data/seoBestInStateConfig";
import { topCities } from "@/data/seoPageConfig";
import { cityHubLinks } from "@/lib/seo/locationHubs";
import { insurerConfigs } from "@/data/seoInsuranceStateConfig";
import { validatePage } from "@/utils/seoPageValidator";
import { NotFoundInPlace } from "@/components/seo/NotFoundInPlace";

export default function BestInStatePage() {
  const location = useLocation();
  const stateSlug = location.pathname.replace(/^\/best-rehab-centers-in-/, "").replace(/\/$/, "") || undefined;
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const stateConfig = useMemo(() => {
    if (!stateSlug) return null;
    return bestInStateConfigs.find((s) => s.slug === stateSlug) || null;
  }, [stateSlug]);

  // `stateTotal` is the uncapped count of listings in the state; the
  // rendered list is capped at 12, so the cap must never be shown as a total.
  const { facilities, stateTotal } = useMemo(() => {
    if (!stateConfig) return { facilities: [], stateTotal: 0 };
    const allFacilities = [...treatmentCenters, ...approvedFacilities];
    // Canonical state normalization (handles CA/California and DC).
    const scopeState = normalizeState(stateConfig.state);

    const sorted = allFacilities
      .filter((f) => normalizeState(f.state) === scopeState)
      .sort((a, b) => {
        const aPro = (a as { isPro?: boolean }).isPro ? 1 : 0;
        const bPro = (b as { isPro?: boolean }).isPro ? 1 : 0;
        if (bPro !== aPro) return bPro - aPro;
        if ((a.featured ? 1 : 0) !== (b.featured ? 1 : 0)) return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        const aScore = (a as { calculatedRankingScore?: number }).calculatedRankingScore || 0;
        const bScore = (b as { calculatedRankingScore?: number }).calculatedRankingScore || 0;
        if (bScore !== aScore) return bScore - aScore;
        return a.name.localeCompare(b.name);
      });
    return { facilities: sorted.slice(0, 12), stateTotal: sorted.length };
  }, [approvedFacilities, stateConfig]);

  const relatedCityLinks = useMemo(() => {
    if (!stateConfig) return [];
    return cityHubLinks(topCities.filter((c) => c.stateSlug === stateConfig.slug), 8);
  }, [stateConfig]);

  const relatedStateLinks = useMemo(() => {
    if (!stateConfig) return [];
    return bestInStateConfigs
      .filter((s) => s.slug !== stateConfig.slug)
      .map((s) => ({
        title: `Best Rehab in ${s.state}`,
        href: `/best-rehab-centers-in-${s.slug}`,
      }));
  }, [stateConfig]);

  if (!stateConfig) {
    return (
      <NotFoundInPlace
        title="State not found"
        message={`We don't have a "best in state" page for that location. Browse all states from the locations hub.`}
        backTo="/locations"
        backLabel="Browse locations"
      />
    );
  }

  const pageTitle = `Best Rehab Centers in ${stateConfig.state} (${stateConfig.stateAbbr})`;
  // "Best of" lists need real depth — gate to noindex when state inventory is too thin
  const validation = validatePage("best-in-state", facilities.length, {
    stateFallbackCount: facilities.length,
  });

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: pageTitle,
      description: stateConfig.metaDescription,
      url: `https://rehablookup.com/best-rehab-centers-in-${stateConfig.slug}`,
      numberOfItems: facilities.length,
      itemListElement: facilities.slice(0, 10).map((f, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "MedicalOrganization",
          name: f.name,
          address: {
            "@type": "PostalAddress",
            addressLocality: f.city,
            addressRegion: f.state,
          },
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: stateConfig.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  const insuranceLinks = insurerConfigs.slice(0, 4).map((ins) => ({
    title: `${ins.name} in ${stateConfig.state}`,
    href: `/insurance/${ins.slug}/${stateConfig.slug}`,
  }));

  return (
    <SEOLandingTemplate
      title={pageTitle}
      metaTitle={stateConfig.metaTitle}
      metaDescription={stateConfig.metaDescription}
      canonical={`https://rehablookup.com/best-rehab-centers-in-${stateConfig.slug}`}
      noindex={!validation.shouldIndex}
      structuredData={structuredData}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Locations", url: "/locations" },
        { name: stateConfig.state, url: `/rehab-centers/${stateConfig.slug}` },
        { name: `Best Centers`, url: `/best-rehab-centers-in-${stateConfig.slug}` },
      ]}
      heroTitle={pageTitle}
      heroSubtitle={stateConfig.heroSubtitle}
      heroLocation={stateConfig.state}
      heroImage={getStateImage(stateConfig.slug)}
      heroBadge="Directory listings"
      introContent={stateConfig.introContent}
      sections={stateConfig.sections}
      whatToExpect={stateConfig.whatToExpect}
      benefits={stateConfig.benefits}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={stateTotal}
      showMoreLink={`/rehab-centers/${stateConfig.slug}`}
      faqs={stateConfig.faqs}
      faqTreatmentType="Rehab Centers"
      faqLocation={{ state: stateConfig.state }}
      relatedCityLinks={[...relatedCityLinks, ...insuranceLinks]}
      relatedStateLinks={relatedStateLinks}
      showTreatmentLinks
      showInsuranceLinks
      showNearMeLinks
      ctaTitle={`Find the Best Treatment in ${stateConfig.state}`}
      ctaSubtitle={`Compare listed programs in ${stateConfig.state} side by side, then contact them directly. Free to search, no obligation.`}
    />
  );
}
