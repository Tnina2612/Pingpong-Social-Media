import type { HtmlTagDescriptor, Plugin } from "vite";

/** Public routes that search engines may index. Everything else requires an account. */
const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/signup",
  "/privacy-policy",
  "/terms-of-service",
  "/support",
];

const PRIVATE_PREFIXES = [
  "/homepage",
  "/onboarding",
  "/verify-otp",
  "/reset-password-otp",
  "/oauth/",
  "/api/",
];

const normalizeSiteUrl = (value?: string) => {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return undefined;
  if (!/^https?:\/\//.test(trimmed)) {
    throw new Error(`VITE_PUBLIC_SITE_URL must be an absolute URL, received "${value}"`);
  }
  return trimmed;
};

/**
 * Adds crawl and social-sharing metadata that needs the public origin:
 * canonical/og:url/og:image tags, robots.txt, and sitemap.xml. Without a site URL only a
 * robots.txt is emitted, because relative sharing URLs are ignored by most crawlers.
 */
export const seoPlugin = (siteUrlInput?: string): Plugin => {
  const siteUrl = normalizeSiteUrl(siteUrlInput);

  return {
    name: "pingpong-seo",
    transformIndexHtml() {
      if (!siteUrl) return [];
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: "meta",
        attrs,
        injectTo: "head",
      });
      return [
        { tag: "link", attrs: { rel: "canonical", href: `${siteUrl}/` }, injectTo: "head" },
        meta({ property: "og:url", content: `${siteUrl}/` }),
        meta({ property: "og:image", content: `${siteUrl}/og-image.png` }),
        meta({ name: "twitter:image", content: `${siteUrl}/og-image.png` }),
      ];
    },
    generateBundle() {
      const robots = [
        "User-agent: *",
        "Allow: /",
        ...PRIVATE_PREFIXES.map((prefix) => `Disallow: ${prefix}`),
        ...(siteUrl ? ["", `Sitemap: ${siteUrl}/sitemap.xml`] : []),
        "",
      ].join("\n");
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });

      if (!siteUrl) return;
      const urls = PUBLIC_ROUTES.map(
        (route) => `  <url><loc>${siteUrl}${route === "/" ? "/" : route}</loc></url>`,
      ).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
};
