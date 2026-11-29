import { useLocation } from "react-router-dom";
import { isRetiredPath } from "@/lib/seo/retiredPaths";
import { ProviderConversionPage } from "@/components/provider-guides/ProviderConversionPage";
import { comparisonPageConfigs } from "@/data/providerPageConfigs";
import { additionalComparisonConfigs } from "@/data/providerPersonaConfigs";
import NotFound from "@/pages/NotFound";

const allComparisons = [...comparisonPageConfigs, ...additionalComparisonConfigs];

export default function ProviderComparisonPage() {
  const { pathname } = useLocation();
  // Extract slug from /provider-guides/{slug}
  const slug = pathname.replace("/provider-guides/", "");
  const config = allComparisons.find(c => c.slug === slug);

  if (!config) return <NotFound />;

  return (
    <ProviderConversionPage
      metaTitle={config.metaTitle}
      metaDescription={config.sections[0].content.slice(0, 155) + "..."}
      canonical={`/provider-guides/${config.slug}`}
      keywords={config.keywords}
      breadcrumbs={[
        { label: "For Providers", href: "/for-providers" },
        { label: "Provider Resources", href: "/providers/resources" },
        { label: config.title },
      ]}
      heroHeadline={config.headline}
      heroSubheadline={config.subheadline}
      problemHeadline="The Problem Most Facilities Face"
      problemPoints={[
        "Marketing budgets are stretched thin across too many channels with unclear ROI",
        "Industry-specific advertising restrictions make it harder to reach patients",
        "Leads sold by aggregators are often shared with several facilities, so families hear from many centers at once",
        "Inconsistent lead flow makes census management unpredictable",
      ]}
      insightHeadline={config.sections[0].heading}
      insightContent={config.sections.map(s => s.content).join(" ")}
      relatedLinks={[
        { href: "/providers/resources", label: "Provider Resource Hub" },
        ...allComparisons
          .filter(c => c.slug !== config.slug && !isRetiredPath(`/provider-guides/${c.slug}`))
          .slice(0, 4)
          .map(c => ({ href: `/provider-guides/${c.slug}`, label: c.title })),
      ]}
    />
  );
}
