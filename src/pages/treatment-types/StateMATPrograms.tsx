import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Pill } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import NotFound from "@/pages/NotFound";
import { getNearbyStates, getStateBySlug } from "@/data/locationSeoData";
import { StateFacilitiesSection } from "@/components/seo/StateFacilitiesSection";
import { LocationFacts } from "@/components/seo/LocationFacts";
import { useStaticFacilities } from "@/hooks/useStaticFacilities";
import { useFacilityChildData } from "@/hooks/useFacilityChildData";
import { treatmentCenters } from "@/data/treatmentCenters";
import { stateListings } from "@/lib/seo/stateTreatmentListings";
import { computeLocationFacts } from "@/lib/seo/locationFacts";

const TYPE_SLUG = "medication-assisted-treatment";

/** Medications, as SAMHSA describes them. Same on every state page: it is what MAT is, not local content. */
const OUD_MEDICATIONS = [
  {
    name: "Methadone",
    text: "Taken daily. For opioid use disorder it can only be dispensed by a certified opioid treatment program (OTP), so you visit the program to take it, at least at first.",
  },
  {
    name: "Buprenorphine",
    text: "Often combined with naloxone (for example Suboxone). It can be prescribed in a doctor's office or clinic, and since 2023 clinicians no longer need a separate federal waiver to prescribe it.",
  },
  {
    name: "Naltrexone",
    text: "A monthly extended-release injection (Vivitrol) that blocks the effects of opioids. You must be off opioids for a period before the first dose.",
  },
];

const QUESTIONS = [
  "Which medications do you prescribe or dispense: methadone, buprenorphine, naltrexone?",
  "Are you a certified opioid treatment program? Only an OTP can provide methadone for opioid use disorder.",
  "How soon can I start, and do you see people the same week?",
  "What counseling or check-ins come with the medication?",
  "Do you accept my insurance or Medicaid, and is there a sliding fee scale?",
  "If I start in detox or residential care, who continues my medication when I leave?",
];

/**
 * /treatment-types/medication-assisted-treatment/{state}: the state's
 * programs whose records list medication-assisted treatment, the real count,
 * where they are and what they offer and accept (counts over their own
 * records), the state's substance use agency, and how MAT works. Fills in as
 * programs join; the city pages under it exist only where distinct
 * (src/lib/seo/treatmentCity.mjs).
 */
export default function StateMATPrograms() {
  const { stateSlug = "" } = useParams<{ stateSlug: string }>();
  const state = getStateBySlug(stateSlug);
  const { data: approved = [], isLoading } = useStaticFacilities();

  const listings = useMemo(
    () => (state ? stateListings([...treatmentCenters, ...approved], state.name, "mat", state.abbreviation) : []),
    [approved, state],
  );
  const ids = useMemo(() => listings.slice(0, 300).map((l) => l.id), [listings]);
  const { data: childData } = useFacilityChildData(ids);
  const facts = useMemo(
    () => (childData ? computeLocationFacts(listings.slice(0, 300), childData) : null),
    [childData, listings],
  );

  if (!state) return <NotFound />;

  const { name, abbreviation } = state;
  const canonical = `/treatment-types/${TYPE_SLUG}/${state.slug}`;
  const count = listings.length;
  const nearby = getNearbyStates(state.slug, 4);
  const description = isLoading
    ? `Programs in ${name} whose records list medication-assisted treatment (MAT) for opioid or alcohol use disorder, with where they are, what they offer and what payment they accept.`
    : count > 0
      ? `${count} ${count === 1 ? "program" : "programs"} in ${name} list medication-assisted treatment (MAT) in their records. See where they are, what they offer and what payment they accept.`
      : `No program in ${name} lists medication-assisted treatment (MAT) in our directory yet. See programs in nearby states and ${name}'s substance use agency.`;

  return (
    <Layout>
      {isLoading && <span data-snapshot-wait="directory" hidden />}
      {count > 0 && !childData && <span data-snapshot-wait="facts" hidden />}
      <SEO
        title={`Medication-Assisted Treatment (MAT) in ${name} | RehabLookup`}
        description={description}
        canonical={canonical}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "MAT Programs", url: "/mat-programs" },
          { name, url: canonical },
        ]}
      />

      <section className="border-b bg-secondary/40 py-10">
        <div className="container max-w-5xl">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link to="/mat-programs" className="hover:underline">MAT programs</Link> › {name}
          </nav>
          <h1 className="mt-2 font-display text-3xl font-bold text-foreground md:text-4xl">
            Medication-Assisted Treatment (MAT) in {name}
          </h1>
          <p className="mt-3 max-w-3xl text-muted-foreground">
            Medication-assisted treatment combines an FDA-approved medication with counseling, most often for opioid
            use disorder and also for alcohol use disorder.{" "}
            {isLoading
              ? `Loading the ${name} programs that list it…`
              : count > 0
                ? `${count} ${count === 1 ? "program" : "programs"} in ${name} list it in their records. Ask each one which medications it provides before you go.`
                : `No program in ${name} lists it in our directory yet; this page fills in as programs join.`}
          </p>
        </div>
      </section>

      <StateFacilitiesSection
        stateName={name}
        stateSlug={state.slug}
        abbreviation={abbreviation}
        careFilter="mat"
        careLabel="medication-assisted treatment"
        typeSlug={TYPE_SLUG}
        heading={`MAT Programs in ${name}`}
        subheading={`Programs in ${name} whose records list medication-assisted treatment. Records do not say which medications a program provides, so ask.`}
      />

      <LocationFacts facts={facts} place={name} programLabel="MAT programs" />

      <section className="py-10 md:py-12">
        <div className="container max-w-5xl">
          <h2 className="font-display text-xl font-bold text-foreground md:text-2xl">Medications used in MAT</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Three medications are FDA-approved for opioid use disorder. Where you can get each one depends on the
            kind of program, which is why the questions below matter.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {OUD_MEDICATIONS.map((m) => (
              <div key={m.name} className="rounded-xl border bg-card p-5">
                <h3 className="flex items-center gap-2 font-semibold text-foreground">
                  <Pill className="h-4 w-4 text-primary" aria-hidden="true" />
                  {m.name}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{m.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
            For alcohol use disorder, the approved medications are naltrexone, acamprosate and disulfiram. Read more
            in <Link to="/what-is-mat" className="text-primary hover:underline">what MAT is</Link> and{" "}
            <Link to="/mat-vs-abstinence-based-rehab" className="text-primary hover:underline">MAT vs abstinence-based rehab</Link>.
            SAMHSA's locator at{" "}
            <a href="https://findtreatment.gov" rel="noopener" className="text-primary hover:underline">findtreatment.gov</a>{" "}
            lists opioid treatment programs and buprenorphine prescribers.
          </p>
        </div>
      </section>

      <section className="border-t bg-muted/30 py-10 md:py-12">
        <div className="container max-w-5xl">
          <h2 className="font-display text-xl font-bold text-foreground md:text-2xl">Questions to ask a {name} MAT program</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {QUESTIONS.map((q) => (
              <li key={q} className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">{q}</li>
            ))}
          </ul>
        </div>
      </section>

      {nearby.length > 0 && (
        <section className="py-10">
          <div className="container max-w-5xl">
            <h2 className="font-display text-xl font-bold text-foreground">MAT in nearby states</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {nearby.map((s) => (
                <li key={s.slug}>
                  <Link to={`/treatment-types/${TYPE_SLUG}/${s.slug}`} className="inline-block rounded-lg border bg-card px-4 py-2 text-sm text-primary hover:border-primary">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted-foreground">
              <Link to={`/rehab-centers/${state.slug}`} className="text-primary hover:underline">All programs in {name}</Link>
              {" · "}
              <Link to={`/treatment-types/detox-programs/${state.slug}`} className="text-primary hover:underline">Detox in {name}</Link>
              {" · "}
              <Link to={`/treatment-types/outpatient-programs/${state.slug}`} className="text-primary hover:underline">Outpatient programs in {name}</Link>
            </p>
          </div>
        </section>
      )}
    </Layout>
  );
}
