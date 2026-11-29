import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO, generateNearMeSchema } from "@/components/SEO";
import { NearMeHero } from "@/components/seo/NearMeHero";
import { LocalSignalsSection } from "@/components/seo/LocalSignalsSection";
import { TreatmentFAQSection } from "@/components/seo/TreatmentFAQSection";
import { LandingFeaturedSection } from "@/components/featured/LandingFeaturedSection";
import { ResponsiveListingGrid } from "@/components/listings/ResponsiveListingGrid";
import { SearchResultsLoading } from "@/components/skeletons/SearchResultSkeleton";
import { useNearMeFacilities } from "@/hooks/useNearMeFacilities";
import { statesData } from "@/data/locationSeoData";
import { Button } from "@/components/ui/button";
import { ArrowRight, MapPin, Pill, Heart, Shield, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { consolidatedHref } from "@/lib/seo/consolidatedLinks";

const getSuboxoneClinicFAQs = (location?: { state: string }) => [
  {
    question: `What is a Suboxone clinic${location ? ` in ${location.state}` : ""}?`,
    answer: `A Suboxone clinic${location ? ` in ${location.state}` : ""} provides medication-assisted treatment (MAT) using Suboxone (buprenorphine/naloxone) to treat opioid addiction. These clinics offer medical supervision, counseling, and ongoing support for opioid use disorder recovery.`,
  },
  {
    question: "How does Suboxone help with opioid addiction?",
    answer: "Suboxone contains buprenorphine, which reduces opioid cravings and withdrawal symptoms without producing the high of other opioids. It blocks the effects of other opioids if used, helping prevent relapse. Combined with counseling, it significantly improves recovery outcomes.",
  },
  {
    question: "Does insurance cover Suboxone treatment?",
    answer: "Yes, most insurance plans cover Suboxone treatment including Medicaid, Medicare, and private insurance. The Mental Health Parity Act requires insurance to cover MAT similarly to other medical treatments. Many clinics offer sliding scale fees for uninsured patients.",
  },
  {
    question: "How long do you take Suboxone?",
    answer: "Suboxone treatment duration varies by individual. Some patients use it for months during early recovery, while others benefit from maintenance treatment for years. Research shows longer treatment duration improves outcomes. Work with your doctor to determine the right timeline.",
  },
  {
    question: "Can you get Suboxone same day?",
    answer: "Many Suboxone clinics offer same-day or next-day appointments for medication induction. Some clinics provide telehealth consultations for faster access. Walk-in availability varies by location. Call ahead to confirm same-day appointment availability.",
  },
];

export default function SuboxoneClinicNearMe() {
  const { stateSlug } = useParams<{ stateSlug?: string }>();

  const { facilities, stateData, nearbyStates, locationString, isLoading } = useNearMeFacilities({
    stateSlug,
    basePath: "/suboxone-clinic-near-me",
  });

  const faqs = getSuboxoneClinicFAQs(stateData ? { state: stateData.state } : undefined);

  const structuredData = [
    generateNearMeSchema({
      serviceType: "Suboxone Treatment Clinics",
      location: stateData 
        ? { state: stateData.state, stateAbbr: stateData.stateAbbr }
        : { state: "United States", stateAbbr: "US" },
      facilityCount: facilities.length,
    }),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer,
        },
      })),
    },
  ];

  return (
    <Layout>
      <SEO
        title={`Suboxone Clinic Near Me ${stateData ? `in ${stateData.state}` : ""} | MAT Treatment for Opioid Addiction`}
        description={`Find Suboxone clinics and MAT providers${stateData ? ` in ${stateData.state}` : " near you"}. Same-day appointments, insurance accepted. Medication-assisted treatment for opioid addiction recovery.`}
        canonical={stateSlug ? `/suboxone-clinic-near-me/${stateSlug}` : "/suboxone-clinic-near-me"}
        keywords={[
          "suboxone clinic near me",
          "suboxone doctor near me",
          "MAT treatment near me",
          "buprenorphine clinic",
          "opioid treatment program",
          "suboxone treatment",
          "medication assisted treatment",
          "suboxone same day",
          ...(stateData ? [
            `suboxone clinic ${stateData.state}`,
            `MAT provider ${stateData.stateAbbr}`,
          ] : []),
        ]}
        structuredData={structuredData}
      />

      <NearMeHero
        title={`Suboxone Clinic Near Me${stateData ? ` in ${stateData.state}` : ""}`}
        subtitle={`Find Suboxone and MAT treatment providers${stateData ? ` in ${stateData.state}` : " near you"}. Medication-assisted treatment to overcome opioid addiction with medical supervision.`}
        treatmentType="Suboxone Treatment"
        location={stateData ? { state: stateData.state, stateAbbr: stateData.stateAbbr } : undefined}
        facilityCount={facilities.length}
      />

      {/* Featured rotation — paid Featured pool for the
          visitor's geo-resolved state. Visual matches the
          homepage Featured section for cross-site consistency.
          Silent absence until geo resolves AND the state has an
          active Featured subscriber. */}
      <LandingFeaturedSection
        placement_type="near_me"
        placement_value={stateData?.stateAbbr ?? null}
        title={stateData ? `Featured Suboxone Clinics Centers in ${stateData.state}` : `Featured Suboxone Clinics Centers Near You`}
      />

      <section className="py-12 bg-muted/30">
        <div className="container">
          <h2 className="text-2xl font-bold text-foreground mb-6">
            Suboxone Treatment Benefits
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-6">
                <Pill className="h-8 w-8 text-primary mb-3" />
                <h3 className="font-semibold mb-2">FDA-Approved MAT</h3>
                <p className="text-sm text-muted-foreground">Evidence-based medication to reduce cravings and withdrawal</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Heart className="h-8 w-8 text-primary mb-3" />
                <h3 className="font-semibold mb-2">Reduces Relapse Risk</h3>
                <p className="text-sm text-muted-foreground">Proven to significantly improve recovery outcomes</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Shield className="h-8 w-8 text-primary mb-3" />
                <h3 className="font-semibold mb-2">Insurance Covered</h3>
                <p className="text-sm text-muted-foreground">Most insurance plans cover Suboxone treatment</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Clock className="h-8 w-8 text-primary mb-3" />
                <h3 className="font-semibold mb-2">Quick Access</h3>
                <p className="text-sm text-muted-foreground">Some clinics offer same-day or next-day appointments; ask when you call</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <LocalSignalsSection
        location={stateData 
          ? { state: stateData.state, stateAbbr: stateData.stateAbbr }
          : { state: "United States", stateAbbr: "US" }
        }
        nearbyAreas={[]}
        localStats={{
          avgResponseTime: "< 2 hours",
          insuranceAcceptance: 95,
          availableBeds: "Available",
        }}
        treatmentType="Suboxone Clinic"
      />

      <section className="py-12 bg-background">
        <div className="container">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">
              Suboxone Providers {stateData ? `in ${stateData.state}` : "Near You"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              Browse clinics offering medication-assisted treatment for opioid addiction.
            </p>
          </div>

          {isLoading ? (
            <SearchResultsLoading />
          ) : (
            <div>
              {/* Horizontal scroll on mobile, grid on larger screens */}
              <ResponsiveListingGrid facilities={facilities} maxItems={12} />

              {facilities.length > 12 && (
                <div className="mt-8 text-center">
                  <Link to={`/search-results${stateData ? `?state=${stateData.state}` : ""}`}>
                    <Button variant="outline" size="lg" className="gap-2">
                      View All {facilities.length} Centers
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {!stateSlug && (
        <section className="py-12 bg-muted/30 border-t">
          <div className="container">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Suboxone Clinics by State
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {statesData.slice(0, 20).map((state) => (
                <Link
                  key={state.slug}
                  to={consolidatedHref(`/suboxone-clinic-near-me/${state.slug}`)}
                  className="flex items-center gap-2 p-3 rounded-lg bg-background border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  <span className="font-medium text-foreground group-hover:text-primary">
                    {state.name}
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-6 text-center">
              <Link to="/rehab-centers">
                <Button variant="outline" className="gap-2">
                  View All 50 States
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <TreatmentFAQSection
        faqs={faqs}
        treatmentType="Suboxone Clinic"
        location={stateData ? { state: stateData.state } : undefined}
      />
    </Layout>
  );
}
