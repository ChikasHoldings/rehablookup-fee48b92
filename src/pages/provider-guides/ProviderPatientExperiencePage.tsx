import { useLocation } from "react-router-dom";
import { isRetiredPath } from "@/lib/seo/retiredPaths";
import { ProviderConversionPage } from "@/components/provider-guides/ProviderConversionPage";
import { providerPatientExperienceConfigs } from "@/data/providerPatientExperienceConfigs";
import NotFound from "@/pages/NotFound";

export default function ProviderPatientExperiencePage() {
  const { pathname } = useLocation();
  const slug = pathname.replace("/provider-guides/", "");
  const config = providerPatientExperienceConfigs.find(c => c.slug === slug);

  if (!config) return <NotFound />;

  return (
    <ProviderConversionPage
      metaTitle={config.metaTitle}
      metaDescription={config.metaDescription}
      canonical={`/provider-guides/${config.slug}`}
      keywords={config.keywords}
      breadcrumbs={[
        { label: "For Providers", href: "/for-providers" },
        { label: "Provider Resources", href: "/providers/resources" },
        { label: config.label },
      ]}
      heroHeadline={config.heroHeadline}
      heroSubheadline={config.heroSubheadline}
      problemHeadline={config.problemHeadline}
      problemPoints={config.problemPoints}
      insightHeadline={config.insightHeadline}
      insightContent={config.insightContent}
      insightStats={config.insightStats}
      relatedLinks={[
        { href: "/for-providers", label: "List Your Facility" },
        { href: "/providers/resources", label: "Provider Resource Hub" },
        { href: "/provider-roi-calculator", label: "ROI Calculator" },
        ...providerPatientExperienceConfigs
          .filter(c => c.slug !== config.slug && !isRetiredPath(`/provider-guides/${c.slug}`))
          .slice(0, 4)
          .map(c => ({ href: `/provider-guides/${c.slug}`, label: c.label })),
      ]}
    />
  );
}
