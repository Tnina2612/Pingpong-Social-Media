/**
 * Verified inventory of every cookie and browser-storage entry Pingpong sets.
 *
 * Audited 2026-12-01 against the client (src/), the API (server/src/), and the
 * bundled SDKs. Every entry is strictly necessary, so the cookie notice is
 * informational only and does not collect consent.
 *
 * Before adding a Functional, Analytics, or Marketing cookie, local-storage key,
 * or tracking script, build consent gating so it is not set until the user opts
 * in, then add it here and bump STORAGE_NOTICE_VERSION so returning visitors see
 * the updated notice.
 */

export type StorageCategoryId = "essential" | "functional" | "analytics" | "marketing";

export type BrowserStorageItem = {
  name: string;
  kind: "Cookie" | "Local storage";
  provider: string;
  category: StorageCategoryId;
  purpose: string;
  duration: string;
};

export type StorageCategory = {
  id: StorageCategoryId;
  label: string;
  description: string;
};

export type CookielessService = {
  name: string;
  purpose: string;
};

export const STORAGE_NOTICE_KEY = "pingpong-storage-notice";

/** Change this whenever the inventory changes so the notice is shown again. */
export const STORAGE_NOTICE_VERSION = "2026-12-01";

export const STORAGE_NOTICE_REVIEWED_LABEL = "December 1, 2026";

export const storageCategories: StorageCategory[] = [
  {
    id: "essential",
    label: "Essential",
    description:
      "Keeps you signed in, protects token refresh, and remembers that you have read this notice. Pingpong cannot work without these, so they cannot be turned off.",
  },
  {
    id: "functional",
    label: "Functional",
    description:
      "Pingpong does not save optional preferences, such as theme or language, in your browser.",
  },
  {
    id: "analytics",
    label: "Analytics",
    description:
      "No product-analytics, session-replay, or usage-tracking tools. Error monitoring sets no cookies and stores nothing on your device.",
  },
  {
    id: "marketing",
    label: "Marketing",
    description: "No advertising networks, tracking pixels, or cross-site tracking.",
  },
];

export const browserStorageItems: BrowserStorageItem[] = [
  {
    name: "refreshToken",
    kind: "Cookie",
    provider: "Pingpong API",
    category: "essential",
    purpose:
      "Renews your sign-in securely. It is HTTP-only, strict same-site, sent only to the token-refresh endpoint, and secure in production.",
    duration:
      "Until your browser session ends or you log out. The token inside expires after 7 days by default.",
  },
  {
    name: "auth-storage",
    kind: "Local storage",
    provider: "Pingpong",
    category: "essential",
    purpose:
      "Holds your access token and basic account details so you stay signed in between pages.",
    duration: "Cleared when you log out, or when you clear site data.",
  },
  {
    name: STORAGE_NOTICE_KEY,
    kind: "Local storage",
    provider: "Pingpong",
    category: "essential",
    purpose: "Remembers that you dismissed this notice so it is not shown on every visit.",
    duration: "Until you clear site data. Shown again if this notice changes.",
  },
];

export const cookielessServices: CookielessService[] = [
  {
    name: "Sentry",
    purpose:
      "Error and performance monitoring, plus feedback you choose to send. It collects no cookies, headers, or request bodies.",
  },
  {
    name: "Google",
    purpose:
      "Loads interface fonts. If you choose Google sign-in, Google's own page may set its cookies under its policy.",
  },
  {
    name: "Cloudinary",
    purpose: "Hosts and delivers uploaded images and videos.",
  },
  {
    name: "DiceBear",
    purpose: "Provides fallback profile pictures for posts by people without an avatar.",
  },
];

export const countItemsInCategory = (category: StorageCategoryId) =>
  browserStorageItems.filter((item) => item.category === category).length;
