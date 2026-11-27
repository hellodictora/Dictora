export const LEGAL_DRAFT_VERSION = "2026-10-30-draft";
export const legalPages = {
  terms: {
    title: "Terms of Service",
    sections: [
      "Operator identity and contact details",
      "Eligibility and account responsibilities",
      "Marketplace booking and gig rules",
      "Fees, payments and taxes",
      "Disputes and governing law",
      "Changes and effective date",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      "Controller identity and privacy contact",
      "Personal information collected and purposes",
      "Lawful basis and retention periods",
      "Service partners and international transfers",
      "Access, correction and deletion requests",
      "Security and incident contact",
    ],
  },
  "artist-agreement": {
    title: "Artist Agreement",
    sections: [
      "Artist identity and independent status",
      "Listing accuracy and performance obligations",
      "Insurance and required documentation",
      "Payout timing and permitted deductions",
      "Cancellation and substitution",
      "Disputes and effective date",
    ],
  },
  cancellation: {
    title: "Cancellation Policy",
    sections: [
      "Client cancellation windows",
      "Artist cancellations and substitutions",
      "Refund eligibility and calculation",
      "Weather, force majeure and venue changes",
      "Dispute review and appeals",
      "Policy effective date",
    ],
  },
  cookies: {
    title: "Cookie Notice",
    sections: [
      "Essential account and security storage",
      "Optional analytics and advertising choices",
      "Cookie inventory and retention",
      "Consent withdrawal and browser controls",
      "Contact details and effective date",
    ],
  },
} as const;
export type LegalSlug = keyof typeof legalPages;
export function getLegalPage(slug: string) {
  return Object.hasOwn(legalPages, slug) ? legalPages[slug as LegalSlug] : undefined;
}
