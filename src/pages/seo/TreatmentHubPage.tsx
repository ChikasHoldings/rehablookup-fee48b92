import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { statesData } from "@/data/locationSeoData";
import { InlineNotFound } from "@/components/InlineNotFound";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { treatmentCenters } from "@/data/treatmentCenters";
import { treatmentHubPages, topCities, seoTreatmentTypes } from "@/data/seoPageConfig";
import { cityHubLinks } from "@/lib/seo/locationHubs";
import { TOPIC_HERO_IMAGES } from "@/data/locationImages";

export default function TreatmentHubPage() {
  const location = useLocation();
  const slug = location.pathname.replace(/^\//, "");
  const config = treatmentHubPages.find((p) => p.slug === slug);
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const matchingTreatment = useMemo(() => config ? seoTreatmentTypes.find((t) => t.filterKey === config.filterKey) : null, [config]);

  const facilities = useMemo(() => {
    if (!config) return [];
    const allFacilities = [...treatmentCenters, ...approvedFacilities];
    const filterLower = config.filterKey.toLowerCase();
    return allFacilities
      .filter((f) => f.treatmentTypes?.some((t) => t.toLowerCase().includes(filterLower)) || f.description?.toLowerCase().includes(filterLower))
      .sort((a, b) => {
        const aPro = (a as { isPro?: boolean }).isPro ? 1 : 0;
        const bPro = (b as { isPro?: boolean }).isPro ? 1 : 0;
        if (bPro !== aPro) return bPro - aPro;
        if ((a.featured ? 1 : 0) !== (b.featured ? 1 : 0)) return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        const aScore = (a as { calculatedRankingScore?: number }).calculatedRankingScore || 0;
        const bScore = (b as { calculatedRankingScore?: number }).calculatedRankingScore || 0;
        if (bScore !== aScore) return bScore - aScore;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 12);
  }, [approvedFacilities, config]);

  const relatedCityLinks = useMemo(() => cityHubLinks(topCities, 12), []);

  if (!config) {
    return <InlineNotFound />;
  }

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: config.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      name: config.title,
      description: config.metaDescription,
      url: `https://rehablookup.com/${config.slug}`,
      about: {
        "@type": "MedicalCondition",
        name: "Substance Use Disorder",
      },
      specialty: "Addiction Medicine",
      lastReviewed: new Date().toISOString().split("T")[0],
    },
  ];

  return (
    <SEOLandingTemplate
      title={config.title}
      metaTitle={config.metaTitle}
      metaDescription={config.metaDescription}
      canonical={`https://rehablookup.com/${config.slug}`}
      structuredData={structuredData}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Treatment Types", url: "/treatment-types" },
        { name: config.title, url: `/${config.slug}` },
      ]}
      heroTitle={config.title}
      heroSubtitle={config.heroSubtitle}
      heroBadge="Accredited Programs"
      heroImage={TOPIC_HERO_IMAGES.treatment}
      introContent={config.overview}
      whatToExpect={config.whatToExpect}
      benefits={config.benefits}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={facilities.length}
      showMoreLink="/rehab-centers"
      faqs={config.faqs}
      faqTreatmentType={config.title}
      relatedCityLinks={relatedCityLinks}
      showTreatmentLinks
      showInsuranceLinks
      showNearMeLinks
      ctaTitle={`Find ${config.title} Today`}
      ctaSubtitle={`Filter accredited ${config.title.toLowerCase()} by insurance accepted, level of care, and location, then contact them directly.`}
    >
      {config.slug === "mat-programs" && (
        <section className="border-t py-10">
          <div className="container max-w-5xl">
            <h2 className="font-display text-xl font-bold text-foreground md:text-2xl">MAT programs by state</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3 md:grid-cols-5">
              {statesData.map((s) => (
                <li key={s.slug}>
                  <Link to={`/treatment-types/medication-assisted-treatment/${s.slug}`} className="text-primary hover:underline">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </SEOLandingTemplate>
  );
}
