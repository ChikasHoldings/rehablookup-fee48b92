import { useMemo } from "react";
import { SEOLandingTemplate } from "@/components/seo/SEOLandingTemplate";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { treatmentCenters } from "@/data/treatmentCenters";
import { bestInStateConfigs } from "@/data/seoBestInStateConfig";

const CANONICAL = "https://rehablookup.com/best-rehab-centers-in-usa";
const TITLE = "Best Rehab Centers in the USA";

/** Same order as the state pages: Pro, then Featured (both paid and labelled), then listing completeness. */
type Ranked = { isPro?: boolean; featured?: boolean; calculatedRankingScore?: number; name: string };
const byListingOrder = (a: Ranked, b: Ranked) =>
  Number(!!b.isPro) - Number(!!a.isPro) ||
  Number(!!b.featured) - Number(!!a.featured) ||
  (b.calculatedRankingScore || 0) - (a.calculatedRankingScore || 0) ||
  a.name.localeCompare(b.name);

const SECTIONS = [
  {
    heading: "What \"best\" should mean for you",
    content:
      "There is no single best rehab center. The right program is the one that treats your substance and any mental health condition, offers the level of care you need, is licensed in its state, takes your insurance or a payment you can manage, and is somewhere you can actually get to and stay. Use this page to start from your state, then compare a few programs on those points rather than on rankings.",
  },
  {
    heading: "Levels of care",
    content:
      "Medical detox manages withdrawal safely, usually over several days. Residential (inpatient) programs provide treatment while you live on site. Partial hospitalization (PHP) and intensive outpatient (IOP) programs run several hours a day while you live at home. Standard outpatient care is a few sessions a week. Medication for opioid or alcohol use disorder can be part of any of these. The ASAM Criteria, used by many programs and insurers, match the level of care to your needs, so ask a program which level it recommends for you and why.",
  },
  {
    heading: "Licensing and accreditation",
    content:
      "Every state licenses addiction treatment programs through its substance use agency; check a program's license with that agency. Accreditation is voluntary: The Joint Commission and CARF International are the two main accrediting bodies, and both let you look up a program. RehabLookup shows the accreditations a listing reports but does not verify them, so confirm with the program or the accrediting body.",
  },
  {
    heading: "Paying for treatment",
    content:
      "Under federal parity law most health plans must cover substance use treatment on terms comparable to other medical care. Medicaid covers treatment in every state, Medicare covers many outpatient and inpatient services, and TRICARE covers service members and families. Call your plan to confirm your benefits, ask each program whether it is in network, and ask for a written estimate. State-funded programs and sliding-scale fees are options if you are uninsured.",
  },
  {
    heading: "Treatment close to home or away",
    content:
      "Treatment near home makes it easier to involve family and to continue outpatient care afterwards. Some people choose a program in another state for a specialty, a fresh start or privacy. If you travel, check that your insurance covers out-of-state care and plan how your care will continue when you return.",
  },
];

const WHAT_TO_EXPECT = [
  "An assessment of your substance use, health and history",
  "A recommended level of care and a treatment plan",
  "Questions about insurance and payment before admission",
  "Therapy, and medication where it is appropriate",
  "A discharge and aftercare plan before you leave",
];

const BENEFITS = [
  "Programs in every state, listed from SAMHSA's locator and facility updates",
  "Filters for level of care, services and the insurance each facility lists",
  "Side-by-side comparison of programs",
  "Contact programs directly; no referral or placement service in between",
];

const FAQS = [
  {
    question: "How does RehabLookup order the programs on this page?",
    answer:
      "Pro and Featured listings appear first; both are paid and are labelled. Other programs follow in order of how complete their listing is. The order is not a rating of quality of care.",
  },
  {
    question: "Does RehabLookup verify these programs?",
    answer:
      "No. Most listings come from SAMHSA's public treatment locator (FindTreatment.gov) and facilities can claim and update them. A verified badge means only that the person managing the listing proved they represent the facility. Check a program's state license and accreditation yourself.",
  },
  {
    question: "Which state has the best rehab centers?",
    answer:
      "No state is best for everyone. Larger states such as California, Florida and Texas have more programs to choose from, but the right choice depends on your needs, your insurance and whether you want treatment near home. Start with your own state's page and compare programs on level of care, services, licensing and cost.",
  },
  {
    question: "Will my insurance cover rehab in another state?",
    answer:
      "Sometimes. PPO plans often cover out-of-network or out-of-state care at a higher cost; HMO and many Medicaid plans usually require in-network or in-state providers. Call your plan before you choose a program elsewhere.",
  },
  {
    question: "Where can I get help right now?",
    answer:
      "In an emergency call 911. For a mental health or substance use crisis call or text 988. SAMHSA's National Helpline, 1-800-662-4357, is free, confidential and available 24 hours a day for treatment referrals.",
  },
];

/**
 * /best-rehab-centers-in-usa: the national counterpart of the 51
 * /best-rehab-centers-in-{state} pages. The state page's route caught this
 * URL and showed "State not found" to visitors while crawlers got a 50-word
 * generator stub (2026-11-29 audit).
 */
export default function BestRehabCentersUSA() {
  const { data: approvedFacilities = [], isLoading } = useStaticFacilities();

  const { facilities, total } = useMemo(() => {
    const all = [...treatmentCenters, ...approvedFacilities] as unknown as (Ranked & Record<string, unknown>)[];
    const sorted = [...all].sort(byListingOrder);
    return { facilities: sorted.slice(0, 12) as never[], total: all.length };
  }, [approvedFacilities]);

  const stateLinks = useMemo(
    () =>
      [...bestInStateConfigs]
        .sort((a, b) => a.state.localeCompare(b.state))
        .map((s) => ({ title: `Best Rehab in ${s.state}`, href: `/best-rehab-centers-in-${s.slug}` })),
    [],
  );

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: TITLE,
      url: CANONICAL,
      numberOfItems: stateLinks.length,
      itemListElement: stateLinks.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: s.title,
        url: `https://rehablookup.com${s.href}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
    },
  ];

  return (
    <SEOLandingTemplate
      title={TITLE}
      metaTitle="Best Rehab Centers in the USA 2026 | RehabLookup"
      metaDescription="Compare addiction treatment programs across the US by state, level of care and insurance. How to choose a program, check licensing and accreditation, and pay for care."
      canonical={CANONICAL}
      structuredData={structuredData}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Locations", url: "/locations" },
        { name: "Best Rehab Centers in the USA", url: "/best-rehab-centers-in-usa" },
      ]}
      heroTitle={TITLE}
      heroSubtitle="Start with your state, then compare programs on level of care, services, licensing and the insurance they accept."
      heroLocation="United States"
      heroBadge="Directory listings"
      introContent="RehabLookup lists addiction treatment programs in every state, most of them from SAMHSA's public treatment locator, with updates from facilities that claim their listing. This page links each state's best rehab centers page and explains what to compare. Nothing here is a ranking of quality: Pro and Featured listings are paid placements and are labelled, and you should confirm licensing, accreditation and coverage with each program."
      sections={SECTIONS}
      whatToExpect={WHAT_TO_EXPECT}
      benefits={BENEFITS}
      facilities={facilities}
      isLoading={isLoading}
      facilityCount={total}
      listHeading="Programs listed across the US"
      listNote="Pro and Featured listings appear first and are labelled; both are paid. Other programs follow by listing completeness. Choose your state below for programs near you."
      showMoreLink="/search-results"
      faqs={FAQS}
      faqTreatmentType="Rehab Centers"
      faqLocation={{ state: "the United States" }}
      relatedStateLinks={stateLinks}
      showTreatmentLinks
      showInsuranceLinks
      ctaTitle="Find Treatment in Your State"
      ctaSubtitle="Search listed programs by location, level of care and insurance, then contact them directly. Free to search, no account needed."
      ctaButtonText="Search Treatment Centers"
    >
      {/* Crawler snapshots wait until the directory listings have loaded. */}
      {isLoading && <span data-snapshot-wait="directory" hidden />}
    </SEOLandingTemplate>
  );
}
