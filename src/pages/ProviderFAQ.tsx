import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { BreadcrumbNav } from "@/components/seo/BreadcrumbNav";
import { SEO, generateFAQSchema } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  HelpCircle, ArrowRight, Building2, CreditCard, Shield, Users,
  BarChart3, Settings, MessageSquare, Search, X, CheckCircle,
  Sparkles, TrendingUp, Zap,
} from "lucide-react";
import heroImg from "@/assets/images/faq-hero-provider.jpg";

const faqCategories = [
  {
    id: "getting-started",
    icon: Building2,
    title: "Getting Started",
    description: "Claiming, listing & onboarding",
    faqs: [
      { question: "How do I list my treatment center on RehabLookup?", answer: "Most facilities are already in the directory from SAMHSA's public treatment locator. Search for your facility and claim it, or click 'List Your Facility' to add one that is missing. Our team reviews new listings before they go live." },
      { question: "What information do I need to create a listing?", answer: "Your facility name, address, phone number, the treatment programs you offer, the insurance and payment types you accept, and photos. Families compare listings on these details, so keep them complete and current." },
      { question: "How do I prove I represent the facility?", answer: "When you claim a listing you confirm you represent the facility with a work email on the facility's domain, a code sent to the facility's phone number, or a document our team reviews." },
      { question: "Is it free to list my facility?", answer: "Yes. Claiming and managing a listing is free, and inquiries from families are delivered to you on the free plan. Pro is an optional monthly or annual subscription with more listing features. It doesn't change your position in our lists. There are no per-lead, per-call or per-admission fees." },
    ],
  },
  {
    id: "managing-listing",
    icon: Settings,
    title: "Managing Your Listing",
    description: "Profile updates, photos & locations",
    faqs: [
      { question: "How do I update my facility information?", answer: "Log into your provider dashboard and open your listing to update its details, treatment programs, insurance, photos and contact information." },
      { question: "Can I add multiple facility locations?", answer: "Yes. The free plan covers one listing; Pro covers up to five. Each location has its own profile." },
      { question: "How many photos can I add?", answer: "Up to 5 photos on the free plan and 10 on Pro, which also adds one video. Show the spaces families will see: the exterior, common areas and rooms." },
      { question: "Where does my listing information come from?", answer: "Unclaimed listings show the details published in SAMHSA's treatment locator. Once you claim your listing you can correct and add to them; RehabLookup does not independently verify listing details, so families are told to confirm them with you." },
    ],
  },
  {
    id: "inquiries-management",
    icon: Users,
    title: "Inquiries & Contacts",
    description: "How families reach you",
    faqs: [
      { question: "How do families contact my facility?", answer: "Families call the phone number on your listing, visit your website, or send an inquiry from your listing. There is no call routing or call center in between." },
      { question: "How do I receive inquiries?", answer: "Inquiries sent from your listing are delivered to you once you have claimed it, on the free plan as well as Pro, and appear in your provider dashboard. Inquiries sent to a listing nobody has claimed yet are held until the facility claims it." },
      { question: "Do I pay for inquiries?", answer: "No. RehabLookup does not charge per inquiry, per call or per admission, and does not refer or place patients." },
    ],
  },
  {
    id: "billing-credits",
    icon: CreditCard,
    title: "Billing & Pro",
    description: "Pricing & the Pro plan",
    faqs: [
      { question: "How does billing work?", answer: "Listing is free. Pro is a flat monthly or annual subscription for listing features and placement; the annual plan costs less over the year. Payments are processed by Stripe. See current prices on the For Providers page." },
      { question: "What does Pro include?", answer: "Up to five listings, more photos and a video, your direct phone line on the listing, responses to reviews, a lead analytics dashboard, and dedicated support. It doesn't include the verified badge or change your position in our lists." },
      { question: "Can I cancel?", answer: "Yes, you can cancel Pro at any time. Your listing stays in the directory on the free plan." },
    ],
  },
  {
    id: "analytics",
    icon: BarChart3,
    title: "Analytics & Performance",
    description: "Tracking results",
    faqs: [
      { question: "What analytics are available?", answer: "The Pro dashboard shows profile views, phone-button clicks, inquiry submissions and response times, so you can see which placements are worth their cost." },
    ],
  },
  {
    id: "verification-trust",
    icon: Shield,
    title: "Verification & Trust",
    description: "Badges & accreditations",
    faqs: [
      { question: "What does the verified badge mean?", answer: "The verified badge means the person managing the listing proved they represent the facility — by a work email on the facility's domain, a code sent to the facility's phone number, or a document our team reviewed. It confirms who manages the listing; it is not a review of the facility's licensing, accreditation or quality of care." },
      { question: "How are accreditations shown?", answer: "Accreditations such as The Joint Commission, CARF and LegitScript appear on your profile as listed in your record or added by you. Families are told to confirm licensing and accreditation with the facility or the issuing body." },
    ],
  },
  {
    id: "support",
    icon: MessageSquare,
    title: "Support & Help",
    description: "Getting assistance from our team",
    faqs: [
      { question: "How can I contact support?", answer: "Email our provider team at providers@rehablookup.com or use the provider support page. Pro subscribers get dedicated support." },
      { question: "Where can I find training resources?", answer: "The Provider Resources page has guides on running and listing a treatment program." },
    ],
  },
];

export default function ProviderFAQ() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    const cats = activeCategory
      ? faqCategories.filter((c) => c.id === activeCategory)
      : faqCategories;

    if (!searchQuery.trim()) return cats;

    const q = searchQuery.toLowerCase();
    return cats
      .map((c) => ({
        ...c,
        faqs: c.faqs.filter(
          (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
        ),
      }))
      .filter((c) => c.faqs.length > 0);
  }, [searchQuery, activeCategory]);

  const totalResults = filteredCategories.reduce((a, c) => a + c.faqs.length, 0);

  const allFaqsForSchema = faqCategories.flatMap((c) =>
    c.faqs.map((f) => ({ question: f.question, answer: f.answer }))
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <SEO
        title="Provider FAQ — Treatment Center Questions | RehabLookup"
        description="Answers to common questions about listing your treatment center, managing inquiries, billing, analytics, and growing admissions on RehabLookup."
        canonical="/provider-faq"
        structuredData={generateFAQSchema(allFaqsForSchema)}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "For Providers", url: "/for-providers" },
          { name: "Provider FAQ", url: "/provider-faq" },
        ]}
      />

      <main className="flex-1">
        {/* Hero — PROVIDER FAQ. Provider-side dark palette (navy + gold
            accent matches ForProviders), smaller than State per the
            brief. Image-led with backdrop image on right (lg+ only). */}
        <section className="relative overflow-hidden border-b border-white/5"
          style={{ background: "linear-gradient(135deg, #1B365D 0%, #0E1F3A 100%)" }}>
          <img
            width={1920}
            height={1080}
            src={heroImg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-900/80 to-[#1B365D]/70" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(205,162,35,0.10),_transparent_55%)]" />

          <div className="container relative z-10 py-6 md:py-9">
            <BreadcrumbNav
              className="mb-3 [&_*]:!text-white/70 [&_a:hover]:!text-white"
              variant="dark"
              items={[
                { label: "For Providers", href: "/for-providers" },
                { label: "FAQ" },
              ]}
            />
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#CDA223]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#CDA223] ring-1 ring-[#CDA223]/30">
                <Building2 className="h-3 w-3" />
                For Treatment Centers
              </div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-display font-bold text-white">
                Provider FAQ
              </h1>
              <p className="mt-2 text-sm md:text-base text-white/80 max-w-lg mb-4">
                Everything you need to know about listing your facility, managing inquiries, billing, and growing admissions.
              </p>
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                <Input
                  type="text"
                  placeholder="Search provider questions…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-11 rounded-xl border-0 bg-card pl-11 pr-10 text-sm shadow-xl placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[#CDA223]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-full bg-muted hover:bg-muted/80 transition-colors z-10"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Value Props Bar */}
        <section className="border-b border-border bg-card py-4">
          <div className="container">
            <div className="flex items-center justify-center gap-8 md:gap-14 text-center">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium text-foreground">Free Listing</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium text-foreground">Inquiries Go to You</span>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <Zap className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium text-foreground">No Per-Lead Fees</span>
              </div>
              <div className="hidden md:flex items-center gap-2">
                <Shield className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium text-foreground">Verified Badge</span>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content — Sidebar + FAQ */}
        <section className="py-12 md:py-16 bg-gradient-to-b from-background to-muted/20">
          <div className="container">
            {/* Search results */}
            {searchQuery && (
              <div className="mb-8 flex items-center justify-center gap-3">
                <div className="flex items-center gap-2 rounded-full bg-accent/10 px-4 py-2 text-sm">
                  <Search className="h-3.5 w-3.5 text-accent" />
                  <span className="text-muted-foreground">
                    Found <span className="font-semibold text-foreground">{totalResults}</span> result{totalResults !== 1 ? "s" : ""}
                  </span>
                </div>
                <button onClick={() => setSearchQuery("")} className="text-sm text-primary hover:underline">Clear</button>
              </div>
            )}

            <div className="flex flex-col lg:flex-row gap-10">
              {/* Sidebar */}
              <aside className="lg:w-64 shrink-0">
                <div className="lg:sticky lg:top-24">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 px-1">Topics</h3>
                  <nav className="space-y-1">
                    <button
                      onClick={() => setActiveCategory(null)}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left ${
                        !activeCategory ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <HelpCircle className="h-4 w-4 shrink-0" />
                      All Topics
                    </button>
                    {faqCategories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                        className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left ${
                          activeCategory === cat.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <cat.icon className="h-4 w-4 shrink-0" />
                        {cat.title}
                        <span className="ml-auto text-xs opacity-70">{cat.faqs.length}</span>
                      </button>
                    ))}
                  </nav>

                  {/* Provider CTA */}
                  <div className="mt-8 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="h-4 w-4 text-accent" />
                      <p className="text-sm font-semibold text-foreground">Ready to List?</p>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                      Join 500+ facilities growing their admissions on RehabLookup.
                    </p>
                    <Link to="/provider/onboarding">
                      <Button size="sm" className="w-full gap-1.5 h-9 text-xs font-semibold">
                        List Your Facility <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </aside>

              {/* FAQ Content */}
              <div className="flex-1 min-w-0">
                {filteredCategories.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                      <Search className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-foreground mb-2">No Results Found</h3>
                    <p className="text-sm text-muted-foreground mb-6">Try different keywords or browse all topics.</p>
                    <Button onClick={() => { setSearchQuery(""); setActiveCategory(null); }} variant="outline" className="gap-2">
                      View All Questions
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-10">
                    {filteredCategories.map((category) => (
                      <div key={category.id} id={category.id} className="scroll-mt-32">
                        <div className="flex items-center gap-3 mb-5 pb-3 border-b border-border">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 shrink-0">
                            <category.icon className="h-4.5 w-4.5 text-accent" />
                          </div>
                          <div>
                            <h2 className="text-lg font-display font-bold text-foreground">{category.title}</h2>
                            <p className="text-xs text-muted-foreground">{category.description}</p>
                          </div>
                        </div>

                        <Accordion type="single" collapsible className="space-y-2">
                          {category.faqs.map((faq, index) => (
                            <AccordionItem
                              key={index}
                              value={`${category.id}-${index}`}
                              className="group border border-border rounded-xl bg-card overflow-hidden transition-all hover:border-accent/20 data-[state=open]:border-accent/30 data-[state=open]:shadow-sm"
                            >
                              <AccordionTrigger className="text-left py-4 px-5 gap-3 hover:no-underline [&>svg]:shrink-0 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-muted-foreground [&[data-state=open]>svg]:text-accent">
                                <span className="text-sm font-semibold text-foreground leading-snug group-hover:text-accent transition-colors">
                                  {faq.question}
                                </span>
                              </AccordionTrigger>
                              <AccordionContent className="px-5 pb-5">
                                <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                        </Accordion>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ROI Calculator Banner */}
        <section className="py-8 bg-background border-t border-border">
          <div className="container">
            <Link to="/provider-roi-calculator" className="group block mx-auto max-w-3xl">
              <div className="flex items-center justify-between gap-4 p-5 md:p-6 rounded-2xl border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/30 transition-all">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Compare Your Lead Costs</h3>
                    <p className="text-sm text-muted-foreground">Use our ROI Calculator to see how RehabLookup compares to Google Ads & Rehabs.com</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-primary shrink-0 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-10 bg-muted/30">
          <div className="container">
            <div className="mx-auto max-w-3xl rounded-2xl border border-accent/20 bg-gradient-to-r from-accent/5 via-card to-accent/10 p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-accent/10 rounded-full blur-3xl" />
              <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 shrink-0">
                    <MessageSquare className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-bold text-foreground mb-1">Still Have Questions?</h2>
                    <p className="text-sm text-muted-foreground">Our provider support team is here to help.</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 ml-13 md:ml-0">
                  <Link to="/provider-support">
                    <Button className="gap-2 font-semibold">
                      Contact Support <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/providers/resources">
                    <Button variant="outline" className="font-semibold">
                      Resources
                    </Button>
                  </Link>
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
