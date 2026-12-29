/**
 * Welcome modal copy. Lives in /lib so marketing can iterate
 * without touching component code.
 */

export interface ModalSection {
  label: string;
  href: string;
  description: string;
}

/** Sourced from the actual ProviderSidebar tile labels. */
export const DASHBOARD_SECTIONS: ModalSection[] = [
  { label: "Dashboard", href: "/provider/dashboard", description: "Lead volume, recent activity, and quick stats at a glance." },
  { label: "Leads",     href: "/provider/inquiries", description: "Inbox of inquiries from families. Reply within 24 hours to keep your response score up." },
  { label: "My Listing",href: "/provider/listings",  description: "Edit photos, services, insurance, and the description that families see." },
  { label: "Analytics", href: "/provider/analytics", description: "Profile views, search appearances, and where your inquiries are coming from." },
  { label: "Reviews",   href: "/provider/reviews",   description: "Verified reviews from past clients + your replies." },
  { label: "Subscription", href: "/provider/billing", description: "Plan, payment method, invoices, and Featured slot management." },
];

export const WELCOME_COPY = {
  freeOffer: {
    eyebrow: "Pro plan",
    title: "Upgrade to Pro — $99/month",
    body:
      "10 photos, 1 facility video, lead analytics, " +
      "and dedicated support. Cancel anytime.",
    cta: "Upgrade to Pro",
  },
  proOffer: {
    eyebrow: "Featured add-on",
    title: "Stand out with the Featured add-on",
    body:
      "A labeled advertising spot on the homepage and your state directory, separate from the regular list.",
    cta: "Add Featured",
  },
};
