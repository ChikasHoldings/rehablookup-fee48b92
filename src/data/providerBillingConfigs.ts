export interface ProviderBillingConfig {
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

export const providerBillingConfigs: ProviderBillingConfig[] = [
  {
    slug: "rehab-claim-denial-management",
    label: "Claim Denial Management",
    metaTitle: "Rehab Claim Denial Management | Reduce Denials & Recover Revenue",
    metaDescription: "Reduce insurance claim denials at your treatment center. Learn root cause analysis, appeal strategies, and prevention workflows for addiction treatment billing.",
    keywords: ["rehab claim denial management", "treatment center billing denials", "addiction treatment claim appeals", "behavioral health denial prevention", "rehab revenue recovery"],
    heroHeadline: "Stop Leaving Revenue on the Table — Master Claim Denial Management",
    heroSubheadline: "Every denied claim that isn't worked becomes a write-off. A systematic program tracks each denial by reason, appeals the ones that should be paid, and fixes the upstream cause.",
    problemHeadline: "Denials Are Draining Your Revenue Silently",
    problemPoints: [
      "Behavioral health claims are denied for authorization, medical necessity, eligibility, and coding problems — without reason-code tracking, the same denials repeat",
      "Many denied claims are never appealed because staff lack time, training, or documentation to fight back",
      "Clinical documentation that doesn't match medical necessity criteria triggers automatic denials on initial review",
      "Payer-specific authorization rules change often — billing teams using outdated guidelines get denied systematically",
    ],
    insightHeadline: "Building a Denial Management Program",
    insightContent: "Systematic denial management turns lost revenue into recovered cash flow. Log every denial with its reason code and payer, work and track each one to resolution, and calendar each payer's appeal filing deadline. Review denial trends monthly and fix causes at the source — eligibility checks at intake, authorization tracking, and clinical documentation that matches the payer's medical necessity criteria. Treat denial prevention as a clinical documentation issue, not just a billing problem.",
    insightStats: [
      { label: "Log a reason code for every denial", value: "Root cause" },
      { label: "Worked and tracked to resolution", value: "Every denial" },
      { label: "Calendar each payer's appeal filing limit", value: "Deadlines" },
      { label: "Prevent denials at intake and authorization", value: "Front end" },
    ],
  },
  {
    slug: "rehab-prior-authorization-optimization",
    label: "Prior Auth Optimization",
    metaTitle: "Rehab Prior Authorization Optimization | Faster Approvals",
    metaDescription: "Streamline prior authorization processes at your treatment center. Reduce delays, prevent denials, and keep patients in treatment longer with optimized auth workflows.",
    keywords: ["rehab prior authorization", "treatment center utilization review", "addiction treatment authorization", "behavioral health prior auth", "concurrent review optimization"],
    heroHeadline: "Optimize Prior Authorization to Keep Patients in Treatment Longer",
    heroSubheadline: "A dedicated utilization review process — timely concurrent reviews, documentation that matches each payer's criteria, and fast appeals — keeps authorization problems from cutting treatment short.",
    problemHeadline: "Authorization Failures Force Premature Discharges",
    problemPoints: [
      "Discharges driven by authorization denials rather than clinical readiness interrupt care at a vulnerable point",
      "Concurrent reviews must be submitted within payer-set windows — missed deadlines can mean denied days",
      "Each payer uses its own medical necessity criteria, so UR staff must stay current on several sets of guidelines",
      "Appeals of authorization denials can take weeks, and the facility may carry the cost of continued treatment in the meantime",
    ],
    insightHeadline: "Building a Stronger Utilization Review Process",
    insightContent: "Optimizing utilization review requires clinical documentation that speaks the language of medical necessity — connecting every intervention to the criteria the payer uses, such as The ASAM Criteria. Track each authorization's end date and next review date, prepare reviews before they're due, and request a peer-to-peer review when a denial looks clinically wrong. Know your rights under the federal Mental Health Parity and Addiction Equity Act, which limits how health plans can apply prior authorization and other treatment limits to substance use disorder benefits compared with medical and surgical benefits.",
    insightStats: [
      { label: "Track every authorization's next review date", value: "Review calendar" },
      { label: "Document to the payer's criteria, such as ASAM", value: "Medical necessity" },
      { label: "Request one when a denial looks clinically wrong", value: "Peer-to-peer" },
      { label: "Federal parity law limits unequal SUD restrictions", value: "MHPAEA" },
    ],
  },
  {
    slug: "rehab-billing-compliance-guide",
    label: "Billing Compliance",
    metaTitle: "Rehab Billing Compliance Guide | Avoid Fraud & Abuse Risks",
    metaDescription: "Ensure billing compliance at your addiction treatment facility. Navigate anti-kickback statutes, Stark Law, and OIG guidelines to protect your organization.",
    keywords: ["rehab billing compliance", "treatment center fraud prevention", "addiction treatment billing laws", "anti-kickback rehab", "behavioral health billing audit"],
    heroHeadline: "Protect Your Facility From Billing Fraud and Compliance Violations",
    heroSubheadline: "Federal fraud and abuse laws — the Anti-Kickback Statute, the Eliminating Kickbacks in Recovery Act (EKRA), the Stark Law, and the False Claims Act — reach addiction treatment billing, marketing, and referral practices. A written compliance program is how you find and fix problems first.",
    problemHeadline: "Billing Non-Compliance Can Shut You Down",
    problemPoints: [
      "Patient brokering and kickback schemes have led to criminal charges and facility closures across multiple states",
      "Upcoding residential treatment days or unbundling services can lead to OIG audits, False Claims Act liability, and exclusion from federal health care programs",
      "Routinely waiving copays and deductibles without documented financial hardship can violate federal anti-kickback and beneficiary inducement rules",
      "Marketing arrangements with referral sources must be structured to avoid violating the Anti-Kickback Statute and EKRA, which covers recovery homes, clinical treatment facilities, and laboratories — including for privately insured patients",
    ],
    insightHeadline: "Billing Compliance Risk Landscape",
    insightContent: "The addiction treatment industry faces heightened regulatory scrutiny. Build your compliance program around the elements in HHS-OIG's General Compliance Program Guidance: written policies and procedures, a compliance officer and committee, training, open lines for reporting, consistent enforcement and discipline, auditing and monitoring, and prompt response and corrective action. Audit billing, marketing, and referral arrangements regularly, and have counsel review any payment to anyone who refers patients.",
    insightStats: [
      { label: "Treble damages under the False Claims Act (31 U.S.C. §3729)", value: "Up to 3x" },
      { label: "Minimum mandatory OIG exclusion (Social Security Act §1128)", value: "5 years" },
      { label: "Kickback law for recovery homes, treatment facilities, and labs (18 U.S.C. §220)", value: "EKRA" },
      { label: "Elements in HHS-OIG's compliance program guidance", value: "7" },
    ],
  },
  {
    slug: "rehab-revenue-cycle-management",
    label: "Revenue Cycle Management",
    metaTitle: "Rehab Revenue Cycle Management | Optimize Cash Flow",
    metaDescription: "Optimize revenue cycle management for your treatment center. Improve collections, reduce days in AR, and maximize reimbursement across all payer types.",
    keywords: ["rehab revenue cycle", "treatment center RCM", "addiction treatment collections", "behavioral health billing optimization", "rehab accounts receivable"],
    heroHeadline: "Optimize Your Revenue Cycle From Intake to Final Payment",
    heroSubheadline: "Revenue leaks at every handoff — intake, authorization, documentation, coding, claims, and patient collections. Measuring each stage shows where your cash is going.",
    problemHeadline: "Revenue Cycle Leaks at Every Stage",
    problemPoints: [
      "Insurance eligibility verification errors at intake can leave the facility with unrecoverable costs for a patient's entire stay",
      "High days in accounts receivable tie up cash needed for operations and growth",
      "Patient responsibility balances often go uncollected when facilities lack the systems or staff to explain and pursue them",
      "Charge capture gaps from undocumented services or incorrect coding leave earned revenue uncollected",
    ],
    insightHeadline: "Revenue Cycle Performance Metrics",
    insightContent: "End-to-end revenue cycle optimization requires coordination between clinical documentation, billing operations, and patient financial services — each handoff is a potential revenue leak. Track a few metrics monthly with fixed definitions: days in accounts receivable (AR balance ÷ average daily net revenue), clean claim rate (claims accepted on first submission ÷ claims submitted), denial rate, and net collection rate (payments ÷ charges after contractual adjustments). Explain patient financial responsibility in writing before admission, and give uninsured or self-pay patients the good faith estimate the No Surprises Act requires.",
    insightStats: [
      { label: "AR balance ÷ average daily net revenue", value: "Days in AR" },
      { label: "Claims accepted on first submission ÷ submitted", value: "Clean claims" },
      { label: "Payments ÷ charges after contractual adjustments", value: "Net collections" },
      { label: "Required for uninsured and self-pay patients (No Surprises Act)", value: "Good faith estimate" },
    ],
  },
  {
    slug: "rehab-out-of-network-billing-strategies",
    label: "Out-of-Network Strategies",
    metaTitle: "Rehab Out-of-Network Billing Strategies | Maximize Reimbursement",
    metaDescription: "Navigate out-of-network billing for addiction treatment. Maximize reimbursement, ensure compliance, and build sustainable OON revenue strategies for your facility.",
    keywords: ["rehab out-of-network billing", "OON treatment center", "out-of-network reimbursement rehab", "behavioral health OON strategies", "addiction treatment OON billing"],
    heroHeadline: "Build Sustainable Out-of-Network Revenue Strategies",
    heroSubheadline: "OON reimbursement rates can be 2-4x higher than in-network — but the No Surprises Act and state balance billing laws have fundamentally changed the OON landscape.",
    problemHeadline: "The OON Landscape Has Changed Dramatically",
    problemPoints: [
      "The No Surprises Act caps OON reimbursement for emergency and certain post-stabilization services — impacting treatment center revenue models",
      "State balance billing protections vary widely — what works in one state may expose you to penalties in another",
      "Independent Dispute Resolution (IDR) processes are backlogged, delaying OON payment resolution by 6-12 months",
      "Payers aggressively down-code OON claims to usual and customary rates that may not cover your cost of care",
    ],
    insightHeadline: "Out-of-Network Market Dynamics",
    insightContent: "The out-of-network model remains viable for treatment facilities that understand regulatory boundaries, maintain excellent documentation, and diversify their payer strategies.",
    insightStats: [
      { label: "OON Rate Premium", value: "2-4x" },
      { label: "IDR Backlog", value: "6-12 Mo" },
      { label: "States With Protections", value: "34" },
      { label: "Down-Code Rate", value: "42%" },
    ],
  },
];
