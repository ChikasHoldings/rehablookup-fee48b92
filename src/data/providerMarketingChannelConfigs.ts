export interface ProviderMarketingChannelConfig {
  slug: string;
  label: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  heroHeadline: string;
  heroSubheadline: string;
  problemHeadline: string;
  problemPoints: string[];
  insightHeadline: string;
  insightContent: string;
  insightStats: { label: string; value: string }[];
}

export const providerMarketingChannelConfigs: ProviderMarketingChannelConfig[] = [
  {
    slug: "rehab-seo-marketing-strategy",
    label: "SEO Strategy",
    metaTitle: "Rehab SEO Marketing Strategy | Organic Search for Treatment Centers",
    metaDescription: "SEO for addiction treatment centers: keyword strategy, local SEO, and content approaches that help families searching for care find your program.",
    keywords: ["rehab SEO", "treatment center SEO", "addiction treatment SEO strategy", "rehab organic search", "behavioral health SEO"],
    heroHeadline: "Build Organic Search Visibility With Families Looking for Treatment",
    heroSubheadline: "Families often start their search for addiction treatment on Google. A compliant, locally focused SEO strategy helps them find accurate information about your program when they need it.",
    problemHeadline: "Why Most Rehab SEO Strategies Fail",
    problemPoints: [
      "Generic SEO agencies don't understand healthcare compliance requirements or LegitScript restrictions",
      "Targeting broad keywords like 'drug rehab' wastes budget competing against national directories",
      "Neglecting local SEO means missing families who search for treatment 'near me' or in a specific city",
      "Thin, near-duplicate city pages run against Google's spam policies on scaled content and doorway pages, which can hurt rankings",
    ],
    insightHeadline: "How Families Search for Treatment",
    insightContent: "Understanding how patients and families search for treatment online is critical to building an SEO strategy that answers their questions at the decision moment. Measure your own results — track which pages and queries lead to calls and form submissions in Google Search Console and your analytics — rather than relying on industry averages.",
    insightStats: [
      { label: "Local Search Asset", value: "Google Business Profile" },
      { label: "Content Standard", value: "People-first" },
      { label: "Measure With", value: "Search Console" },
      { label: "Compliance Review", value: "Before publishing" },
    ],
  },
  {
    slug: "rehab-ppc-advertising-guide",
    label: "PPC Advertising",
    metaTitle: "Rehab PPC Advertising Guide | Google Ads for Treatment Centers",
    metaDescription: "Navigate Google Ads for addiction treatment with LegitScript compliance. Optimize PPC campaigns to reduce cost-per-admission and improve return on ad spend.",
    keywords: ["rehab PPC", "treatment center Google Ads", "addiction treatment PPC", "LegitScript certified advertising", "rehab paid search"],
    heroHeadline: "Run Compliant, Well-Managed PPC Campaigns for Your Treatment Center",
    heroSubheadline: "Google requires LegitScript certification to advertise addiction treatment. Once certified, tight targeting, call handling and admission-level tracking determine what your campaigns actually cost per admission.",
    problemHeadline: "PPC Pitfalls That Drain Treatment Center Budgets",
    problemPoints: [
      "Google Ads requires LegitScript certification — facilities without it cannot run treatment ads at all",
      "Addiction treatment keywords can be expensive, so unoptimized campaigns burn budget quickly — check current bids in Google Ads Keyword Planner for your market",
      "Call-only campaigns waste budget on after-hours calls that go to voicemail and never convert",
      "Broad match keywords attract clicks from people searching for physical rehabilitation, not addiction treatment",
    ],
    insightHeadline: "Setting PPC Budgets and Expectations",
    insightContent: "The addiction treatment PPC landscape is highly competitive. Set budgets from your own data: use Keyword Planner estimates for your market, track calls and forms through to admissions, and judge campaigns on cost per admission rather than cost per click.",
    insightStats: [
      { label: "Required Certification", value: "LegitScript" },
      { label: "Bid Estimates", value: "Keyword Planner" },
      { label: "Key Metric", value: "Cost per admission" },
      { label: "Match Types", value: "Exclude physical rehab" },
    ],
  },
  {
    slug: "rehab-social-media-marketing-strategy",
    label: "Social Media Strategy",
    metaTitle: "Rehab Social Media Strategy | HIPAA-Compliant Marketing",
    metaDescription: "Build a HIPAA-compliant social media strategy for your treatment center. Grow community trust, share recovery stories with consent, and drive patient inquiries ethically.",
    keywords: ["rehab social media strategy", "treatment center social media marketing", "addiction recovery social media", "HIPAA social media", "rehab Facebook marketing"],
    heroHeadline: "Build Community Trust and Drive Admissions Through Social Media",
    heroSubheadline: "Many families look at a facility's social media before they call. A professional, active and privacy-compliant presence helps them understand your program and culture.",
    problemHeadline: "Social Media Risks for Treatment Centers",
    problemPoints: [
      "HIPAA violations on social media can lead to HHS civil money penalties — even well-meaning patient testimonials can violate privacy without written authorization",
      "Inconsistent posting and abandoned accounts signal instability to prospective patients and families",
      "Negative reviews and comments require careful, compliant responses that most staff aren't trained to handle",
      "Paid social ads for addiction treatment face strict platform policies, including Meta's LegitScript requirement, and violations can lead to ad rejections or account restrictions",
    ],
    insightHeadline: "Social Media's Role in Treatment Decisions",
    insightContent: "Families use social media platforms to evaluate treatment facilities, read reviews, and assess organizational culture before making admission decisions. Post consistently, get written authorization before sharing any patient story, never confirm that someone is or was a patient, and route every inquiry to your admissions team.",
    insightStats: [
      { label: "Patient Stories", value: "Written authorization" },
      { label: "Paid Ads on Meta", value: "LegitScript required" },
      { label: "Review Replies", value: "No PHI" },
      { label: "Posting", value: "Consistent" },
    ],
  },
  {
    slug: "rehab-content-marketing-strategy",
    label: "Content Marketing",
    metaTitle: "Rehab Content Marketing Strategy | Educate, Engage, Convert",
    metaDescription: "Create a content marketing strategy for your treatment facility that builds authority, educates families, and converts readers into admissions inquiries.",
    keywords: ["rehab content marketing", "treatment center blog strategy", "addiction content strategy", "behavioral health content", "rehab educational content"],
    heroHeadline: "Turn Educational Content Into Your Most Powerful Admissions Tool",
    heroSubheadline: "Consistent, clinically reviewed content that answers the questions families actually ask helps your site earn organic search visibility and gives families reasons to call.",
    problemHeadline: "Why Most Treatment Center Content Falls Flat",
    problemPoints: [
      "Generic content about 'what is addiction' competes with WebMD and NIDA — you'll rarely outrank them",
      "Content written without keyword research attracts traffic that never converts to admissions inquiries",
      "Publishing in bursts and then abandoning the blog leaves a site full of stale pages and few reasons for families or search engines to return",
      "Failing to update outdated clinical content creates liability risks and erodes professional credibility",
    ],
    insightHeadline: "What Makes Treatment Center Content Work",
    insightContent: "Strategic content marketing compounds over time: a well-maintained article can keep answering families' questions through organic search long after it is published. Focus on topics specific to your programs, location and levels of care, have clinicians review anything clinical, and track which articles lead to inquiries in your own analytics.",
    insightStats: [
      { label: "Topic Focus", value: "Your programs & area" },
      { label: "Clinical Content", value: "Clinician-reviewed" },
      { label: "Maintenance", value: "Update regularly" },
      { label: "Success Metric", value: "Inquiries, not visits" },
    ],
  },
  {
    slug: "rehab-reputation-management-guide",
    label: "Reputation Management Guide",
    metaTitle: "Rehab Reputation Management Guide | Reviews & Online Presence",
    metaDescription: "Manage your treatment center's online reputation. Build positive reviews, respond to criticism professionally, and protect your facility's brand and admissions.",
    keywords: ["rehab reputation management guide", "treatment center reviews strategy", "addiction rehab reviews", "online reputation for rehabs", "Google reviews treatment center"],
    heroHeadline: "Protect and Grow Your Treatment Center's Online Reputation",
    heroSubheadline: "Families read online reviews when they compare treatment facilities. How you earn reviews and how you respond to them — without disclosing patient information — shapes their first impression.",
    problemHeadline: "Reputation Damage Can Destroy Admissions Overnight",
    problemPoints: [
      "A single negative news story or viral social media post can sharply reduce admissions inquiries within days",
      "Former patients and disgruntled employees post reviews that you cannot answer with clinical details — confirming someone was a patient can violate HIPAA and 42 CFR Part 2",
      "A thin or outdated review profile gives families little to go on when they compare your facility with others nearby",
      "Fake negative reviews can be difficult to remove — document them and use each platform's reporting and appeal process",
    ],
    insightHeadline: "Building a Review and Response System",
    insightContent: "Your online reputation is one of your most valuable marketing assets. Systematic review requests that follow platform rules, prompt and privacy-safe responses, and a written escalation plan for crises protect admissions and revenue.",
    insightStats: [
      { label: "Review Requests", value: "Follow platform rules" },
      { label: "Responses", value: "Prompt & privacy-safe" },
      { label: "Never Confirm", value: "Patient status" },
      { label: "Crisis Plan", value: "Written in advance" },
    ],
  },
];
