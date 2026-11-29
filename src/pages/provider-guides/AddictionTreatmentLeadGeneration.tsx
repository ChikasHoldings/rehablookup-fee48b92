import { ProviderSEOPageLayout } from "@/components/provider-guides/ProviderSEOPageLayout";
import pgLeadGeneration from "@/assets/provider-guides/pg-lead-generation.jpg";
import pgGetMorePatients from "@/assets/provider-guides/pg-get-more-patients.jpg";

export default function AddictionTreatmentLeadGeneration() {
  return (
    <ProviderSEOPageLayout
      title="Addiction Treatment Lead Generation"
      metaTitle="Addiction Treatment Lead Generation: Quality Over Quantity | RehabLookup"
      metaDescription="Stop buying bad leads. Learn how to generate high-quality addiction treatment leads that actually convert to admissions at your facility."
      canonical="/provider-guides/addiction-treatment-lead-generation"
      keywords={["addiction treatment lead generation", "rehab leads", "treatment center leads", "substance abuse referrals", "qualified treatment leads"]}
      heroHeadline="Addiction Treatment Lead Generation: Quality Over Quantity"
      heroSubheadline="The industry's lead generation model is broken. Here's how to build a system that delivers patients who actually need your help."
      sections={[
        {
          heading: "The Lead Quality Crisis in Addiction Treatment",
          content: "The addiction treatment industry has a lead quality problem. Some lead aggregators sell the same inquiry to several facilities at once, creating a race-to-the-bottom where speed matters more than fit. The result: admissions teams burn out chasing leads that were never real, conversion rates plummet, and the cost per actual admission skyrockets. This isn't lead generation — it's lead pollution.",
          bullets: [
            "Aggregator leads can include people who aren't seeking treatment, live outside your area, or have coverage you don't accept",
            "Shared leads put you in a race with other programs for the same family; exclusive inquiries do not",
            "Judge purchased leads by what they cost per admission, not just per lead",
            "Some purchased leads are recycled, outdated, or fabricated entirely",
          ],
        },
        {
          heading: "What Makes a Lead 'High Quality'?",
          content: "A high-quality treatment lead isn't just a name and phone number. It's a verified individual or family member who is actively seeking treatment, has provided detailed information about their situation, and is expecting your call. The difference between a high-quality lead and a junk lead is the difference between a productive admissions call and wasted time.",
          bullets: [
            "Verified contact information (email and phone confirmed)",
            "Self-reported treatment needs and substance use details",
            "Insurance information or willingness to discuss payment",
            "Timeline urgency — are they seeking treatment now or researching for later?",
            "Geographic relevance — are they willing to travel to your location?",
          ],
        },
        {
          heading: "Exclusive vs. Shared Leads: The Math That Matters",
          content: "When you purchase a shared lead from an aggregator, you're competing with other facilities to reach that person first. Even if you respond instantly, your odds of converting that lead are lower. Exclusive leads — where your facility is the only one receiving the inquiry — don't carry that handicap. The principle is simple: fewer, better leads usually beat more, worse leads.",
          bullets: [
            "Calculate cost per admission for each lead source: total spend on the source divided by admissions from it",
            "Compare exclusive and shared sources on cost per admission, not cost per lead",
            "Track how many leads from each source were reachable, qualified and admitted",
            "Drop sources whose leads rarely reach an assessment, however cheap they look",
          ],
        },
        {
          heading: "Building an Organic Lead Generation Engine",
          content: "The most sustainable approach to lead generation is building systems that attract patients organically. This means being visible where families search, providing value before asking for a commitment, and making it easy for people to reach you when they're ready.",
          bullets: [
            "Maintain profiles on trusted treatment directories like RehabLookup",
            "Create SEO-optimized content on your website addressing common treatment questions",
            "Build a Google Business Profile that ranks for local treatment searches",
            "Develop referral relationships with healthcare providers in your community",
            "Implement live chat on your website for immediate engagement",
          ],
        },
        {
          heading: "How RehabLookup Delivers Better Leads",
          content: "RehabLookup takes a fundamentally different approach to lead generation. We don't buy or sell leads. Instead, we build organic search visibility that attracts families who are genuinely seeking treatment. When they find your listing, they call you, visit your website or send an inquiry straight to your facility. We don't resell their details to other facilities.",
        },
      ]}
      ctaHeadline="Get Leads Worth Your Admissions Team's Time"
      ctaSubheadline="List your facility so families searching for treatment can contact you directly."
      images={[
        { src: pgLeadGeneration, alt: "Lead generation funnel for treatment center patient acquisition", caption: "Qualified, exclusive inquiries are worth more of your team's time than purchased lead lists." },
        { src: pgGetMorePatients, alt: "Admissions coordinator responding to patient inquiry", caption: "Inquiries that come straight to your team, from families who found your listing." },
      ]}
    />
  );
}
