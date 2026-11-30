import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { getFriendlyMessageForError } from "@/lib/contracts/friendly-error-messages";
import {
  Mail,
  Clock,
  Send,
  CheckCircle,
  MessageSquare,
  Shield,
  ArrowRight,
  Users,
  Heart,
  Globe,
  Headphones,
  Search,
} from "lucide-react";
import { BreadcrumbNav } from "@/components/seo/BreadcrumbNav";
import { TOPIC_HERO_IMAGES } from "@/data/locationImages";
import { PageFAQ } from "@/components/seo/PageFAQ";
import { contactFaqs } from "@/data/pageFaqs";

const contactMethods = [
  {
    icon: Mail,
    title: "Email Support",
    value: "help@rehablookup.com",
    description: "Response within 1-2 business days",
    href: "mailto:help@rehablookup.com",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    icon: Clock,
    title: "Business Hours",
    value: "Mon-Fri 9am-5pm EST",
    description: "Email support during business hours",
    gradient: "from-violet-500 to-purple-500",
  },
  {
    icon: Globe,
    title: "Service Coverage",
    value: "All 50 States",
    description: "Nationwide treatment directory",
    gradient: "from-emerald-500 to-teal-500",
  },
];

const VALID_SUBJECTS = ["general", "listing", "feedback", "technical", "other"];

const sanitizeText = (str: string, maxLen: number): string =>
  str.replace(/<[^>]*>/g, "").replace(/javascript:/gi, "").replace(/data:/gi, "").trim().slice(0, maxLen);

const Contact = () => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const lastSubmitRef = useRef<number>(0);
  const [honeypot, setHoneypot] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check
    if (honeypot) return;

    // Rate limit: 10s cooldown
    const now = Date.now();
    if (now - lastSubmitRef.current < 10_000) {
      toast({ title: "Please wait", description: "You can only submit once every 10 seconds.", variant: "destructive" });
      return;
    }

    // Client-side validation
    const cleanName = sanitizeText(formData.name, 100);
    const cleanEmail = formData.email.trim().slice(0, 255);
    const cleanMessage = sanitizeText(formData.message, 5000);

    if (!cleanName || cleanName.length < 2) {
      toast({ title: "Invalid name", description: "Please enter a valid name (2-100 characters).", variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    if (!VALID_SUBJECTS.includes(formData.subject)) {
      toast({ title: "Invalid subject", description: "Please select a valid subject.", variant: "destructive" });
      return;
    }
    if (!cleanMessage || cleanMessage.length < 10) {
      toast({ title: "Message too short", description: "Please enter at least 10 characters.", variant: "destructive" });
      return;
    }

    lastSubmitRef.current = now;
    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke("send-contact-form", {
        body: { name: cleanName, email: cleanEmail, subject: formData.subject, message: cleanMessage },
      });

      if (error) throw error;
      if (data && typeof data === "object" && (data as { success?: boolean }).success === false) {
        const friendly = await getFriendlyMessageForError(data);
        toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
        return;
      }

      setIsSubmitted(true);
      toast({
        title: "Message Sent",
        description: "We'll get back to you within 1-2 business days.",
      });
    } catch (error) {
      console.error("Contact form error:", error);
      const friendly = await getFriendlyMessageForError(error);
      toast({
        title: friendly.title,
        description: friendly.description,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <SEO
        title="Contact RehabLookup - 24/7 Treatment Help"
        description="Contact our specialists for help finding addiction treatment. Get confidential assistance locating the right rehab center for you or a loved one."
        canonical="/contact"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          "name": "Contact RehabLookup",
          "description": "Contact our specialists for help finding addiction treatment.",
          "url": "https://rehablookup.com/contact",
          "mainEntity": {
            "@type": "Organization",
            "name": "RehabLookup",
            "url": "https://rehablookup.com",
            "contactPoint": {
              "@type": "ContactPoint",
              "contactType": "customer service",
              "availableLanguage": "English",
            },
          },
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Contact", url: "/contact" },
        ]}
      />
      
      {/* Hero — CONTACT. Smaller than State per the brief. Distinct
          accent: slate→accent gradient signals "talk to a human" warm
          touch. */}
      <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-br from-slate-950 via-slate-900 to-accent/45">
        <img
          width={1920}
          height={1080}
          src={TOPIC_HERO_IMAGES.support}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-slate-950/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,255,255,0.06),_transparent_55%)]" />

        <div className="container relative z-10 py-6 md:py-8">
          <BreadcrumbNav
            className="mb-3 [&_*]:!text-white/70 [&_a:hover]:!text-white"
            items={[{ label: "Contact" }]}
          />
          <div className="text-center">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm ring-1 ring-accent/25">
              <MessageSquare className="h-3 w-3" />
              Get in Touch
            </div>
            <h1 className="mb-2 font-display text-2xl md:text-3xl lg:text-4xl font-bold text-white">
              Contact Us
            </h1>
            <p className="text-sm md:text-base text-white/80 max-w-xl mx-auto">
              Have questions about finding treatment? We're here to help.
            </p>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="border-b border-border bg-card py-5 md:py-6 px-4 md:px-6">
        <div className="container">
          <div className="flex flex-wrap items-center justify-center gap-6 text-base md:gap-10 lg:gap-12 md:text-sm lg:text-base">
            <div className="flex items-center gap-2.5 md:gap-3 text-muted-foreground">
              <Shield className="h-5 w-5 md:h-6 md:w-6 text-accent" />
              <span>Confidential</span>
            </div>
            <div className="flex items-center gap-2.5 md:gap-3 text-muted-foreground">
              <Headphones className="h-5 w-5 md:h-6 md:w-6 text-accent" />
              <span>24/7 Available</span>
            </div>
            <div className="flex items-center gap-2.5 md:gap-3 text-muted-foreground">
              <Users className="h-5 w-5 md:h-6 md:w-6 text-accent" />
              <span>Expert Support</span>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Methods Cards */}
      <section className="py-6 md:py-8 lg:py-10 bg-gradient-to-b from-background to-muted/30">
        <div className="container">
          <div className="grid gap-4 md:gap-5 md:grid-cols-3 max-w-4xl lg:max-w-5xl mx-auto">
            {contactMethods.map((method, index) => (
              <div
                key={method.title}
                className="group relative animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {method.href ? (
                  <a 
                    href={method.href}
                    className="block h-full rounded-xl md:rounded-2xl bg-card border border-border/50 p-4 md:p-5 hover:border-accent/30 hover:shadow-md transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 md:gap-4 mb-2 md:mb-3">
                      <div className={`flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-gradient-to-br ${method.gradient} shadow-sm`}>
                        <method.icon className="h-4 w-4 md:h-5 md:w-5 text-white" />
                      </div>
                      <h3 className="text-sm md:text-base font-medium text-muted-foreground">{method.title}</h3>
                    </div>
                    <p className="font-display text-base md:text-lg font-bold text-foreground mb-0.5 md:mb-1">{method.value}</p>
                    <p className="text-xs md:text-sm text-muted-foreground">{method.description}</p>
                  </a>
                ) : (
                  <div className="h-full rounded-xl md:rounded-2xl bg-card border border-border/50 p-4 md:p-5">
                    <div className="flex items-center gap-3 md:gap-4 mb-2 md:mb-3">
                      <div className={`flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-gradient-to-br ${method.gradient} shadow-sm`}>
                        <method.icon className="h-4 w-4 md:h-5 md:w-5 text-white" />
                      </div>
                      <h3 className="text-sm md:text-base font-medium text-muted-foreground">{method.title}</h3>
                    </div>
                    <p className="font-display text-base md:text-lg font-bold text-foreground mb-0.5 md:mb-1">{method.value}</p>
                    <p className="text-xs md:text-sm text-muted-foreground">{method.description}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Contact Section */}
      <section className="section-padding">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16 max-w-6xl mx-auto">
            {/* Contact Form */}
            <div className="order-2 lg:order-1 animate-fade-in" style={{ animationDelay: "0.1s" }}>
              <div className="rounded-3xl border border-border bg-card p-8 md:p-10 shadow-elevated relative overflow-hidden">
                {/* Decorative corner */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-accent/10 to-transparent rounded-bl-full" />
                
                <div className="relative">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent/80 shadow-lg">
                      <Send className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-foreground">
                        Send Us a Message
                      </h3>
                      <p className="text-sm text-muted-foreground">We'll respond within 1-2 business days</p>
                    </div>
                  </div>

                  {isSubmitted ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20">
                        <CheckCircle className="h-10 w-10 text-emerald-500" />
                      </div>
                      <h4 className="mb-3 font-display text-2xl font-bold text-foreground">
                        Message Received!
                      </h4>
                      <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
                        Thank you for contacting us. We'll respond within 1-2 business days.
                      </p>
                      <Link to="/locations">
                        <Button variant="outline" className="gap-2 h-12 px-6">
                          Find Treatment Centers
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                      {/* Honeypot - hidden from real users */}
                      <input
                        type="text"
                        name="website_url"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        className="absolute -left-[9999px] opacity-0 h-0 w-0"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                      />
                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-medium text-foreground">
                            Full Name <span className="text-destructive">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            placeholder="Your name"
                            className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all duration-200"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium text-foreground">
                            Email Address <span className="text-destructive">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            maxLength={255}
                            value={formData.email}
                            onChange={(e) =>
                              setFormData({ ...formData, email: e.target.value })
                            }
                            placeholder="you@example.com"
                            className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all duration-200"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-foreground">
                          Subject <span className="text-destructive">*</span>
                        </label>
                        <select
                          required
                          value={formData.subject}
                          onChange={(e) =>
                            setFormData({ ...formData, subject: e.target.value })
                          }
                          className="h-12 w-full appearance-none rounded-xl border border-input bg-background px-4 text-base text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all duration-200"
                        >
                          <option value="">Select a subject</option>
                          <option value="general">General Question</option>
                          <option value="listing">Facility Listing</option>
                          <option value="feedback">Feedback</option>
                          <option value="technical">Technical Issue</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-foreground">
                          Message <span className="text-destructive">*</span>
                        </label>
                        <textarea
                          required
                          maxLength={5000}
                          value={formData.message}
                          onChange={(e) =>
                            setFormData({ ...formData, message: e.target.value })
                          }
                          placeholder="How can we help you?"
                          rows={5}
                          className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all duration-200"
                        />
                        <p className="text-xs text-muted-foreground text-right mt-1">{formData.message.length}/5000</p>
                      </div>

                      <Button
                        type="submit"
                        size="lg"
                        className="w-full gap-2 h-14 text-base font-semibold bg-gradient-to-r from-accent to-accent/90 hover:from-accent/95 hover:to-accent/85 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="h-5 w-5" />
                            Send Message
                          </>
                        )}
                      </Button>

                      <p className="text-xs text-muted-foreground text-center leading-relaxed">
                        By submitting, you agree to our{" "}
                        <Link to="/privacy-policy" className="underline hover:text-foreground">Privacy Policy</Link>{" "}and{" "}
                        <Link to="/terms-of-service" className="underline hover:text-foreground">Terms</Link>. We'll only use your information to respond to your inquiry.
                      </p>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Info Cards */}
            <div className="order-1 lg:order-2 space-y-6 animate-fade-in">
              {/* Quick Help Card */}
              <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/5 to-accent/10 p-6 relative overflow-hidden">
                {/* Decorative element */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-accent/10 rounded-full blur-2xl" />
                
                <div className="relative flex flex-col gap-4 md:flex-row md:items-start">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent/80 shadow-lg">
                    <Heart className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h4 className="mb-2 font-display text-lg font-bold text-foreground">
                      Looking for Treatment Help?
                    </h4>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      For immediate treatment assistance, our specialists are ready to help you find the right care.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Link to="/search-results">
                        <Button size="sm" className="gap-2 h-10">
                          <Search className="h-4 w-4" />
                          Search Centers
                        </Button>
                      </Link>
                      <Link to="/locations">
                        <Button variant="outline" size="sm" className="gap-2 h-10">
                          Search Centers
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* FAQ Teaser */}
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted">
                    <MessageSquare className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-foreground mb-1">
                      Have Common Questions?
                    </h4>
                    <p className="text-sm text-muted-foreground mb-3">
                      Check our FAQ page for quick answers to frequently asked questions.
                    </p>
                    <Link to="/faq" className="text-sm font-medium text-accent hover:underline inline-flex items-center gap-1">
                      Visit FAQ Page
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PageFAQ
        faqs={contactFaqs}
        title="Contact & Support FAQs"
        description="Quick answers about reaching RehabLookup, response times, and how to get treatment help."
        className="border-t border-border bg-muted/30"
      />

    </Layout>
  );
};

export default Contact;
