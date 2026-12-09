/**
 * Legal configuration — the ONE place to fill in your business details.
 * Bump LEGAL_VERSION whenever the Terms / Privacy / EULA change materially:
 * signed-in users are then asked to accept the new version.
 *
 * These documents are drafts; have a lawyer in your country review them.
 */
export const LEGAL = {
  product: "VirusGuard 2026",
  /** Your registered business or personal legal name. */
  operator: process.env.NEXT_PUBLIC_LEGAL_OPERATOR || "[Operator legal name]",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "[contact email]",
  /** Country / state whose law governs the agreements. */
  jurisdiction: process.env.NEXT_PUBLIC_LEGAL_JURISDICTION || "[country]",
  website: "https://anitvirusclean.vercel.app",
  version: "2026-12-09",
  effectiveDate: "9 December 2026",
} as const;

export const LEGAL_VERSION = LEGAL.version;

export const LEGAL_DOCS = [
  { slug: "terms", title: "Terms and Conditions" },
  { slug: "eula", title: "End User Licence Agreement" },
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "cookies", title: "Cookie Policy" },
] as const;
