import { Link } from "react-router-dom";
import { MapPin, Heart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LocalSignalsSectionProps {
  location: {
    city?: string;
    state: string;
    stateAbbr: string;
  };
  nearbyAreas?: { name: string; slug: string; facilityCount?: number }[];
  localStats?: {
    avgResponseTime?: string;
    insuranceAcceptance?: number;
    availableBeds?: string;
  };
  treatmentType?: string;
}

export function LocalSignalsSection({
  location,
  nearbyAreas = [],
  treatmentType,
}: LocalSignalsSectionProps) {
  const locationName = location.city 
    ? `${location.city}, ${location.stateAbbr}`
    : location.state;

  return (
    <section className="py-12 md:py-16 bg-gradient-to-b from-muted/40 to-background">
      <div className="container">
        {/* The former stats bar (response time, % accepting insurance, beds
            available) showed figures each page hard-coded, not data. The
            directory has no availability or response-time data, so it is gone;
            `localStats` is accepted for compatibility and ignored. */}
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Local Availability - takes more space */}
          <div className="lg:col-span-3">
            <h2 className="text-xl md:text-2xl font-bold text-foreground mb-3">
              Treatment Availability in {locationName}
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl">
              Compare {treatmentType?.toLowerCase() || "addiction treatment"} programs listed near {locationName}.
              Availability and wait times change often, so call each program to ask whether it can admit you and
              what it needs from you first.
            </p>

            <Link to="/search-results">
              <Button size="lg" className="gap-2">
                <Heart className="h-4 w-4" />
                Find Treatment Now
              </Button>
            </Link>
          </div>

          {/* Nearby Areas */}
          {nearbyAreas.length > 0 && (
            <div className="lg:col-span-2">
              <h3 className="text-lg font-bold text-foreground mb-3">
                {treatmentType || "Treatment"} in Nearby Areas
              </h3>
              
              <div className="grid gap-2.5">
                {nearbyAreas.slice(0, 8).map((area) => (
                  <Link
                    key={area.slug}
                    to={area.slug}
                    className="group flex items-center justify-between p-3.5 rounded-lg bg-background border hover:border-primary hover:bg-primary/5 transition-all"
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                        {area.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {area.facilityCount !== undefined && (
                        <span className="text-xs text-muted-foreground">
                          {area.facilityCount} centers
                        </span>
                      )}
                      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
