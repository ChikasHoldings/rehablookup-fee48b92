import { STATE_AGENCY_SOURCE, formatPhone, stateAgency } from "@/lib/seo/stateAgencies";

/**
 * "Help from the state": the state's substance use agency (licensing,
 * publicly funded treatment, crisis line), from SAMHSA's State Agencies
 * directory. Sourced, state-specific and true with or without listings, so it
 * gives location and treatment pages real local information.
 * The same block is injected into the prerendered HTML by
 * scripts/inject-state-resources.mjs.
 */
export function StateResources({ stateName, place }: { stateName: string; place?: string }) {
  const agency = stateAgency(stateName);
  if (!agency) return null;
  const phone = agency.phone ? formatPhone(agency.phone) : null;
  const hotline = agency.hotline ? formatPhone(agency.hotline) : null;
  const where = stateName === "District of Columbia" ? "the District of Columbia" : `the state of ${stateName}`;
  const article = /^the\s/i.test(agency.name) ? "" : "the ";
  return (
    <section className="border-t bg-background py-8 md:py-10" aria-labelledby="state-resources-heading">
      <div className="container max-w-5xl">
        <h2 id="state-resources-heading" className="font-display text-xl font-bold text-foreground md:text-2xl">
          Help from {where}
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {place ? `For ${place}, the` : "The"} state agency for substance use services is {article}
          <a href={agency.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
            {agency.name}
          </a>
          {agency.city ? ` (${agency.city})` : ""}. It can tell you how treatment programs are licensed in {stateName} and
          what treatment the state funds, including for people with no insurance or who cannot pay.
        </p>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {phone && (
            <li className="text-muted-foreground">
              Agency phone:{" "}
              <a href={`tel:${phone.tel}`} className="font-medium text-primary hover:underline">{phone.label}</a>
            </li>
          )}
          {hotline && hotline.tel !== phone?.tel && (
            <li className="text-muted-foreground">
              State helpline:{" "}
              <a href={`tel:${hotline.tel}`} className="font-medium text-primary hover:underline">{hotline.label}</a>
            </li>
          )}
          {agency.crisisUrl && agency.crisisUrl !== agency.url && (
            <li className="text-muted-foreground">
              <a href={agency.crisisUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                {stateName} crisis services
              </a>
            </li>
          )}
          <li className="text-muted-foreground">
            In a crisis, call or text <a href="tel:988" className="font-medium text-primary hover:underline">988</a>
          </li>
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">
          Source:{" "}
          <a href={STATE_AGENCY_SOURCE.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {STATE_AGENCY_SOURCE.label}
          </a>
          {agency.updated ? `, record updated ${agency.updated}` : ""}.
        </p>
      </div>
    </section>
  );
}
