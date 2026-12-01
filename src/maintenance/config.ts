/**
 * JnB Power Tools: maintenance page configuration.
 *
 * Everything an editor may want to change lives in THIS file. Contact details
 * are pulled from src/data/business.ts (the site's single source of truth), so
 * they never drift from the main website.
 *
 * Maintenance mode itself is switched with the MAINTENANCE_MODE environment
 * variable (see MAINTENANCE.md), not from here.
 */
import { BUSINESS, SITE_URL } from "../data/business";

export type MaintenanceState = "scheduled" | "unavailable" | "restoring";

/** Default wording for each of the three page states. */
export const STATE_CONTENT: Record<
  MaintenanceState,
  { statusLabel: string; title: string; message: string }
> = {
  scheduled: {
    statusLabel: "Scheduled maintenance",
    title: "We'll Be Back Soon.",
    message:
      "We're carrying out planned maintenance on our website to give you a better experience. We'll be back as soon as the work is complete.",
  },
  unavailable: {
    statusLabel: "Temporarily unavailable",
    title: "We'll Be Back Soon.",
    message:
      "We're currently making improvements to our website to provide you with a better experience. Our website is temporarily unavailable.",
  },
  restoring: {
    statusLabel: "Services being restored",
    title: "We're Getting Things Back Up.",
    message:
      "We're restoring our services. The website isn't fully available yet, and we'll update this page as soon as it is.",
  },
};

export const maintenanceConfig = {
  /** "scheduled" | "unavailable" | "restoring". Env override: MAINTENANCE_STATE */
  state: "unavailable" as MaintenanceState,

  businessName: BUSINESS.shortName,
  /** Shown beside the logo mark. */
  businessSubtitle: "& Digital Electronics",
  /** Text inside the orange logo mark (the site has no logo image file). */
  logoMark: "JnB",

  /** Leave null to use the default wording for the current state. */
  title: null as string | null,
  message: null as string | null,

  /** Shown in the status list. Env override: MAINTENANCE_REASON */
  reason: "Website maintenance",

  /**
   * Estimated return, ISO 8601 with offset, e.g. "2026-12-02T09:00:00+03:00".
   * null hides the line. A time already in the past is hidden automatically.
   * Env override: MAINTENANCE_ETA
   */
  estimatedReturn: null as string | null,

  /**
   * When this page was last updated, ISO 8601 with offset. null hides the line.
   * Set it when you switch maintenance on. Env override: MAINTENANCE_UPDATED
   */
  lastUpdated: null as string | null,

  /** Display time zone for the dates above. */
  timeZone: "Africa/Nairobi",

  /** Contact details come from src/data/business.ts. Set "" to hide one. */
  showContact: true,
  email: BUSINESS.email as string,
  phone: BUSINESS.phone as string, // digits only, international format
  whatsapp: BUSINESS.whatsapp as string, // digits only, international format

  /** Social links are hidden unless enabled AND the URL is a real https URL. */
  showSocialLinks: false,
  socials: {
    facebook: BUSINESS.socials.facebook as string,
    instagram: BUSINESS.socials.instagram as string,
    twitter: BUSINESS.socials.twitter as string,
  },

  footerNote: "Our website is undergoing maintenance.",

  /** "light" matches the live site. "dark" is available. */
  theme: "light" as "light" | "dark",

  /**
   * Seconds sent in the Retry-After header. Search engines treat a 503 plus
   * Retry-After as "temporary, come back later", which protects your rankings.
   */
  retryAfterSeconds: 3600,

  /**
   * Adds <meta name="robots" content="noindex">. Leave false for short
   * maintenance windows: the 503 status already tells Google it is temporary.
   * See MAINTENANCE.md for the SEO trade-off.
   */
  noindex: false,

  /** Used for canonical/Open Graph tags and the share image. */
  siteUrl: SITE_URL,
  description:
    "JnB Power Tools & Digital Electronics is temporarily offline for maintenance and will be back soon.",
  shareImage: "/images/site/jnb-shop-interior.jpg",
};

export type MaintenanceConfig = typeof maintenanceConfig;
