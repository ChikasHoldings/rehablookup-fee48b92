# How to Assess Treatment Demand in Your Area from Public Data

**Status:** Draft for owner review. Not live.

## Page details

* **Slug:** `treatment-demand-patterns-by-region`
* **URL:** `/providers/resources/treatment-demand-patterns-by-region`
* **Old title:** "Treatment Demand Patterns by Region: Where the Growth Is"
* **Old description (replaced):** "Data-driven analysis of treatment demand across US regions. Identify underserved markets and growth opportunities." The old body named "high-demand" regions and gave a rural county figure with no source. Both are removed. The guide no longer claims to say where growth is; it shows the operator how to find out for their own area.
* **Proposed title:** How to Assess Treatment Demand in Your Area from Public Data
* **Proposed meta description:** A step-by-step method for estimating addiction treatment demand in a service area: define the area, pull federal and state data, read payer mix and Medicaid status, map existing supply, and compare demand to supply.

## Overlapping /provider-guides/ pages

* `/provider-guides/rehab-market-analysis-new-location`: a marketing page on choosing a location, with thresholds such as beds per 100,000 that have no named source.
* `/provider-guides/rehab-medicaid-expansion-strategy`: the case for accepting Medicaid.
* `/provider-guides/rehab-competitor-analysis-framework`: competitor positioning.
* `/provider-guides/multi-location-rehab-growth`: growing to more sites.
* The state and county landing pages under `/provider-guides/` (for example the county and city provider pages): local marketing pages.

**What this guide does differently:** the location page tells the operator what a good market looks like. This guide gives the working method: which tables to pull, how to turn them into a demand estimate for a defined service area, how to set it against supply, and how to avoid the usual errors. It names no region as high or low demand. For competitor detail within the market, it points to the companion guide `behavioral-health-market-analysis`.

## Body

### What "demand" means here

Demand for treatment is not one number. For planning, separate three things:

* **Need:** people in the area with a substance use disorder.
* **Unmet need:** people with a disorder who did not receive treatment.
* **Effective demand:** people who will seek treatment and can be served, given their insurance, their location and the level of care they need.

Public data gives you good estimates of the first two at state level and rougher ones locally. Effective demand you build up yourself from payer mix, referral sources and your own inquiry data. Keep the three apart in your write-up so nobody reads unmet need as patients waiting at your door.

### Step 1: Define the service area

Pick the counties or ZIP codes your patients realistically come from. For outpatient services this is usually a drive-time area. For residential care it may be a whole state or several. If you already operate, map the home ZIP codes of the last 12 months of admissions and draw the area that covers most of them. Use de-identified, aggregated data for this, and keep it inside your organisation **[Reviewer: verify that internal use of admissions data for operations planning fits HIPAA health care operations, 45 CFR 164.501 and 164.506, and any 42 CFR Part 2 limits]**.

*Example: an IOP finds that most of its admissions over the past year came from three counties within a 40-minute drive. That three-county area is its service area.* The figures are made up.

### Step 2: Estimate need and unmet need

**NSDUH state and substate estimates.** SAMHSA's National Survey on Drug Use and Health publishes state estimates of substance use disorder and of people who needed but did not receive treatment, and in some releases estimates for substate regions **[Reviewer: verify current availability and region definitions of NSDUH substate estimates]**. Find the substate region that contains your counties. If none is available, use the state rate.

To get a rough local count, apply the rate to your area's population from the U.S. Census Bureau's population estimates or the American Community Survey.

*Example: if the state estimate (made-up figure) is that 8% of people aged 12 and older had a substance use disorder in the past year, and the service area has 300,000 residents in that age group, the rough estimate is 24,000 people with a disorder.* This is a planning estimate, not a count. It assumes the area matches the state average, which it may not.

**Limits:** NSDUH does not survey people in jails, prisons, most institutions, or people experiencing homelessness who are not in shelters **[Reviewer: verify against NSDUH methodology]**. Note the undercount in any area with a large jail or shelter population.

### Step 3: Adjust for local severity signals

Rates applied from the state level hide local variation. Use local signals to judge whether your area is likely above or below the state average.

* **Overdose deaths.** CDC WONDER provides final county-level mortality data. Counts below a threshold are suppressed for privacy, so small counties often show nothing **[Reviewer: verify the CDC WONDER suppression threshold]**. Pool several years if you need to. CDC's NCHS provisional counts give more recent state-level figures **[Reviewer: verify the geographic levels available in the VSRR provisional counts]**.
* **Emergency department visits for overdose.** Many states publish these on their health department dashboard, and CDC publishes surveillance data for participating states **[Reviewer: verify the CDC DOSE programme and the states covered]**.
* **State agency data.** Your state's single state agency for substance use services, often within the health or human services department, usually publishes admissions, waiting-list or capacity data. Some states also publish prescription drug monitoring programme summaries **[Reviewer: verify for the states the site targets]**.
* **Publicly funded admissions.** SAMHSA's Treatment Episode Data Set (TEDS) shows admissions by primary substance and referral source in the state's publicly funded system **[Reviewer: verify TEDS coverage and geography]**. It counts admissions, not people.

Write the signal down as "higher than the state average", "about the same" or "lower", with the data behind it. Do not convert it into a precise multiplier unless you have a defensible method.

### Step 4: Read the payer mix

Who pays decides which demand you can serve.

* **Medicaid expansion status.** Whether your state has adopted the Affordable Care Act Medicaid expansion changes how many low-income adults have coverage for treatment **[Reviewer: verify each state's status against CMS or the state Medicaid agency; status can change]**. In expansion states, Medicaid is often a large share of adult treatment demand.
* **Insurance coverage by county.** The Census Bureau's American Community Survey publishes health insurance coverage by type for counties **[Reviewer: verify the ACS table, for example S2701, and the five-year estimate for small counties]**. Note the share uninsured, on Medicaid, on Medicare, and privately insured.
* **Medicaid managed care plans.** In many states Medicaid is delivered through managed care organisations, each with its own network. List which plans operate in your counties; being in-network with the state but not the plans can leave you out **[Reviewer: verify for the target states]**.
* **Commercial payers.** List the major employers and the commercial plans common in the area. The state insurance department may publish market share data **[Reviewer: verify availability by state]**.
* **Other public payers.** TRICARE and VA community care for military and veteran populations, and state block-grant funding for uninsured patients.

*Example: in the made-up three-county area, the ACS shows a large Medicaid share and a modest commercial share. The IOP is in-network with two of the four Medicaid managed care plans. Its addressable demand is smaller than the NSDUH estimate suggests until it joins the other two.*

### Step 5: Map existing supply

Demand only matters relative to what is already there.

* **FindTreatment.gov**, SAMHSA's locator, lists facilities by location, level of care, medications offered and payment accepted, drawing on SAMHSA's facility survey **[Reviewer: verify the data source behind FindTreatment.gov]**.
* **SAMHSA's Opioid Treatment Program directory** lists programmes that dispense methadone **[Reviewer: verify the directory is still published under that name]**.
* **State licensing lookups** list every licensed facility, including some that are not in federal directories.
* **Private directories**, including RehabLookup listings, show how facilities present themselves to families. Listing content is supplied by facilities or compiled from public sources and may be out of date, so confirm key facts with the state license lookup.

Record each facility's location, levels of care and payers in a spreadsheet. The companion guide `behavioral-health-market-analysis` has a full worksheet.

### Step 6: Compare demand with supply

Now set the two side by side for each level of care and payer type.

| Level of care | Estimated need (from Step 2) | Local signal (Step 3) | Main payers (Step 4) | Facilities in area (Step 5) | Facilities accepting Medicaid |
|---|---|---|---|---|---|
| Withdrawal management | | | | | |
| Residential | | | | | |
| PHP / IOP | | | | | |
| Outpatient MOUD | | | | | |

*Example: the made-up area has an estimated need in the tens of thousands, higher-than-state overdose signals, a large Medicaid share, five IOPs of which two accept Medicaid, and no withdrawal management within the area.* That points to two questions worth testing: Medicaid IOP capacity, and the lack of local withdrawal management. It does not prove there are patients for either.

### Step 7: Test with people, not just tables

Before investing, check the picture with the people who refer and treat patients: emergency departments, primary care, courts and probation, crisis services, and the state agency. Ask where they struggle to place patients and why.

Keep these conversations clean. Do not offer referral sources anything of value in exchange for referrals, and do not agree to pay per referral. Payments tied to referrals to treatment facilities can violate the Eliminating Kickbacks in Recovery Act regardless of payer, the federal Anti-Kickback Statute where federal programmes pay, and state patient-brokering laws **[Reviewer: verify against 18 U.S.C. § 220, 42 U.S.C. § 1320a-7b(b) and the relevant state statutes]**.

Also check your own data: inquiries you turned away, by reason. Calls you could not serve because of payer or level of care are direct evidence of effective demand.

### Common errors

* **Treating unmet need as a patient pipeline.** Many people with a disorder do not seek treatment in a given year.
* **Ignoring the payer.** Demand you are not in-network for is not demand you can serve.
* **Mixing data years.** Label each source with its data year.
* **Over-precise local estimates.** State rates applied to counties are rough. Present them as ranges.
* **Counting supply without capacity.** A facility listing does not say how many open slots it has or how long the wait is.

## Key takeaways

* Separate need, unmet need and effective demand.
* Define your service area from your own admissions or drive times, then apply NSDUH rates to Census population for a rough count.
* Adjust with local signals: CDC overdose data, state dashboards and TEDS.
* Payer mix, including Medicaid expansion status and managed care networks, decides how much of the demand you can serve.
* Map supply from FindTreatment.gov, state licensing lookups and directories, then compare by level of care and payer.
* Test the result with referral sources, and keep those conversations clear of anything tied to referrals.

## Sources

* SAMHSA, National Survey on Drug Use and Health: state and substate estimates.
* SAMHSA, Treatment Episode Data Set (TEDS).
* SAMHSA, FindTreatment.gov and the Opioid Treatment Program directory; National Substance Use and Mental Health Services Survey.
* CDC WONDER mortality data; CDC NCHS Vital Statistics Rapid Release provisional drug overdose death counts; CDC overdose surveillance dashboards.
* U.S. Census Bureau population estimates and American Community Survey health insurance tables.
* Centers for Medicare & Medicaid Services and state Medicaid agencies, Medicaid expansion status.
* HIPAA Privacy Rule, 45 CFR 164.501 and 164.506; 42 CFR Part 2.
* Eliminating Kickbacks in Recovery Act, 18 U.S.C. § 220; federal Anti-Kickback Statute, 42 U.S.C. § 1320a-7b(b); state patient-brokering laws.

## Review notes

1. Use of internal admissions data for planning: confirm it fits HIPAA health care operations and Part 2.
2. NSDUH: confirm current substate estimates and region definitions, and the exclusions from the survey population.
3. CDC: confirm the CDC WONDER suppression threshold, the geography of VSRR provisional counts, and the DOSE programme and participating states.
4. State agency and PDMP data: confirm what the target states publish.
5. TEDS: confirm coverage and geography.
6. Medicaid expansion: confirm each state's status at publication, against CMS or the state Medicaid agency.
7. ACS: confirm the table number and advise five-year estimates for small counties.
8. Medicaid managed care and state insurance department market share data: confirm by state.
9. FindTreatment.gov data source and the OTP directory name.
10. EKRA, AKS and state patient-brokering citations for referral conversations.
11. Every "Example:" figure is made up and labelled as such.
