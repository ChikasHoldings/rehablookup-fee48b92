import { useLocation, Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/SEO";
import { BreadcrumbNav } from "@/components/seo/BreadcrumbNav";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle, Shield, Users, Building2, TrendingUp, ChevronRight, Scale, FileText, ExternalLink, Clock } from "lucide-react";
import { stateLicensingData } from "@/data/stateLicensingData";

const STATE_DATA: Record<string, { name: string; abbr: string; facilities: number; searches: string }> = {
  "alabama": { name: "Alabama", abbr: "AL", facilities: 45, searches: "2,400" },
  "alaska": { name: "Alaska", abbr: "AK", facilities: 12, searches: "800" },
  "arizona": { name: "Arizona", abbr: "AZ", facilities: 120, searches: "8,100" },
  "arkansas": { name: "Arkansas", abbr: "AR", facilities: 35, searches: "1,900" },
  "california": { name: "California", abbr: "CA", facilities: 450, searches: "33,000" },
  "colorado": { name: "Colorado", abbr: "CO", facilities: 95, searches: "6,200" },
  "connecticut": { name: "Connecticut", abbr: "CT", facilities: 55, searches: "3,800" },
  "delaware": { name: "Delaware", abbr: "DE", facilities: 18, searches: "1,200" },
  "florida": { name: "Florida", abbr: "FL", facilities: 380, searches: "27,000" },
  "georgia": { name: "Georgia", abbr: "GA", facilities: 85, searches: "6,800" },
  "hawaii": { name: "Hawaii", abbr: "HI", facilities: 15, searches: "1,100" },
  "idaho": { name: "Idaho", abbr: "ID", facilities: 22, searches: "1,400" },
  "illinois": { name: "Illinois", abbr: "IL", facilities: 130, searches: "9,200" },
  "indiana": { name: "Indiana", abbr: "IN", facilities: 65, searches: "4,500" },
  "iowa": { name: "Iowa", abbr: "IA", facilities: 35, searches: "2,100" },
  "kansas": { name: "Kansas", abbr: "KS", facilities: 30, searches: "1,800" },
  "kentucky": { name: "Kentucky", abbr: "KY", facilities: 55, searches: "3,600" },
  "louisiana": { name: "Louisiana", abbr: "LA", facilities: 50, searches: "3,200" },
  "maine": { name: "Maine", abbr: "ME", facilities: 25, searches: "1,600" },
  "maryland": { name: "Maryland", abbr: "MD", facilities: 75, searches: "5,400" },
  "massachusetts": { name: "Massachusetts", abbr: "MA", facilities: 110, searches: "8,500" },
  "michigan": { name: "Michigan", abbr: "MI", facilities: 95, searches: "6,800" },
  "minnesota": { name: "Minnesota", abbr: "MN", facilities: 60, searches: "3,900" },
  "mississippi": { name: "Mississippi", abbr: "MS", facilities: 28, searches: "1,500" },
  "missouri": { name: "Missouri", abbr: "MO", facilities: 65, searches: "4,200" },
  "montana": { name: "Montana", abbr: "MT", facilities: 18, searches: "1,000" },
  "nebraska": { name: "Nebraska", abbr: "NE", facilities: 25, searches: "1,400" },
  "nevada": { name: "Nevada", abbr: "NV", facilities: 55, searches: "4,100" },
  "new-hampshire": { name: "New Hampshire", abbr: "NH", facilities: 22, searches: "1,500" },
  "new-jersey": { name: "New Jersey", abbr: "NJ", facilities: 95, searches: "7,200" },
  "new-mexico": { name: "New Mexico", abbr: "NM", facilities: 30, searches: "1,800" },
  "new-york": { name: "New York", abbr: "NY", facilities: 180, searches: "14,000" },
  "north-carolina": { name: "North Carolina", abbr: "NC", facilities: 90, searches: "6,500" },
  "north-dakota": { name: "North Dakota", abbr: "ND", facilities: 12, searches: "700" },
  "ohio": { name: "Ohio", abbr: "OH", facilities: 120, searches: "8,800" },
  "oklahoma": { name: "Oklahoma", abbr: "OK", facilities: 45, searches: "2,800" },
  "oregon": { name: "Oregon", abbr: "OR", facilities: 65, searches: "4,500" },
  "pennsylvania": { name: "Pennsylvania", abbr: "PA", facilities: 140, searches: "10,200" },
  "rhode-island": { name: "Rhode Island", abbr: "RI", facilities: 18, searches: "1,300" },
  "south-carolina": { name: "South Carolina", abbr: "SC", facilities: 50, searches: "3,400" },
  "south-dakota": { name: "South Dakota", abbr: "SD", facilities: 14, searches: "800" },
  "tennessee": { name: "Tennessee", abbr: "TN", facilities: 75, searches: "5,200" },
  "texas": { name: "Texas", abbr: "TX", facilities: 250, searches: "18,000" },
  "utah": { name: "Utah", abbr: "UT", facilities: 55, searches: "3,800" },
  "vermont": { name: "Vermont", abbr: "VT", facilities: 15, searches: "900" },
  "virginia": { name: "Virginia", abbr: "VA", facilities: 80, searches: "5,800" },
  "washington": { name: "Washington", abbr: "WA", facilities: 85, searches: "6,200" },
  "west-virginia": { name: "West Virginia", abbr: "WV", facilities: 30, searches: "2,000" },
  "wisconsin": { name: "Wisconsin", abbr: "WI", facilities: 55, searches: "3,600" },
  "wyoming": { name: "Wyoming", abbr: "WY", facilities: 10, searches: "600" },
};

export default function ForProvidersState() {
  const { pathname } = useLocation();
  const stateSlug = pathname.replace("/for-providers-in-", "");
  const state = STATE_DATA[stateSlug];

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">State not found.</p>
        </main>
        <Footer />
      </div>
    );
  }

  const stateSlugLower = state.name.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <SEO
        title={`List Your Treatment Center in ${state.name} | RehabLookup`}
        description={`List your ${state.name} rehab center on RehabLookup for free. Connect with ${state.searches}+ monthly families searching for treatment in ${state.abbr}.`}
        canonical={`/for-providers-in-${stateSlug}`}
        keywords={[
          `list rehab ${state.name}`,
          `${state.name} treatment center directory`,
          `rehab marketing ${state.abbr}`,
          `addiction treatment leads ${state.name}`,
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `List Your Treatment Center in ${state.name}`,
          description: `List your ${state.name} rehab on RehabLookup for free.`,
          url: `https://rehablookup.com/for-providers-in-${stateSlug}`,
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "For Providers", url: "/for-providers" },
          { name: state.name, url: `/for-providers-in-${stateSlug}` },
        ]}
      />

      <main className="flex-1">
        {/* Hero — FOR PROVIDERS / STATE. Provider navy + gold palette
            (matches ForProviders / ProviderFAQ / ProviderResources).
            Smaller than State per the brief. */}
        <section className="relative overflow-hidden border-b border-white/5"
          style={{ background: "linear-gradient(135deg, #1B365D 0%, #0E1F3A 100%)" }}>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(205,162,35,0.10),_transparent_55%)]" />
          <div className="container relative z-10 max-w-4xl mx-auto px-4 py-6 md:py-9">
            <BreadcrumbNav
              className="mb-3 [&_*]:!text-white/70 [&_a:hover]:!text-white"
              variant="dark"
              items={[
                { label: "For Providers", href: "/for-providers" },
                { label: state.name },
              ]}
            />
            <div className="text-center">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#CDA223]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#CDA223] ring-1 ring-[#CDA223]/30">
                <Building2 className="h-3 w-3" />
                {state.name} Provider Opportunities
              </div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-display font-bold text-white leading-tight mb-2 [text-wrap:balance]">
                List Your Treatment Center in {state.name}
              </h1>
              <p className="text-sm md:text-base text-white/80 max-w-2xl mx-auto mb-4">
                {state.searches}+ families search for addiction treatment in {state.name} every month.
              </p>
              <Link to="/provider-signup">
                <Button size="default" className="bg-[#CDA223] text-[#1B365D] hover:bg-[#B38C1C] gap-2 font-semibold shadow-lg">
                  List Your Facility Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="border-b border-border bg-card py-6">
          <div className="container max-w-4xl mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-xl font-bold text-foreground">{state.searches}+</div>
                <p className="text-xs text-muted-foreground">Monthly Searches</p>
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">{state.facilities}+</div>
                <p className="text-xs text-muted-foreground">Facilities in {state.abbr}</p>
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">Free</div>
                <p className="text-xs text-muted-foreground">To List</p>
              </div>
            </div>
          </div>
        </section>

        {/* Why List in State */}
        <section className="py-12 md:py-20">
          <div className="container max-w-4xl mx-auto px-4">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-foreground text-center mb-4">
              Why List Your {state.name} Facility on RehabLookup
            </h2>
            <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
              {state.name} families are actively searching for treatment options online. Position your facility where they're already looking.
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: Users,
                  title: "Reach Local Families",
                  desc: `Connect with the ${state.searches}+ people searching for rehab in ${state.name} every month through our optimized directory.`,
                },
                {
                  icon: Shield,
                  title: "Exclusive Leads",
                  desc: "Every inquiry goes to your facility alone for 24 hours. No competing with 8 other centers for the same family.",
                },
                {
                  icon: TrendingUp,
                  title: "Grow Your Census",
                  desc: "Facilities on RehabLookup report 40% average increases in admissions within the first 90 days.",
                },
              ].map((card) => (
                <div key={card.title} className="bg-card border border-border rounded-xl p-6 text-center">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <card.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{card.title}</h3>
                  <p className="text-sm text-muted-foreground">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-12 md:py-16 bg-muted/30 border-y border-border">
          <div className="container max-w-4xl mx-auto px-4">
            <h2 className="text-xl md:text-2xl font-display font-bold text-foreground text-center mb-8">
              Get Started in 3 Simple Steps
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { step: "1", title: "Sign Up Free", desc: "Create your account and add your facility details, photos, and programs." },
                { step: "2", title: "Get Verified", desc: "Prove you represent the facility with a work email on its domain, a code sent to its phone, or a document our team reviews." },
                { step: "3", title: "Start Connecting", desc: `Receive exclusive inquiries from ${state.name} families seeking care.` },
              ].map((item) => (
                <div key={item.step} className="text-center">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-lg font-bold mx-auto mb-3">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* State Licensing & Regulatory Info */}
        {stateLicensingData[stateSlug] && (() => {
          const lic = stateLicensingData[stateSlug];
          return (
            <section className="py-12 md:py-16">
              <div className="container max-w-4xl mx-auto px-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Scale className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-display font-bold text-foreground">
                    {state.name} Licensing & Regulatory Requirements
                  </h2>
                </div>
                <p className="text-muted-foreground mb-8 ml-[52px]">
                  Treatment centers in {state.name} are regulated by the <strong className="text-foreground">{lic.regulatoryBody}</strong>.
                </p>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Regulatory Body Card */}
                  <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Building2 className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-foreground">Regulatory Body</h3>
                    </div>
                    <p className="text-sm text-foreground font-medium mb-1">{lic.regulatoryBody}</p>
                    <p className="text-xs text-muted-foreground mb-3">({lic.regulatoryAbbr})</p>
                    <a
                      href={lic.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      Visit Official Website
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {/* License Types Card */}
                  <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <FileText className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-foreground">License Types</h3>
                    </div>
                    <ul className="space-y-2">
                      {lic.licensureTypes.map((type) => (
                        <li key={type} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle className="h-4 w-4 text-primary/60 mt-0.5 shrink-0" />
                          {type}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Key Requirements Card */}
                  <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Shield className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-foreground">Key Requirements</h3>
                    </div>
                    <ul className="space-y-2">
                      {lic.keyRequirements.map((req) => (
                        <li key={req} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle className="h-4 w-4 text-primary/60 mt-0.5 shrink-0" />
                          {req}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Renewal & Notes Card */}
                  <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Clock className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-foreground">Renewal Period</h3>
                    </div>
                    <p className="text-sm text-foreground font-medium mb-3">{lic.renewalPeriod} renewal required</p>
                    {lic.notes && (
                      <div className="bg-muted/50 rounded-lg p-3 border border-border">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          <strong className="text-foreground">Note:</strong> {lic.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mt-6 text-center">
                  Licensing requirements may change. Always verify current requirements with the {lic.regulatoryAbbr} directly.
                </p>
              </div>
            </section>
          );
        })()}

        {/* Internal Links */}
        <section className="py-10 bg-background">
          <div className="container max-w-4xl mx-auto px-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Related {state.name} Resources
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Link
                to={`/best-rehab-centers-in-${stateSlugLower}`}
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 hover:border-primary/30 transition-all"
              >
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  Best Rehab Centers in {state.name}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary" />
              </Link>
              <Link
                to={`/list-your-facility-in-${stateSlugLower}`}
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 hover:border-primary/30 transition-all"
              >
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  List Your Facility in {state.name}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary" />
              </Link>
              <Link
                to="/for-providers"
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 hover:border-primary/30 transition-all"
              >
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  Why List With RehabLookup
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary" />
              </Link>
              <Link
                to="/provider-roi-calculator"
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 hover:border-primary/30 transition-all"
              >
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  ROI Calculator for Providers
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary" />
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 relative overflow-hidden">
          <div className="container relative z-10 max-w-4xl mx-auto px-4">
            <div className="relative rounded-2xl bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/10 p-10 md:p-14 text-center overflow-hidden">
              <div className="absolute -top-20 -right-20 w-60 h-60 bg-primary/5 rounded-full blur-3xl" />
              <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-accent/5 rounded-full blur-3xl" />
              <div className="relative z-10">
                <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                  Ready to Grow Your {state.name} Facility?
                </h2>
                <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                  Join hundreds of treatment centers already receiving qualified family inquiries through RehabLookup.
                </p>
                <Link to="/provider-signup">
                  <Button size="lg" className="gap-2 h-14 px-10 text-base font-semibold shadow-lg">
                    List Your Facility — It's Free
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground mt-6">
                  <span className="flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5" /> No credit card</span>
                  <span className="flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5" /> 5-minute setup</span>
                  <span className="flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5" /> Cancel anytime</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
