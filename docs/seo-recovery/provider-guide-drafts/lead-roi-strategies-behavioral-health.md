# Tracking Lead ROI in Behavioral Health: From Source to Admission

- **Slug:** `lead-roi-strategies-behavioral-health`
- **URL:** `/providers/resources/lead-roi-strategies-behavioral-health`
- **Category:** revenue
- **Old title:** Lead ROI Strategies for Behavioral Health Organizations
- **Old description:** How to measure, track, and improve the return on every dollar spent acquiring patients. Includes benchmarks by channel.
- **Proposed title:** Tracking Lead ROI in Behavioral Health: From Source to Admission
- **Proposed meta description:** How a behavioral health organization can tag every inquiry by source, follow it to admission, calculate return by channel, and keep the tracking stack within HIPAA, Part 2 and EKRA.
- **Status:** Draft for owner review. Not live. The old article's "benchmarks by channel" and its "23% of treatment centers" figure had no source and are removed.

## Overlapping /provider-guides/ pages

- `/provider-guides/rehab-marketing-attribution-guide`: the case for attribution and spend allocation.
- `/provider-guides/rehab-call-tracking-analytics`: why call tracking matters, with unsourced figures.
- `/provider-guides/rehab-kpi-dashboard-guide` and `/provider-guides/rehab-center-kpi-dashboard-metrics`: which KPIs to put on a dashboard.
- `/provider-guides/rehab-crm-patient-management`: CRM selection and follow-up.
- `/provider-guides/exclusive-vs-shared-leads`, `/provider-guides/rehab-lead-generation-paid-vs-organic` and `/provider-guides/call-centers-vs-directories-for-rehab-leads`: comparisons of lead sources.
- `/provider-guides/behavioral-health-lead-generation`: lead generation overview.

**What this guide does differently:** it is the data procedure. It covers the funnel definitions, the source-capture script and data dictionary, how to keep call tracking, CRM and ad platforms out of PHI trouble, reason codes for leads that don't admit, a worked return calculation, and the vendor and staff-pay rules that keep "lead ROI" from turning into patient brokering. For the cost-per-admission formula itself, see the companion guide `cost-per-admission-breakdown`.

## Body

### Step 1: Agree on definitions before you count anything

Most ROI arguments are really arguments about definitions. Write one page that everyone, including marketing, admissions and finance, signs off on.

| Stage | Definition (example wording) |
|---|---|
| Inquiry | A first contact about a specific prospective patient by phone, form, chat or email. Several calls about the same person within 30 days count as one inquiry. |
| Qualified inquiry | Screened by admissions and possibly appropriate for a level of care you offer. |
| Assessment completed | A clinical assessment or level-of-care determination was done. |
| Admission | The patient arrived and was formally admitted. |
| Retained admission | The patient was still in care after a set period, for example 72 hours. |

Choose your own windows and thresholds, write them down, and don't change them mid-year without restating past months.

### Step 2: Capture the source on every inquiry

Use two fields on every inquiry record. Neither is enough on its own.

- **System source:** what your tools recorded, such as the tracking phone number dialed, the UTM parameters on a form, or the referring page.
- **Self-reported source:** what the caller says.

**Admissions script (example):**

> "So I can make sure people can find us, how did you hear about [Facility Name]?"

If they say "Google", follow up: "Was that a search result, a map listing, an ad, or a website you found through Google?" Record the answer from a fixed pick-list, not free text.

**Source data dictionary (example pick-list):**

- Search, organic
- Search, paid ad
- Google Business Profile
- Directory listing (name each one)
- Professional referral: hospital, physician, therapist, court, EAP, other program
- Alumni or family of alumni
- Social media, organic
- Social media, paid ad
- Event or community presentation
- Returning patient
- Other (requires a note)
- Unknown

**Conflict rule.** When the two sources disagree, decide in advance which wins for reporting, for example self-reported for professional referrals and system source for paid channels. Keep both values so you can recheck later.

### Step 3: Keep the tracking stack compliant

Lead tracking touches PHI at almost every step. Check each tool.

- **Call tracking.** A vendor that records calls, transcribes them or stores caller numbers with call details is handling PHI and needs a business associate agreement **[Reviewer: verify against 45 CFR 164.502(e) and 164.504(e)]**. Where 42 CFR Part 2 applies, check with counsel whether the vendor also needs a qualified service organization agreement **[Reviewer: verify against 42 CFR 2.11 and 2.12(c)(4)]**.
- **Call recording consent.** Some states require every party's consent to record a call **[Reviewer: verify against state wiretap statutes, for example Cal. Penal Code § 632]**. Use a recorded notice on every line.
- **CRM.** Must have a BAA, role-based access and an audit log.
- **Website tracking.** HHS OCR guidance warns that tracking technologies sending visitor data to third parties can disclose PHI, especially on pages for scheduling, symptom entry or logged-in users **[Reviewer: verify against HHS OCR, "Use of Online Tracking Technologies by HIPAA Covered Entities and Business Associates", December 2022, updated March 2024]**. Part of that guidance was vacated by a federal court in 2024 **[Reviewer: verify against American Hospital Association v. Becerra, N.D. Tex., June 20, 2024]**. Stay conservative: no third-party ad pixels on admission forms or condition pages unless the vendor signs a BAA.
- **Ad platforms.** Do not upload admitted-patient lists, "offline conversions" or hashed emails of inquirers to ad platforms. Hashing does not make the data non-identifiable for this purpose. If a vendor will not sign a BAA, it should not receive patient-level data.
- **Analytics.** Check whether your analytics vendor will sign a BAA. If not, configure it so it never receives PHI.

You can still measure paid channels. Use tracking numbers and UTMs to connect inquiries to channels inside your own BAA-covered CRM, then report totals by channel.

### Step 4: Record why inquiries don't admit

Return depends on lead quality as much as volume. Add a required "outcome reason" field when an inquiry closes without admission.

**Reason codes (example list):**

- Not reached after the set number of attempts
- Needs a level of care we don't offer
- Clinical exclusion
- Out of network or benefits not payable
- Chose another program
- Family or patient decided against treatment for now
- Not a prospective patient (job seeker, vendor, wrong number)
- Duplicate

Review reasons by source every month. A channel that sends many "not a prospective patient" calls is costing admissions staff time even if its cost per inquiry looks low. When you can't serve someone, refer them to appropriate care, for example through FindTreatment.gov **[Reviewer: verify against SAMHSA, FindTreatment.gov]**.

### Step 5: Calculate return by channel

Use net revenue you expect to collect, not billed charges. Finance should supply an average expected collection per admission for each level of care and payer group, updated quarterly.

**Formulas:**

- Channel cost = everything you paid for the channel in the period, including media, fees, software and the staff time spent on it.
- Contribution per admission = expected net collections − direct cost of care for that admission.
- Channel return = (admissions × contribution per admission − channel cost) ÷ channel cost.

**Example: all figures in this table are invented for illustration.**

| Channel | Channel cost (90 days) | Inquiries | Admissions | Expected contribution per admission | Total contribution | Return |
|---|---|---|---|---|---|---|
| Paid search | $45,000 | 300 | 15 | $6,000 | $90,000 | ($90,000 − $45,000) ÷ $45,000 = 1.0 |
| Professional outreach (staff and travel) | $30,000 | 60 | 12 | $6,000 | $72,000 | ($72,000 − $30,000) ÷ $30,000 = 1.4 |
| Community events (staff time, materials) | $4,000 | 25 | 2 | $6,000 | $12,000 | ($12,000 − $4,000) ÷ $4,000 = 2.0 |

How to read the example: community events have the highest ratio but only two admissions, so one admission more or less swings the ratio a lot. Paid search produced the most admissions. Cutting it would lose volume that the other channels cannot replace soon. Ratios guide decisions; they don't make them.

### Step 6: Handle time lag with cohorts

An inquiry in March may admit in April. Assign each admission to the month of its first inquiry, and report each month's inquiry group (cohort) again after 30 and 60 days. Otherwise a channel's spend lands in one month and its admissions in the next, and both months look wrong.

### Step 7: Make decisions with rules, not reactions

Agree on rules before you look at the numbers:

- **Minimum volume.** Don't judge a channel on fewer admissions than an agreed minimum, for example 10 in the period. Below that, extend the window.
- **Fix conversion first.** If a channel's inquiries are being lost to slow callbacks or benefits checks, fix the process before cutting the channel.
- **Look at reason codes.** A low-return channel sending the wrong population needs targeting changes, not just a smaller budget.
- **One change at a time.** Change one channel's spend per period so you can see the effect.

**Monthly review agenda:**

1. Inquiries, qualified inquiries and admissions by source (cohort view).
2. Top three non-admission reasons by source.
3. Return by channel for the last full quarter.
4. Data quality: share of inquiries with "Unknown" source, and duplicates found.
5. Decisions and owners.

### Step 8: Vendor contracts and staff pay

How you pay for leads is a compliance question, not just a pricing one.

- **Per-click and flat-fee advertising** is the most common model. Still check that the vendor's ads are lawful and, for Google and Meta addiction treatment ads, that the advertiser holds LegitScript certification **[Reviewer: verify against Google Ads "Healthcare and medicines" policy and Meta's addiction treatment ad policy]**.
- **Per-lead, per-call and per-admission pricing** from marketers or call centers can look like payment for referrals. Paying per admission or per patient is the highest-risk model under EKRA, the Anti-Kickback Statute and state patient-brokering laws **[Reviewer: verify against 18 U.S.C. § 220; 42 U.S.C. § 1320a-7b(b); Fla. Stat. § 817.505]**. Have counsel review any such contract before signing.
- **Ask every lead vendor in writing:** where callers come from, what callers are told, whether the vendor names your facility, whether it routes the same caller to several facilities, and whether it will sign a BAA.
- **Staff compensation.** Do not pay admissions, outreach or marketing staff bonuses that vary with the number of patients admitted or referred. EKRA's employee exception does not cover that pay **[Reviewer: verify against 18 U.S.C. § 220(b)(2)]**. Base incentives, if any, on measures such as response time, documentation quality and patient experience, and have counsel approve the plan.

Directories differ in pricing. Facilities can list on RehabLookup for free and can claim and update their listing. A free listing still has a cost in staff time, so include that time in the channel cost.

### Monthly checklist

- [ ] Every closed inquiry has a source and an outcome reason.
- [ ] "Unknown" source rate reviewed and coached.
- [ ] Cohorts from 30 and 60 days ago updated.
- [ ] BAAs current for call tracking, CRM and any analytics with PHI access.
- [ ] No patient-level data sent to ad platforms.
- [ ] Any new vendor or incentive plan reviewed by counsel.

## Key takeaways

- Write down funnel definitions and keep them stable.
- Capture both the system source and the self-reported source on every inquiry.
- Keep call tracking, CRM and analytics under BAAs, and never send patient-level data to ad platforms.
- Record why inquiries don't admit. Lead quality changes return as much as volume does.
- Use expected net collections and cohorts to calculate return, and set decision rules in advance.
- Avoid per-admission vendor pricing and per-admission staff bonuses. Both create EKRA and patient-brokering risk.

## Sources

- HIPAA Privacy Rule, 45 CFR Parts 160 and 164; business associates, 45 CFR 164.502(e) and 164.504(e).
- HHS OCR, "Use of Online Tracking Technologies by HIPAA Covered Entities and Business Associates" (December 2022, updated March 2024).
- American Hospital Association v. Becerra, N.D. Tex. (June 20, 2024).
- 42 CFR Part 2, §§ 2.11 and 2.12.
- California Penal Code § 632 (example of an all-party consent recording law).
- EKRA, 18 U.S.C. § 220; Anti-Kickback Statute, 42 U.S.C. § 1320a-7b(b); Florida Patient Brokering Act, Fla. Stat. § 817.505.
- Google Ads Help, "Healthcare and medicines" policy; Meta advertising standards on addiction treatment; LegitScript certification.
- SAMHSA, FindTreatment.gov.

## Review notes

1. Confirm BAA requirements for call tracking, CRM and analytics vendors (45 CFR 164.502(e), 164.504(e)).
2. Confirm whether a qualified service organization agreement is needed for call tracking vendors under 42 CFR 2.11 and 2.12(c)(4) after the 2024 Part 2 rule.
3. Confirm the example all-party consent statute (Cal. Penal Code § 632) and decide whether to list other states.
4. Confirm the HHS OCR tracking bulletin dates and the scope of the AHA v. Becerra ruling.
5. Confirm the position that hashed identifiers sent to ad platforms remain PHI; cite OCR's bulletin language if it addresses this.
6. Confirm Google and Meta require LegitScript certification for addiction treatment advertisers.
7. Confirm the risk characterization of per-lead, per-call and per-admission pricing under 18 U.S.C. § 220, 42 U.S.C. § 1320a-7b(b) and Fla. Stat. § 817.505.
8. Confirm EKRA's employee exception at 18 U.S.C. § 220(b)(2).
9. The return example is invented and labelled. Confirm the label is kept on publication.
