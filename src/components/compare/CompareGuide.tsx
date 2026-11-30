import { Link } from "react-router-dom";

/**
 * "How to compare rehab centers": the content of /compare, shown under the
 * comparison tool whether or not facilities are selected (owner 2026-11-30:
 * "fix /compare, comparison ranks better on google"). Before, the page was a
 * 71-word empty tool marked noindex.
 *
 * Facts only, no rankings or statistics: ASAM levels of care, state licensing,
 * Joint Commission and CARF look-ups, FDA-approved medications, federal parity
 * and anti-kickback law, and how RehabLookup's own listings work.
 */

export const COMPARE_FAQS = [
  {
    question: "What is the most important thing to compare between rehab centers?",
    answer:
      "Whether the program offers the level of care you need and treats your specific substance and any mental health condition. A program that is excellent for someone else can be the wrong fit for you. After that, check its state license, whether it is in network with your insurance, and what happens after discharge.",
  },
  {
    question: "How do I check whether a rehab center is licensed or accredited?",
    answer:
      "Licensing is done by each state's substance use agency; most publish a provider look-up or will confirm a license by phone. Accreditation is voluntary: you can search The Joint Commission's Quality Check and CARF International's provider search by name. RehabLookup shows the accreditations a listing reports, so confirm them with the accrediting body.",
  },
  {
    question: "Does a higher price mean better treatment?",
    answer:
      "No. Price reflects setting, amenities and length of stay as much as clinical care. Compare what is included (medical detox, medication, licensed therapists, family sessions, aftercare) and ask each program for a written estimate of what you will pay after insurance.",
  },
  {
    question: "What does \"verified\" mean on RehabLookup?",
    answer:
      "A verified listing has been claimed by the facility: someone who represents it proved that and manages the listing. Unclaimed listings are labelled as unclaimed. Pro and Featured placements are paid and are labelled. None of these labels is a rating of the quality of care.",
  },
  {
    question: "Is it a red flag if a rehab offers free travel or to pay my insurance?",
    answer:
      "Yes. Offering travel, cash, housing or insurance premiums to get you to enrol can be illegal patient brokering under the federal Eliminating Kickbacks in Recovery Act of 2018 and many state laws. Choose a program for its care, not for an incentive.",
  },
];

const CRITERIA: { name: string; look: string; check: string }[] = [
  {
    name: "Level of care",
    look: "The ASAM Criteria levels: outpatient (1), intensive outpatient or partial hospitalization (2), residential (3) and medically managed inpatient (4). Ask which level the program recommends for you and why.",
    check: "The program's clinical assessment; your doctor.",
  },
  {
    name: "Licensing",
    look: "A current license for each level of care it offers, issued by the state substance use agency.",
    check: "Your state agency's provider look-up.",
  },
  {
    name: "Accreditation",
    look: "Voluntary accreditation by The Joint Commission or CARF International.",
    check: "Joint Commission Quality Check; CARF provider search.",
  },
  {
    name: "Medication",
    look: "Whether it offers or continues FDA-approved medications: buprenorphine, methadone and naltrexone for opioid use disorder; naltrexone, acamprosate and disulfiram for alcohol use disorder.",
    check: "Ask directly; some programs do not allow them.",
  },
  {
    name: "Mental health care",
    look: "Treatment for co-occurring depression, anxiety, PTSD or other conditions by licensed clinicians, not only referrals.",
    check: "Ask who provides it and how often.",
  },
  {
    name: "Insurance and cost",
    look: "Whether it is in network for your plan, what needs prior authorization, and a written estimate of your share.",
    check: "Your insurer and the program's admissions team.",
  },
  {
    name: "Aftercare",
    look: "A discharge plan before you leave: outpatient follow-up, medication continuity, recovery support and what to do after a relapse.",
    check: "Ask to see what a typical plan includes.",
  },
  {
    name: "Family involvement",
    look: "Family sessions, education or visiting, if you want the people close to you involved.",
    check: "Ask what is offered and when.",
  },
];

const QUESTIONS = [
  "What level of care do you recommend for me, and how did you decide?",
  "Which licensed clinicians will I see, and how often?",
  "Do you offer or continue medication for opioid or alcohol use disorder?",
  "How do you treat co-occurring mental health conditions?",
  "Are you in network with my insurance, and what will I pay?",
  "How long is a typical stay, and who decides when I am ready to leave?",
  "What does aftercare look like, and do you help arrange it?",
  "How are family members involved?",
];

export function CompareGuide() {
  return (
    <section className="container pb-12 sm:pb-16" aria-labelledby="compare-guide-heading">
      <div className="mx-auto max-w-4xl space-y-12">
        <div>
          <h2 id="compare-guide-heading" className="font-display text-2xl md:text-3xl font-bold text-foreground">
            How to compare rehab centers
          </h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            There is no single best rehab center. The right program is the one that offers the level of care you
            need, treats your substance and any mental health condition, is licensed in its state, works with your
            insurance or a payment you can manage, and plans for your care after you leave. Use the comparison
            above to line up up to four listings, then check each of the points below with the program itself.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">What to compare</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th scope="col" className="p-3 font-semibold text-foreground">What</th>
                  <th scope="col" className="p-3 font-semibold text-foreground">What to look for</th>
                  <th scope="col" className="p-3 font-semibold text-foreground">Where to check</th>
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map((c) => (
                  <tr key={c.name} className="border-t border-border align-top">
                    <th scope="row" className="p-3 text-left font-semibold text-foreground whitespace-nowrap">{c.name}</th>
                    <td className="p-3 text-muted-foreground leading-relaxed">{c.look}</td>
                    <td className="p-3 text-muted-foreground leading-relaxed">{c.check}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Questions to ask every program</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 list-disc pl-5 text-muted-foreground">
            {QUESTIONS.map((q) => (
              <li key={q} className="leading-relaxed">{q}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Warning signs</h2>
          <ul className="mt-4 space-y-2 list-disc pl-5 text-muted-foreground leading-relaxed">
            <li>Offers of free travel, cash, housing or paid insurance premiums to enrol, which can be illegal patient brokering under the federal Eliminating Kickbacks in Recovery Act of 2018.</li>
            <li>Promises of a cure or a guaranteed outcome. Addiction is a chronic condition and good programs plan for ongoing care.</li>
            <li>No clear answer about licensing, staff credentials or what you will pay.</li>
            <li>Pressure to decide on the first call, or a call center that will not tell you which facility you would attend.</li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">How RehabLookup's comparison works</h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            The comparison shows what each listing reports: levels of care, services, accepted insurance,
            accreditations and contact details. Most listings come from SAMHSA's public treatment locator
            (FindTreatment.gov), and facilities can claim their listing to update it. A verified listing is one the
            facility has claimed; unclaimed listings are labelled as unclaimed. Pro and Featured placements are paid
            and labelled, and they do not change what the comparison shows. You contact programs directly; there is
            no referral service in between. See <Link to="/how-we-make-money" className="text-primary hover:underline">how RehabLookup makes money</Link>.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Link to="/locations" className="text-primary hover:underline">Find centers by state</Link>
            <Link to="/treatment-types" className="text-primary hover:underline">Treatment types</Link>
            <Link to="/insurance" className="text-primary hover:underline">Insurance and rehab</Link>
            <Link to="/best-rehab-centers-in-usa" className="text-primary hover:underline">Rehab centers in the USA</Link>
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Frequently asked questions</h2>
          <div className="mt-4 divide-y divide-border rounded-xl border border-border">
            {COMPARE_FAQS.map((f) => (
              <div key={f.question} className="p-4">
                <h3 className="font-semibold text-foreground">{f.question}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          In an emergency call 911. For a mental health or substance use crisis call or text 988. SAMHSA's National
          Helpline, 1-800-662-4357, is free, confidential and open 24 hours a day.
        </p>
      </div>
    </section>
  );
}
