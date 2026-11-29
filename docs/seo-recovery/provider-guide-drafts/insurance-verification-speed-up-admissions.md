# Insurance Verification for Treatment Admissions: A Step-by-Step Workflow

**Status:** Draft for owner review. Not live.

## Page details

* **Slug:** `insurance-verification-speed-up-admissions`
* **URL:** `/providers/resources/insurance-verification-speed-up-admissions`
* **Old title:** "Insurance Verification: How to Speed Up Admissions and Reduce Denials"
* **Old description (replaced):** "Slow VOB kills 30% of admissions. Streamline insurance verification to admit patients within hours, not days."
* **Proposed title:** Insurance Verification for Treatment Admissions: A Step-by-Step Workflow
* **Proposed meta description:** A working VOB process for treatment center admissions: eligibility checks, prior authorization, level-of-care reviews and how to document every payer call.
* **Audience:** Admissions directors, intake and VOB staff, utilization review staff.
* **Old claims removed:** "Slow VOB kills 30% of admissions", "every hour of delay reduces conversion probability by 15%", "65% of denials are preventable", "50-60% of behavioral health denials are overturned on appeal". None had a source.

## Overlapping /provider-guides/ pages

* `/provider-guides/rehab-insurance-verification`: why VOB matters, contracting strategy, and a RehabLookup pitch.
* `/provider-guides/rehab-prior-authorization-optimization`: the case for faster authorizations, at a marketing level.
* `/provider-guides/rehab-utilization-review-optimization`: utilization review as a revenue topic.
* `/provider-guides/rehab-insurance-denial-management` and `/provider-guides/rehab-claim-denial-management`: denials after the claim is billed.

**What this guide does differently:** it is the desk procedure. It covers what to collect, who to call, which questions to ask for each level of care, how to write up the call, how to put together a level-of-care review, and what to do when a payer says no before admission. It does not cover contracting, billing or claim denials.

---

## Body

### What verification has to answer

A verification of benefits (VOB) is finished when your team can answer four questions in writing:

1. Is the coverage active today, and who manages the behavioral health benefit?
2. What does the plan pay for the level of care you are proposing, in network or out of network?
3. What has to happen before admission: prior authorization, a notification, a referral?
4. What will the patient probably owe, and when?

If any of the four is still open, the VOB is not finished, however fast it was.

### Step 1: Collect the right information once

Get these on the first call, then do not ask again:

* The patient's full legal name, date of birth and home address.
* The subscriber's name and date of birth, if the patient is not the subscriber.
* The member ID, group number and payer name, plus a photo of the front and back of the card.
* The behavioral health phone number on the back of the card, which is often not the same as the medical number.
* Any second coverage, such as a spouse's plan, Medicare with a supplement, or Medicaid.
* The level of care being considered, from the intake screen.

**Get consent before you contact the payer.** A payer inquiry from a substance use disorder program can show that the person has applied for treatment. Under 42 CFR Part 2, applicants count as patients, and disclosing identifying information to a payer usually needs written consent that meets the Part 2 consent requirements **[Reviewer: verify against 42 CFR 2.11 (definition of "patient") and 2.31 (consent requirements); confirm with counsel whether an eligibility inquiry is a Part 2 disclosure for this facility]**. Many programs send an e-sign consent link during the first call. Since the 2024 Part 2 final rule, a single consent can cover future uses and disclosures for treatment, payment and health care operations **[Reviewer: verify against the HHS 42 CFR Part 2 final rule, 89 Fed. Reg. 12472 (Feb. 16, 2024), and its compliance date]**.

### Step 2: Identify who actually manages the benefit

Work out the plan type before you dial. It changes who decides on coverage, which rules apply and where an appeal goes.

* **Fully insured commercial plan:** regulated by the state insurance department.
* **Self-funded employer plan:** governed by ERISA. The insurer named on the card may only administer the plan **[Reviewer: verify against 29 U.S.C. § 1144 (ERISA preemption) and the DOL claims rule at 29 CFR 2560.503-1]**.
* **Medicaid fee-for-service or a Medicaid managed care plan:** state rules apply. Check whether your facility's size and type raise the IMD exclusion for adults, and whether your state has an 1115 SUD waiver **[Reviewer: verify against 42 U.S.C. § 1396d(a) (IMD exclusion) and CMS guidance on section 1115 SUD demonstrations]**.
* **Medicare or Medicare Advantage:** check that your facility and your clinicians are enrolled for the service you will bill.
* **Marketplace plan, TRICARE or another public program:** each has its own provider requirements.

Many commercial plans carve out behavioral health to a separate company. If you call the medical number, you can get a wrong "no prior authorization required".

### Step 3: Run the electronic check, then call

Start with an electronic eligibility check: an X12 270/271 transaction, through your clearinghouse or the payer portal **[Reviewer: verify against 45 CFR 162.1201–162.1203 (eligibility standard)]**. It confirms that coverage is active and often gives general deductible and out-of-pocket figures. It often does not tell you how the plan covers a specific level of care, such as residential treatment or a partial hospitalization program. Call the payer for those details.

On the call, ask:

* Are behavioral health or substance use disorder benefits carved out? If so, to whom?
* Is our facility in network for this plan and this level of care, at this location?
* Does the plan cover detox, residential, PHP, IOP and outpatient? Are any of them excluded?
* What are the deductible, the amount met, the out-of-pocket maximum and the amount met, the coinsurance and any copays, both in network and out of network?
* Is prior authorization or notification required? Through which phone line, portal or fax?
* Which medical necessity criteria does the plan use for this level of care?
* How often is concurrent review done after the first authorization?
* For out-of-network care, what is the payment basis, and what is the timely filing limit?

### Step 4: Document the call

Write up every payer call the same way, in your EHR or CRM rather than on paper. A standard record:

* the date, the time and your name;
* the payer, the phone number dialed and the menu path you used;
* the representative's name and the call reference number;
* each answer, next to the question you asked;
* any statement that the quote "is not a guarantee of payment";
* the outcome: cleared, needs authorization, needs clinical review, or not covered.

> **Example:** Tuesday 10:42 a.m. VOB rep J. Doe called the behavioral health line on the card. Rep: "Sam", ref #A12345. Plan is self-funded, administered by [payer]. In network for residential at our main campus. Deductible $2,000, met $1,450. OOP max $6,000, met $1,900. Coinsurance 20% after deductible. Prior auth required for residential through the BH portal; payer uses ASAM criteria. Concurrent review every 5–7 days. Rep read the standard "not a guarantee" disclaimer. Status: needs auth.

A record like this lets a colleague pick up the file, and it supports a later appeal if what the payer told you turns out to be wrong.

### Step 5: Prior authorization and level-of-care review

When authorization is needed, the request should come from clinical staff, not admissions. Admissions collects the screening data. A clinician puts the request together.

Many payers and state Medicaid programs use the ASAM Criteria, which look at a patient across six dimensions. These include withdrawal and intoxication risk, biomedical conditions, psychiatric and cognitive conditions, and the recovery environment **[Reviewer: verify the dimension names against the ASAM Criteria, 4th edition (2023)]**. Some payers use their own criteria or a licensed commercial set. Ask which one on the VOB call. A request is stronger when it speaks to the criteria the payer will apply. A strong request:

* covers each dimension with specific, dated facts from the screen;
* explains why a lower level of care is not appropriate now;
* lists current medications, including medications for opioid use disorder;
* states the requested start date and number of days or units.

Federal timelines apply to some payers. Under the CMS Interoperability and Prior Authorization final rule, Medicare Advantage, Medicaid, CHIP and federal Marketplace plans must decide on most requests within 72 hours for expedited requests and 7 calendar days for standard ones, starting in 2026 **[Reviewer: verify against CMS-0057-F, 89 Fed. Reg. 8758 (Feb. 8, 2024), including scope and the excluded drug requests]**. Employer plans are not covered by that rule. Note the authorization number, the approved days and the next review date. Then add the review date to the utilization review calendar.

### Step 6: Turn benefits into a patient estimate

Families need a number they can plan around, given with its limits.

> **Example:** Planned 28-day residential stay, in network. Facility's contracted rate (illustrative): $800/day, so $22,400 allowed. The patient has $550 of the deductible left. Then 20% coinsurance on the remaining $21,850, which is $4,370. Total $4,920. Their remaining out-of-pocket maximum is $4,100, so the estimate is **about $4,100**, if the payer authorizes all 28 days.

Say what the estimate depends on, in plain words: "This is an estimate from what the plan told us today. The plan decides how many days it approves, and it reviews that as treatment goes on." For uninsured or self-pay patients, the No Surprises Act requires a good faith estimate within set timeframes **[Reviewer: verify against 45 CFR 149.610 and the timing rules for scheduled services]**.

### When the payer says no before admission

1. Ask for the decision and the reason in writing, and ask which criteria were applied.
2. Offer a peer-to-peer review between your clinician and the payer's reviewer. Before the call, prepare the dimension-by-dimension summary.
3. If the patient's health could be seriously harmed by waiting, ask for an expedited appeal.
4. Explain the external review rights that apply to the plan type **[Reviewer: verify against 45 CFR 147.136 (internal claims, appeals and external review)]**.
5. Consider parity. The Mental Health Parity and Addiction Equity Act generally bars plans from using financial requirements, or treatment limits such as prior authorization and medical necessity rules, that are more restrictive for substance use disorder benefits than for comparable medical and surgical benefits **[Reviewer: verify against 29 U.S.C. § 1185a, 45 CFR 146.136 and 29 CFR 2590.712; confirm the current enforcement status of the 2024 final rule]**. Patients can ask the plan for the medical necessity criteria and the reason for a denial. Complaints go to the Department of Labor for ERISA plans and to the state insurance department for fully insured plans **[Reviewer: verify the complaint routes and note that traditional Medicare is not subject to MHPAEA]**.

Do not promise a family that an appeal will succeed. Tell them what you will file, by when, and when you will call back.

### Speed without shortcuts

Verification is faster when steps run in parallel, not when they are skipped:

* Start the electronic check as soon as consent is signed, while the clinical screen goes on.
* Keep current portal logins, and the behavioral health numbers for your top payers, in one shared, access-controlled list.
* Set your own time standards and measure against them.

> **Example:** Our standard is that the electronic check is done within 15 minutes of consent during staffed hours, and the full VOB is documented within 2 hours.

* Have one trained person on call for VOB after hours, or document the plan for the morning and tell the family exactly when they will hear back.

---

## Key takeaways

* A VOB is complete only when coverage, level-of-care benefits, authorization requirements and the patient's likely cost are all documented.
* Get Part 2-compliant consent before contacting a payer, and identify who manages the behavioral health benefit before you call.
* Use the electronic check for eligibility, then call for level-of-care details. Record the rep's name and the call reference number every time.
* Clinicians write authorization requests that address the payer's criteria, dimension by dimension.
* Give families an estimate with its limits stated, and handle pre-admission denials with a written reason, a peer-to-peer review, an appeal and a parity review.

## Sources

* 42 CFR Part 2 (Confidentiality of Substance Use Disorder Patient Records), including §§ 2.11, 2.31; HHS final rule, 89 Fed. Reg. 12472 (Feb. 16, 2024).
* HIPAA Administrative Simplification standards, 45 CFR Part 162 (X12 270/271 eligibility transactions).
* CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F), 89 Fed. Reg. 8758 (Feb. 8, 2024).
* Mental Health Parity and Addiction Equity Act: 29 U.S.C. § 1185a; 45 CFR 146.136; 29 CFR 2590.712.
* ERISA claims procedure rule, 29 CFR 2560.503-1; ACA internal and external review, 45 CFR 147.136.
* No Surprises Act good faith estimate rule, 45 CFR 149.610.
* Medicaid IMD exclusion, 42 U.S.C. § 1396d(a); CMS guidance on section 1115 SUD demonstrations.
* American Society of Addiction Medicine, *The ASAM Criteria*, 4th edition (2023).

## Review notes

1. Part 2: confirm that "patient" includes applicants (42 CFR 2.11), and whether an eligibility inquiry or a VOB call from this facility counts as a disclosure that needs consent. Confirm the consent elements in § 2.31.
2. Part 2 2024 final rule: confirm the citation, the TPO single-consent provision and the compliance date.
3. ERISA: confirm the self-funded plan description and the preemption citation.
4. Medicaid IMD exclusion and 1115 SUD waivers: confirm the citations and wording.
5. X12 270/271: confirm the 45 CFR 162 section numbers.
6. ASAM Criteria 4th edition: confirm the dimension names and the publication year.
7. CMS-0057-F: confirm the covered payers, the 72-hour and 7-day timeframes, the 2026 start date and the drug exclusion.
8. No Surprises Act GFE: confirm who it applies to and the delivery deadlines.
9. External review: confirm the citation and how it applies to grandfathered plans.
10. MHPAEA: confirm the citations, the NQTL description, the participant's right to criteria and denial reasons, the complaint routes, the Medicare FFS exclusion and the current enforcement status of the 2024 rule.
11. All dollar amounts, day counts and time standards in the examples are made up. Make sure each one keeps its "Example" label.
