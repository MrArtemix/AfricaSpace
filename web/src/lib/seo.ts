/**
 * SEO côté client : titre, meta description, Open Graph, Twitter Cards
 * et JSON-LD Schema.org.
 *
 * NB : en V1 SPA (Vite). Les crawlers JS-capable voient les meta.
 * Le prérendu/SSG des pages publiques est prévu en S2.
 */
import { useEffect } from "react";

const SITE_NAME = "Africa Space";
const SITE_URL = "https://africaspace.africa";
const DEFAULT_IMAGE = `${SITE_URL}/og-default.png`;

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function removeJsonLd(script: HTMLScriptElement | null) {
  script?.remove();
}

export type SeoInput = {
  title: string;
  description?: string;
  image?: string | null;
  url?: string;
  type?: "website" | "article" | "profile";
  jsonLd?: Record<string, unknown>;
};

export function useSeo({
  title,
  description,
  image,
  url,
  type = "website",
  jsonLd,
}: SeoInput) {
  useEffect(() => {
    const fullTitle = `${title} — ${SITE_NAME}`;
    const prevTitle = document.title;
    const ogImage = image || DEFAULT_IMAGE;

    document.title = fullTitle;
    upsertMeta("name", "description", description ?? title);
    upsertMeta("property", "og:title", fullTitle);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta(
      "property",
      "og:locale",
      document.documentElement.lang === "en" ? "en_US" : "fr_FR",
    );
    upsertMeta("property", "og:image", ogImage);
    if (description) upsertMeta("property", "og:description", description);
    if (url) upsertMeta("property", "og:url", url);
    upsertLink("canonical", url ?? `${SITE_URL}${location.pathname}`);

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", fullTitle);
    if (description) upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", ogImage);

    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      document.title = prevTitle;
      removeJsonLd(script);
    };
  }, [title, description, image, url, type, jsonLd]);
}
