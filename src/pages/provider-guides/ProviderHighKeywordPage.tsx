import { useLocation } from "react-router-dom";
import { isRetiredPath } from "@/lib/seo/retiredPaths";
import { ProviderConversionPage } from "@/components/provider-guides/ProviderConversionPage";
import { highKeywordConfigs } from "@/data/providerHighKeywordConfigs";
import NotFound from "@/pages/NotFound";

export default function ProviderHighKeywordPage() {
  const { pathname } = useLocation();
  const slug = pathname.replace("/provider-guides/", "");
  const config = highKeywordConfigs.find(c => c.slug === slug);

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
        { href: "/for-providers", label: "List Your Facility Now" },
        { href: "/providers/resources", label: "Provider Resource Hub" },
        { href: "/provider-roi-calculator", label: "Calculate Your ROI" },
        { href: "/provider-guides/rehab-local-seo-domination", label: "Local SEO Guide" },
        ...highKeywordConfigs
          .filter(c => c.slug !== config.slug && !isRetiredPath(`/provider-guides/${c.slug}`))
          .slice(0, 3)
          .map(c => ({ href: `/provider-guides/${c.slug}`, label: c.label })),
      ]}
    />
  );
}
