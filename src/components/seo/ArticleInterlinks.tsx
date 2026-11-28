import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

// Topic-based article linking matrix for SEO crawlability.
// Maps keywords/topics to related article slugs. Every slug must be a
// published article (ArticleInterlinks.test.ts checks the prerender manifest):
// links to articles that do not exist, or to deleted pages, are never shown.
export const topicArticleMatrix: Record<string, string[]> = {
  // Substance-specific topics
  "alcohol": ["alcohol-withdrawal-guide", "drug-rehab-vs-alcohol-rehab", "detox-timeline", "what-happens-after-detox"],
  "opioid": ["opioid-epidemic-facts", "fentanyl-crisis-guide", "medication-assisted-treatment-guide", "naloxone-narcan-overdose-rescue-guide", "suboxone-vs-methadone-comparison"],
  "fentanyl": ["fentanyl-crisis-guide", "naloxone-narcan-overdose-rescue-guide", "opioid-epidemic-facts", "medication-assisted-treatment-guide"],
  "heroin": ["opioid-epidemic-facts", "medication-assisted-treatment-guide", "suboxone-vs-methadone-comparison", "fentanyl-crisis-guide"],
  "cocaine": ["drug-withdrawal-symptoms-timeline", "drug-rehab-vs-alcohol-rehab", "dual-diagnosis-explained"],
  "meth": ["drug-withdrawal-symptoms-timeline", "drug-rehab-vs-alcohol-rehab", "dual-diagnosis-explained"],
  "prescription": ["prescription-drug-addiction", "opioid-epidemic-facts", "medication-assisted-treatment-guide"],

  // Treatment type topics
  "detox": ["detox-timeline", "detox-vs-rehab", "drug-withdrawal-symptoms-timeline", "alcohol-withdrawal-guide", "what-happens-after-detox"],
  "inpatient": ["outpatient-vs-inpatient", "how-long-does-rehab-take", "30-vs-90-day-rehab", "what-to-bring-to-rehab-packing-list", "can-you-visit-someone-in-rehab"],
  "outpatient": ["outpatient-vs-inpatient", "php-vs-iop-vs-outpatient", "what-is-php-treatment"],
  "mat": ["medication-assisted-treatment-guide", "suboxone-vs-methadone-comparison", "naloxone-narcan-overdose-rescue-guide"],
  "dual-diagnosis": ["dual-diagnosis-explained", "mental-health-addiction-connection", "rehab-for-depression-and-addiction", "trauma-informed-care"],

  // Process topics
  "choosing": ["how-to-find-good-rehab", "questions-to-ask-before-rehab", "how-to-verify-rehab-center", "rehab-accreditation-guide", "luxury-rehab-vs-standard"],
  "insurance": ["does-medicaid-cover-drug-rehab", "insurance-appeal-rehab-denial", "private-pay-vs-insurance-rehab", "how-to-pay-for-rehab-without-insurance"],
  "cost": ["how-much-does-rehab-cost-per-day", "how-to-pay-for-rehab-without-insurance", "private-pay-vs-insurance-rehab", "does-medicaid-cover-drug-rehab"],
  "family": ["how-to-help-loved-one", "how-to-convince-someone-to-go-to-rehab", "how-to-stage-an-intervention", "how-to-support-someone-in-recovery", "how-to-help-someone-who-doesnt-want-help"],
  "aftercare": ["understanding-rehab-aftercare-programs", "sober-living-guide", "rebuilding-life-after-rehab", "relapse-prevention"],
  "relapse": ["relapse-prevention", "signs-of-relapse-warning-signs", "understanding-rehab-aftercare-programs", "building-sober-relationships"],

  // Demographics
  "veterans": ["veterans-addiction-resources", "trauma-informed-care"],
  "teens": ["youth-addiction-warning-signs", "young-adult-treatment"],
  "women": ["trauma-informed-care", "rehab-for-depression-and-addiction"],
  "lgbtq": ["lgbtq-addiction-treatment", "trauma-informed-care"],
  "first-responder": ["first-responder-addiction-treatment", "rehab-for-police-fire-ems", "is-rehab-confidential"],
  "healthcare": ["healthcare-worker-addiction-treatment", "executive-professional-rehab", "is-rehab-confidential", "fmla-addiction-treatment-employee-rights"],
};

// Category to related categories mapping
export const categoryRelationships: Record<string, string[]> = {
  "treatment": ["recovery", "getting-started", "insurance-and-payment"],
  "recovery": ["treatment", "aftercare", "family-support"],
  "getting-started": ["treatment", "insurance-and-payment", "family-support"],
  "insurance-and-payment": ["getting-started", "financial", "treatment"],
  "family-support": ["getting-started", "recovery", "for-families"],
  "location-guides": ["treatment", "getting-started", "state-guides", "city-guides"],
  "state-guides": ["location-guides", "city-guides", "treatment"],
  "city-guides": ["location-guides", "state-guides", "treatment"],
  "mental-health": ["treatment", "dual-diagnosis", "recovery"],
  "dual-diagnosis": ["mental-health", "treatment", "recovery"],
  "education": ["getting-started", "treatment", "recovery"],
  "aftercare": ["recovery", "treatment", "family-support"],
  "financial": ["insurance-and-payment", "getting-started"],
};

// Featured article pillars that should be linked frequently (published articles only).
export const pillarArticles = [
  { slug: "how-to-find-good-rehab", title: "How to Choose the Right Rehab", topic: "choosing" },
  { slug: "outpatient-vs-inpatient", title: "Inpatient vs. Outpatient Treatment", topic: "inpatient" },
  { slug: "does-medicaid-cover-drug-rehab", title: "Does Medicaid Cover Rehab?", topic: "insurance" },
  { slug: "medication-assisted-treatment-guide", title: "MAT Treatment Guide", topic: "mat" },
  { slug: "dual-diagnosis-explained", title: "Dual Diagnosis Explained", topic: "dual-diagnosis" },
  { slug: "relapse-prevention", title: "Relapse Prevention Guide", topic: "relapse" },
  { slug: "how-to-help-loved-one", title: "Helping a Loved One", topic: "family" },
  { slug: "detox-timeline", title: "Detox Timeline Guide", topic: "detox" },
  { slug: "how-much-does-rehab-cost-per-day", title: "What Rehab Costs", topic: "cost" },
];

interface ArticleInterlinksProps {
  currentSlug: string;
  currentCategory: string;
  keywords?: string[];
  variant?: "inline" | "sidebar" | "footer";
  maxLinks?: number;
  className?: string;
}

// Find related articles based on keywords and topics
export function getRelatedArticleSlugs(
  currentSlug: string,
  keywords: string[] = [],
  maxResults: number = 8
): string[] {
  const relatedSlugs = new Set<string>();
  
  // Find articles from keyword topics
  keywords.forEach(keyword => {
    const normalizedKeyword = keyword.toLowerCase();
    
    // Check each topic for matches
    Object.entries(topicArticleMatrix).forEach(([topic, articles]) => {
      if (normalizedKeyword.includes(topic) || topic.includes(normalizedKeyword)) {
        articles.forEach(slug => {
          if (slug !== currentSlug) {
            relatedSlugs.add(slug);
          }
        });
      }
    });
  });
  
  // Add pillar articles if we don't have enough
  if (relatedSlugs.size < maxResults) {
    pillarArticles.forEach(pillar => {
      if (pillar.slug !== currentSlug && relatedSlugs.size < maxResults) {
        relatedSlugs.add(pillar.slug);
      }
    });
  }
  
  return Array.from(relatedSlugs).slice(0, maxResults);
}

// Inline contextual links for within article content
export function InlineArticleLinks({
  articles,
  variant = "chips",
  className,
}: {
  articles: { slug: string; title: string }[];
  variant?: "chips" | "list";
  className?: string;
}) {
  if (articles.length === 0) return null;
  
  if (variant === "list") {
    return (
      <div className={cn("my-6 rounded-lg border border-primary/20 bg-primary/5 p-4", className)}>
        <p className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          Related Reading
        </p>
        <ul className="space-y-1">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link
                to={`/resources/${article.slug}`}
                className="text-sm text-primary hover:underline flex items-center gap-1 group"
              >
                <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                {article.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  
  return (
    <div className={cn("my-6 flex flex-wrap gap-2", className)}>
      {articles.map((article) => (
        <Link
          key={article.slug}
          to={`/resources/${article.slug}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
        >
          <BookOpen className="h-3 w-3" />
          {article.title}
        </Link>
      ))}
    </div>
  );
}

// Topic hub section for article pages
export function TopicHubLinks({
  topic,
  currentSlug,
  className,
}: {
  topic: string;
  currentSlug: string;
  className?: string;
}) {
  const relatedSlugs = topicArticleMatrix[topic.toLowerCase()] || [];
  const filteredSlugs = relatedSlugs.filter(slug => slug !== currentSlug).slice(0, 5);
  
  if (filteredSlugs.length === 0) return null;
  
  return (
    <div className={cn("rounded-xl border border-border/50 bg-card p-5", className)}>
      <h3 className="text-sm font-semibold text-foreground mb-3 capitalize">
        More on {topic.replace("-", " ")}
      </h3>
      <div className="space-y-2">
        {filteredSlugs.map((slug) => (
          <Link
            key={slug}
            to={`/resources/${slug}`}
            className="flex items-center gap-2 py-1.5 text-sm text-muted-foreground hover:text-primary transition-colors group"
          >
            <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="line-clamp-1">{formatSlugToTitle(slug)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// Format slug to readable title
function formatSlugToTitle(slug: string): string {
  return slug
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Pillar content links for SEO authority
export function PillarContentLinks({
  currentSlug,
  className,
}: {
  currentSlug: string;
  className?: string;
}) {
  const filteredPillars = pillarArticles.filter(p => p.slug !== currentSlug).slice(0, 6);
  
  return (
    <div className={cn("border-t border-border pt-8 mt-8", className)}>
      <h3 className="text-sm font-semibold text-foreground mb-1">Essential Guides</h3>
      <p className="text-xs text-muted-foreground mb-4">
        Comprehensive resources to support your recovery journey.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {filteredPillars.map((pillar) => (
          <Link
            key={pillar.slug}
            to={`/resources/${pillar.slug}`}
            className="flex items-center gap-2 p-2.5 rounded-lg border border-border/60 bg-muted/30 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors group"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="line-clamp-1">{pillar.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// Cross-category links for broader crawlability
export function CrossCategoryLinks({
  currentCategory,
  className,
}: {
  currentCategory: string;
  className?: string;
}) {
  const relatedCategories = categoryRelationships[currentCategory] || ["treatment", "recovery", "getting-started"];
  
  const categoryDisplayNames: Record<string, string> = {
    "treatment": "Treatment Options",
    "recovery": "Recovery Resources",
    "getting-started": "Getting Started",
    "insurance-and-payment": "Insurance & Costs",
    "family-support": "Family Support",
    "location-guides": "Location Guides",
    "state-guides": "State Guides",
    "city-guides": "City Guides",
    "mental-health": "Mental Health",
    "dual-diagnosis": "Dual Diagnosis",
    "education": "Education",
    "aftercare": "Aftercare",
    "financial": "Financial Resources",
    "for-families": "For Families",
  };
  
  return (
    <div className={cn("flex flex-wrap gap-2 mt-4", className)}>
      <span className="text-xs text-muted-foreground">Explore more:</span>
      {relatedCategories.slice(0, 4).map((cat) => (
        <Link
          key={cat}
          to={`/resources?category=${cat}`}
          className="text-xs text-primary hover:underline"
        >
          {categoryDisplayNames[cat] || cat}
        </Link>
      ))}
    </div>
  );
}
