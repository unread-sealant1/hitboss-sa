import { useEffect, useMemo } from "react";
import { useSite } from "../context/SiteContext";
import { assetUrl } from "../lib/api";

type JsonLd = Record<string, unknown>;

interface SeoProps {
  /** Page title without the site suffix (the template is applied automatically). */
  title?: string;
  description?: string;
  image?: string;
  type?: "website" | "article" | "profile" | "music.album" | "music.musician" | "music.playlist";
  /** Canonical path beginning with "/" (query strings are ignored). */
  path?: string;
  noIndex?: boolean;
  jsonLd?: JsonLd | JsonLd[] | null;
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  // Reuse the static tag from index.html when present so the head never holds duplicates.
  let el =
    document.head.querySelector<HTMLMetaElement>(`meta[data-seo="${key}"]`) ??
    document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]:not([data-seo])`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("data-seo", key);
  el.setAttribute("content", content);
}

function upsertCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[data-seo="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    el.setAttribute("data-seo", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/** Resolves a site path, upload path or absolute URL into an absolute URL. */
export function absoluteUrl(pathOrUrl: string, base: string): string {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const resolved = assetUrl(pathOrUrl);
  if (/^https?:\/\//i.test(resolved)) return resolved;
  const origin = base.replace(/\/+$/, "");
  return `${origin}${resolved.startsWith("/") ? resolved : `/${resolved}`}`;
}

/** Public site origin from SEO settings, falling back to the current origin in the browser. */
export function useSiteOrigin(): string {
  const { settings } = useSite();
  const configured = settings.seo.siteUrl.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}

/**
 * Declarative document head manager: title, meta description, Open Graph,
 * Twitter card, canonical link and JSON-LD structured data.
 */
export function Seo({ title, description, image, type = "website", path, noIndex = false, jsonLd = null }: SeoProps) {
  const { settings } = useSite();
  const seo = settings.seo;
  const origin = useSiteOrigin();

  const json = useMemo(() => {
    if (!jsonLd) return "";
    const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    return JSON.stringify(items.map((item) => ({ "@context": "https://schema.org", ...item })));
  }, [jsonLd]);

  const fullTitle = title ? seo.titleTemplate.replace("%s", title) : seo.defaultTitle;
  const desc = description || seo.description;
  const canonicalPath = path ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const canonical = `${origin}${canonicalPath === "/" ? "/" : `/${canonicalPath.replace(/^\/+|\/+$/g, "")}`}`;
  const imageAbs = absoluteUrl(image || seo.ogImage || "/assets/images/og-image.jpg", origin);

  useEffect(() => {
    document.title = fullTitle;
    upsertMeta("name", "description", desc);
    upsertMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");
    upsertMeta("property", "og:title", fullTitle);
    upsertMeta("property", "og:description", desc);
    upsertMeta("property", "og:image", imageAbs);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:site_name", settings.site.brandName || "Hitboss SA");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", fullTitle);
    upsertMeta("name", "twitter:description", desc);
    upsertMeta("name", "twitter:image", imageAbs);
    if (seo.keywords.length) upsertMeta("name", "keywords", seo.keywords.join(", "));
    upsertCanonical(noIndex ? null : canonical);
  }, [fullTitle, desc, imageAbs, canonical, type, noIndex, seo.keywords, settings.site.brandName]);

  useEffect(() => {
    const existing = document.getElementById("seo-jsonld");
    if (!json) {
      existing?.remove();
      return;
    }
    const script = (existing as HTMLScriptElement | null) ?? document.createElement("script");
    script.id = "seo-jsonld";
    script.setAttribute("type", "application/ld+json");
    script.textContent = json;
    if (!existing) document.head.appendChild(script);
  }, [json]);

  return null;
}
