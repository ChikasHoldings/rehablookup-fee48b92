export interface ProviderGovContractConfig {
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

export const providerGovContractConfigs: ProviderGovContractConfig[] = [
  {
    slug: "va-community-care-provider-rehab",
    label: "VA Community Care for Rehab",
    metaTitle: "How to Become a VA Community Care Provider for Addiction Treatment | RehabLookup",
    metaDescription: "Step-by-step guide to joining the VA Community Care Network for addiction treatment. Credential your facility, work with VA referrals, and understand how TRICARE differs.",
    keywords: ["VA community care provider rehab", "TRICARE rehab provider", "VA addiction treatment provider", "veteran rehab referrals", "VA CCN behavioral health"],
    heroHeadline: "Veterans Need Addiction Treatment Close to Home — Become a VA Community Care Provider",
    heroSubheadline: "Under the MISSION Act of 2018, VA can refer eligible veterans to community providers in its Community Care Network. Credentialed facilities can receive VA-authorized referrals.",
    problemHeadline: "Why Most Rehab Centers Fail to Get VA Credentialed",
    problemPoints: [
      "Joining the Community Care Network means contracting and credentialing through the third-party administrator for your region, which takes time and specific documentation",
      "TRICARE, the Department of Defense health program for service members and their families, is separate from VA community care and has its own network contractors and rates",
      "VA referrals come through community care staff at local VA facilities — providers that never connect with them rarely receive referrals",
      "VA must authorize each referral before care begins, and care delivered outside the authorization may not be paid",
    ],
    insightHeadline: "Working With VA Community Care",
    insightContent: "Veterans with substance use disorders can receive care from community providers when they meet VA community care eligibility criteria. Contract through your region's Community Care Network administrator, keep credentialing current, and introduce your program to community care staff at nearby VA medical centers. Return medical documentation to VA promptly after each episode of care, and submit claims to the administrator under the terms of your contract.",
    insightStats: [
      { label: "Law that created the Veterans Community Care Program", value: "MISSION Act" },
      { label: "VA authorizes care before it starts", value: "Referral first" },
      { label: "Contract through your region's administrator", value: "CCN" },
      { label: "A separate Department of Defense program", value: "TRICARE" },
    ],
  },
  {
    slug: "medicaid-rehab-billing-reimbursement",
    label: "Medicaid Rehab Billing",
    metaTitle: "Medicaid Billing for Rehab Centers: Maximize Reimbursement & Reduce Denials | RehabLookup",
    metaDescription: "Master Medicaid billing for addiction treatment. State-by-state reimbursement rules, prior authorization strategies, and denial management tactics for treatment centers.",
    keywords: ["Medicaid rehab billing", "Medicaid addiction treatment reimbursement", "Medicaid behavioral health billing", "treatment center Medicaid rates", "rehab Medicaid prior authorization"],
    heroHeadline: "Medicaid Is a Major Payer for Addiction Treatment — Are Your Billing Workflows Ready?",
    heroSubheadline: "Medicaid expansion under the Affordable Care Act widened coverage for substance use treatment in expansion states. Facilities that build state-specific Medicaid billing workflows reduce denials and collect more of what they're owed.",
    problemHeadline: "Medicaid Billing Complexity Costs Rehab Centers Revenue",
    problemPoints: [
      "Each state has different Medicaid reimbursement rates, covered services, and prior authorization requirements — there's no universal playbook",
      "Denials on Medicaid substance use claims add up quickly when facilities lack the staff to appeal systematically",
      "Concurrent review requirements mean clinical staff spend hours each week on documentation just to maintain authorization",
      "Medicaid managed care organizations (MCOs) update coverage criteria and authorization rules often, creating constant compliance gaps",
    ],
    insightHeadline: "Medicaid Treatment Reimbursement Essentials",
    insightContent: "Medicaid expansion under the Affordable Care Act and CMS-approved Section 1115 SUD demonstration waivers have broadened Medicaid coverage for addiction treatment, including residential care in many states. Get your state's Medicaid provider manual and fee schedule, enroll with each MCO in your area, and map each service to the codes and authorization rules that MCO uses. Track denials by MCO and reason code, and appeal systematically.",
    insightStats: [
      { label: "Your state's provider manual and fee schedule", value: "State rules" },
      { label: "Enroll and credential with each plan", value: "Every MCO" },
      { label: "CMS waivers that can cover residential SUD care", value: "Section 1115" },
      { label: "Track by MCO and reason code", value: "Denials" },
    ],
  },
  {
    slug: "drug-court-referral-partnerships-rehab",
    label: "Drug Court Referral Partnerships",
    metaTitle: "How to Get Drug Court Referrals for Your Rehab Center | RehabLookup",
    metaDescription: "Build relationships with drug courts and criminal justice systems to receive steady referrals. Compliance requirements, reporting standards, and partnership strategies.",
    keywords: ["drug court referrals rehab", "criminal justice rehab referrals", "court ordered treatment partnerships", "drug court provider requirements", "rehab court referral program"],
    heroHeadline: "Drug Courts Refer Participants to Community Treatment Providers — Here's How to Get on Their List",
    heroSubheadline: "Treatment courts rely on providers that can deliver services, drug testing, and timely progress reports. Approved providers can build a steady referral relationship with the court team.",
    problemHeadline: "Why Drug Courts Reject Most Treatment Center Applications",
    problemPoints: [
      "Courts require specific outcome reporting formats that most treatment centers don't track or can't export from their EHR",
      "Facilities without random drug testing protocols, court liaison staff, and structured reporting get removed from approved lists",
      "Drug court treatment is often funded at public rates — facilities must balance volume with per-patient costs",
      "Non-compliance with a single court order (missed report, unauthorized discharge) can cost your facility its place on the court's provider list",
    ],
    insightHeadline: "Building a Court Referral Partnership",
    insightContent: "The criminal justice system is a major referral source for addiction treatment; SAMHSA's Treatment Episode Data Set (TEDS) reports admissions by referral source, including criminal justice referrals. To become a court's provider, meet the court coordinator, learn its reporting format, and set up timely progress reports backed by 42 CFR Part 2-compliant consent for each participant. The Adult Treatment Court Best Practice Standards from All Rise (formerly NADCP) describe what courts expect from treatment providers.",
    insightStats: [
      { label: "Consent for court reporting (42 CFR §2.35)", value: "Part 2 consent" },
      { label: "Reports delivered on the court's schedule", value: "On time" },
      { label: "Best practice standards for treatment courts", value: "All Rise" },
      { label: "A named staff contact for the court team", value: "Court liaison" },
    ],
  },
  {
    slug: "state-block-grant-funding-rehab",
    label: "State Block Grant Funding",
    metaTitle: "State Block Grant Funding for Rehab Centers: SABG & SSA Grant Guide | RehabLookup",
    metaDescription: "Access state block grant funding (SUBG, formerly SABG) for your treatment center. Application process, eligibility requirements, and strategies to become a grant-funded provider.",
    keywords: ["state block grant rehab funding", "SABG rehab grant", "state substance abuse grant", "treatment center government funding", "rehab block grant application"],
    heroHeadline: "States Distribute Federal Block Grant Funds for Treatment Every Year — Here's How to Become a Funded Provider",
    heroSubheadline: "The Substance Use Prevention, Treatment, and Recovery Services Block Grant (SUBG, formerly SABG) funds treatment for uninsured and underinsured patients. Facilities on their state's approved provider list can receive contracted funding for those services.",
    problemHeadline: "Why New Providers Struggle to Access Block Grant Funding",
    problemPoints: [
      "Single State Agencies (SSAs) often have established relationships with long-standing providers — breaking in takes deliberate outreach",
      "Block grant reimbursement rates are often lower than commercial insurance, so the program has to fit your cost structure",
      "Compliance requirements can include client-level data reporting to the state, fiscal monitoring, and audits that many facilities aren't prepared for",
      "Funding cycles and application windows are set by each state — missing one can mean waiting for the next cycle",
    ],
    insightHeadline: "Block Grant Funding Essentials",
    insightContent: "Block grant funding provides a safety-net revenue stream for treatment centers willing to serve uninsured populations, and combined with Medicaid it creates a diversified public payer strategy. Federal rules set priority populations for block grant-funded treatment — pregnant women who inject drugs, other pregnant women with substance use disorders, and people who inject drugs (45 CFR 96.131) — so be ready to admit them promptly. Contact your SSA to learn how it contracts with providers, when applications open, and what data it requires.",
    insightStats: [
      { label: "Federal block grant for SUD treatment (formerly SABG)", value: "SUBG" },
      { label: "Your state's Single State Agency", value: "SSA" },
      { label: "Federal priority populations rule", value: "45 CFR 96.131" },
      { label: "Client-level data the state requires", value: "Reporting" },
    ],
  },
  {
    slug: "eap-corporate-wellness-rehab-partnerships",
    label: "EAP & Corporate Wellness",
    metaTitle: "EAP & Corporate Wellness Partnerships for Rehab Centers | RehabLookup",
    metaDescription: "Partner with Employee Assistance Programs and corporate wellness providers to receive high-value executive and professional referrals for your treatment center.",
    keywords: ["EAP rehab partnership", "corporate wellness rehab", "employee assistance program treatment center", "executive rehab referrals", "workplace addiction treatment"],
    heroHeadline: "EAP Networks Send 2M+ Employees to Treatment Annually — At Premium Reimbursement Rates",
    heroSubheadline: "Employee Assistance Programs refer employed, insured patients with strong motivation to complete treatment. EAP referrals have 30% higher completion rates and 2x the reimbursement of self-pay patients.",
    problemHeadline: "Why Most Rehab Centers Miss the Corporate Referral Pipeline",
    problemPoints: [
      "EAP networks have strict credentialing requirements including CARF/Joint Commission accreditation and specific clinical programming",
      "Corporate clients demand outcome reporting, return-to-work protocols, and DOT/SAP compliance that most facilities can't provide",
      "EAP contracts typically require 24/7 intake availability and same-day admission capability — operationally challenging for smaller centers",
      "Building EAP relationships requires dedicated business development staff attending HR conferences and corporate wellness events",
    ],
    insightHeadline: "Corporate Treatment Referral Market Data",
    insightContent: "The corporate wellness and EAP market represents the highest-value referral segment in addiction treatment. Employed patients carry premium insurance and employers are willing to pay for quality outcomes.",
    insightStats: [
      { label: "Annual EAP Referrals", value: "2M+" },
      { label: "Completion Rate", value: "+30%" },
      { label: "Reimbursement Premium", value: "2x" },
      { label: "Market Growth", value: "15%/yr" },
    ],
  },
];
