# How to Measure and Improve Your Admissions Response Time

**Status:** Draft for owner review. Not live.

## Page details

* **Slug:** `response-time-impact-on-admissions`
* **URL:** `/providers/resources/response-time-impact-on-admissions`
* **Old title:** "Response Time Impact on Admissions: The Data You Need to See"
* **Old description (replaced):** "Original research on how response time correlates with conversion rates across 200+ treatment facilities."
* **Proposed title:** How to Measure and Improve Your Admissions Response Time
* **Proposed meta description:** Define, measure and improve how fast your admissions team answers calls, forms and voicemails, using your own phone and CRM data, not borrowed benchmarks.
* **Audience:** Admissions directors, intake supervisors, owners and operators.
* **Old claims removed:** the "original research across 200+ treatment facilities" in the old description; the conversion rate bands by response time (15–25%, 5–10%, 2–5%, <2%); "8–10x higher conversion"; "the first facility to respond wins 78% of the time"; "families contact 3–5 facilities". No primary study backing any of these could be found, so all of them were removed.

## Overlapping /provider-guides/ pages

* `/provider-guides/rehab-admissions-growth`: a speed-to-lead section with response-time claims, as part of a growth pitch.
* `/provider-guides/rehab-admissions-team-training`: a "5-minute response standard" section.
* `/provider-guides/rehab-call-tracking-analytics`: call tracking for marketing attribution and ROI.
* `/provider-guides/rehab-conversion-rate-optimization`: website conversion.

**What this guide does differently:** it makes no claim about what response time "should" be across the industry. It shows a team how to define its own clocks, pull the timestamps, report them properly, find the gaps and test fixes, within the TCPA rules for follow-up.

---

## Body

### Why this guide has no industry benchmark

The figures that circulate about response time and admissions usually come from vendors or from studies in other industries. We could not trace any of them to a published study of addiction treatment admissions. So this guide does not give a target number. Your own data will tell you more: how fast you respond now, where the delays are, and whether faster responses lead to more admissions for your program.

### Define the clocks

"Response time" means several different things. Define each clock with a start event and a stop event, and write the definitions down so they do not change from month to month.

| Metric | Clock starts | Clock stops |
|---|---|---|
| Speed to answer | Inbound call reaches the admissions queue | A person answers |
| Abandoned calls | Call reaches the queue | Caller hangs up before a person answers |
| Missed-call callback | Abandoned call or voicemail is logged | First outbound call by a person |
| Web form response | Form is submitted | First two-way contact (call connected or reply received) |
| Time to VOB | Consent received | VOB documented |
| Time to determination | Screening complete | Level of care documented |
| Inquiry to admission | First inquiry | Patient admitted |

Use "two-way contact" as the stop for forms, not "first attempt". An unanswered dial is an attempt, not a response.

### Where the data lives

* **Phone system call detail records:** the time each call arrived, was answered and ended, which queue it went to, which agent took it, and abandons.
* **CRM or EHR:** when the inquiry was created, stage changes, the outcome of each call attempt, and when the patient was admitted.
* **Web form or chat tool:** submission time.
* **Call tracking:** the source of the call, if you use tracking numbers. For example, your website, a referral partner or a directory listing such as RehabLookup.

Before you trust a report, check that the systems agree on the time zone and that their clocks are synchronized. Pick 10 inquiries and trace each one through every system by hand.

### Report the median and the 90th percentile, not the average

A few very slow responses make an average look worse than most callers' experience. A few instant ones can hide a long tail. Report two numbers:

* the **median**: half of responses were faster than this;
* the **90th percentile**: 9 in 10 were faster than this.

> **Example (fictional):** Ten web forms last Saturday were answered in 2, 3, 3, 4, 5, 6, 8, 40, 95 and 180 minutes. The average is about 35 minutes. The median is 5.5 minutes. The 90th percentile is about 95 minutes (nearest-rank method, which picks the 9th of the 10 sorted values). The median says the team usually responds fast. The 90th percentile says that one in ten families waited well over an hour, so look there.

### Segment the numbers

The overall figure hides the problem. Break each metric down by:

* hour of day and day of week, which usually shows a staffing gap;
* channel: phone, form, chat, referral fax or email;
* the source of the inquiry;
* the staff member or shift, used for coaching, not ranking.

### A one-page weekly report

Keep the report short enough to be read in the Monday meeting. One page, the same layout every week:

* **Volume:** inquiries by channel, compared with last week and with the same week last month.
* **Speed to answer and abandoned calls:** the median and the 90th percentile, staffed hours and after hours shown separately.
* **Missed-call callback and web form response:** the median and the 90th percentile.
* **Stage times:** consent to VOB documented, and screening to determination.
* **Exceptions:** every inquiry that waited longer than your own standard, with a single line on why.
* **Downstream:** the share of inquiries that reached screening, and the share admitted, by channel.

The exceptions list matters most. It shows real calls, which makes the problem concrete for the team.

> **Example exception line (fictional):** "Form submitted Sat 9:14 p.m., first contact Sun 10:40 a.m. On-call phone was not forwarded after shift change. Fix: forwarding added to the shift-change checklist."

### Find the gap: arrivals compared with staffing

Plot inquiries by hour across a typical week. Next to it, plot the number of staff free to take them.

> **Example (fictional):** Between 6 p.m. and 10 p.m. on weekdays, the program receives about a quarter of its weekly inquiries but has one counselor, who is also covering the residential floor. The abandon rate in that window is three times the daytime rate, and the median missed-call callback is 70 minutes. The fix is staffing or routing for that window, not a team-wide reminder to "be faster".

### Fixes, matched to causes

| What the data shows | Likely fix |
|---|---|
| Calls abandoned while a counselor is on another call | Overflow routing to a second trained person; a callback option in the queue |
| Voicemails returned slowly | Voicemails go to a shared queue with an alert, not to one person's mailbox |
| Forms answered slowly | Forms open a task in the CRM and alert the person on duty; nobody has to check an inbox |
| After-hours gap | A documented on-call rotation, or a trained answering service with a warm transfer for urgent calls |
| Fast first response, slow VOB | See `insurance-verification-speed-up-admissions`; run VOB at the same time as the clinical screen |
| Fast everything, few admissions | Response time is not the main problem; review call quality and fit |

### Follow-up that respects the TCPA

Faster follow-up often means more texts and calls, so it has to follow the rules:

* Get the caller's permission before you send automated texts or prerecorded calls to a mobile number, and record how you got it **[Reviewer: verify against 47 U.S.C. § 227(b) and 47 CFR 64.1200(a)]**. FCC rules treat text messages as calls for these purposes **[Reviewer: verify against the FCC's TCPA orders on text messages]**.
* Honor opt-outs made by any reasonable means, such as "stop" or "don't text me", promptly and in every system **[Reviewer: verify against the FCC's 2024 revocation-of-consent order, 47 CFR 64.1200(a)(10), and its effective dates]**.
* Do not make telephone solicitations before 8 a.m. or after 9 p.m. in the recipient's local time **[Reviewer: verify against 47 CFR 64.1200(c)(1)]**.
* Keep message content free of clinical detail. A text can be read by someone else. Part 2 and HIPAA still apply **[Reviewer: verify against 42 CFR Part 2 and 45 CFR 164.530(c) (safeguards)]**.
* Set a stop rule.

  > **Example:** Three attempts over five days, then a final message offering the direct line.

### Test whether a change worked

1. Write down the change, and the date it took effect.
2. Compare the same metric over matched periods before and after the change, for example four weeks each, avoiding holidays.
3. Look at what happened next, not just at speed: did the share of inquiries reaching screening and admission change?
4. Note anything else that changed at the same time, such as a new ad campaign, a payer contract or a new staff member.

> **Example (fictional):** After adding overflow routing for weekday evenings, the median missed-call callback in that window fell from 70 to 12 minutes over four weeks. Inquiries from that window reaching the screening stage rose from 52% to 61%. Over the same period a new referral partner started sending calls, so the team keeps watching for another month before saying the routing change caused the rise.

### Speed must not crowd out safety

A fast response that skips the safety screen, makes a promise intake cannot keep, or rushes a family is worse than a slower, careful call. Measure speed alongside quality checks: a documented safety screen, consent captured and next-step times met. Never reward speed alone.

---

## Key takeaways

* Do not rely on borrowed response-time statistics. Measure your own.
* Define each clock with a start and stop event, and use "two-way contact" as the stop for forms.
* Report the median and the 90th percentile, broken down by hour, day, channel and source.
* Match fixes to causes: overflow routing, shared voicemail queues, CRM task alerts and an on-call rotation.
* Follow-up texts and calls need recorded consent, prompt opt-out handling and quiet hours, and they must not carry clinical detail.

## Sources

* Telephone Consumer Protection Act, 47 U.S.C. § 227; FCC rules, 47 CFR 64.1200.
* FCC orders on revocation of consent (2024) and on text messages under the TCPA.
* 42 CFR Part 2; HIPAA Privacy Rule safeguards, 45 CFR 164.530(c).

## Review notes

1. TCPA consent: confirm the consent needed for automated or prerecorded calls and texts to mobile numbers, and whether any healthcare provision applies to admissions follow-up.
2. TCPA and texts: confirm the FCC position that texts are "calls".
3. TCPA revocation: confirm the 2024 order, the "any reasonable means" standard, the deadline to honor opt-outs and the effective dates.
4. Quiet hours: confirm 47 CFR 64.1200(c)(1) and whether it applies to these messages. Check for stricter state laws (for example Florida's and Oklahoma's telephone solicitation acts).
5. Privacy in text content: confirm the HIPAA safeguards citation, and how Part 2 applies to text messages.
6. The removed industry statistics should not come back without a named primary source.
7. All numbers in the examples (minutes, percentages, attempt counts, periods) are made up. Make sure each one keeps its "Example" label. The percentile example uses nearest-rank: P90 of 10 values is the 9th value, which is 95.
