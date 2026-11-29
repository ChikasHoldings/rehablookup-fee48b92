import type { FactRow, LocationFacts as Facts } from "@/lib/seo/locationFacts";

/**
 * "What the listings show": counts over this hub's own listings
 * (src/lib/seo/locationFacts.ts). Renders nothing when there are too few
 * listings to summarise.
 */
export function LocationFacts({
  facts,
  place,
  programLabel = "programs",
}: {
  facts: Facts | null;
  place: string;
  /** "programs" or e.g. "MAT programs" when the listings are one kind of care. */
  programLabel?: string;
}) {
  if (!facts) return null;
  const n = facts.withRecords;
  // Verb agrees with the count: "1 of 9 accepts", "4 of 9 accept".
  const v = (one: string, many: string) => (r: FactRow) => (r.count === 1 ? one : many);
  const groups: { title: string; verb: (r: FactRow) => string; rows: FactRow[] }[] = [
    { title: "Levels of care and services", verb: v("offers", "offer"), rows: facts.care },
    { title: "Payment", verb: v("accepts", "accept"), rows: facts.payment },
    {
      title: "Who they serve",
      verb: (r) => (r.key === "women" || r.key === "men" ? v("is for", "are for")(r) : v("serves", "serve")(r)),
      rows: facts.populations,
    },
    { title: "Licensing and accreditation", verb: v("is", "are"), rows: facts.accreditation },
  ].filter((g) => g.rows.length > 0);
  if (groups.length === 0) return null;

  return (
    <section className="border-t bg-background py-8 md:py-10" aria-labelledby="location-facts-heading">
      <div className="container max-w-5xl">
        <h2 id="location-facts-heading" className="font-display text-xl font-bold text-foreground md:text-2xl">
          What the {facts.total} listed {programLabel} in {place} offer
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Counts across the {n} listed {programLabel} in {place} that have service and payment records on file
          {facts.total > n ? ` (${facts.total - n} ${facts.total - n === 1 ? "has" : "have"} none)` : ""}. Records come
          from the SAMHSA treatment locator; confirm services, coverage and availability with the program before you go.
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.title} className="rounded-xl border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground">{g.title}</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                {g.rows.map((r) => (
                  <li key={r.key}>
                    <span className="font-semibold text-foreground">
                      {r.count} of {n}
                    </span>{" "}
                    {g.verb(r)} {r.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
