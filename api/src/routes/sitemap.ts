/**
 * Sitemap XML dynamique (SEO, Phase 8.3).
 *
 * Génère un sitemap.xml avec toutes les entités vérifiées et les événements.
 * Route : GET /sitemap.xml
 */
import { eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db";
import { entity, event, program } from "../db/schema/business";

const SITE_URL = "https://africaspace.africa";

export const sitemapRoutes = new Hono().get("/sitemap.xml", async (c) => {
  const [entities, events, programs] = await Promise.all([
    db
      .select({ slug: entity.slug, updatedAt: entity.updatedAt })
      .from(entity)
      .where(eq(entity.verified, true))
      .orderBy(sql`${entity.updatedAt} DESC`),
    db
      .select({ id: event.id, updatedAt: event.updatedAt })
      .from(event)
      .where(eq(event.status, "approved"))
      .orderBy(sql`${event.updatedAt} DESC`),
    db
      .select({ slug: program.slug, updatedAt: program.updatedAt })
      .from(program)
      .where(eq(program.moderationStatus, "approved"))
      .orderBy(sql`${program.updatedAt} DESC`),
  ]);

  const urls: { loc: string; changefreq: string; priority: string; lastmod?: string }[] = [
    // Pages statiques
    { loc: `${SITE_URL}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_URL}/directory`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/map`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_URL}/events`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_URL}/programs`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_URL}/asa`, changefreq: "monthly", priority: "0.7" },
    // Entités
    ...entities.map((e) => ({
      loc: `${SITE_URL}/entity/${e.slug}`,
      changefreq: "weekly",
      priority: "0.6",
      lastmod: e.updatedAt?.toISOString()?.split("T")[0],
    })),
    // Événements
    ...events.map((e) => ({
      loc: `${SITE_URL}/event/${e.id}`,
      changefreq: "weekly",
      priority: "0.5",
      lastmod: e.updatedAt?.toISOString()?.split("T")[0],
    })),
    // Programmes
    ...programs.map((p) => ({
      loc: `${SITE_URL}/programs/${p.slug}`,
      changefreq: "weekly",
      priority: "0.5",
      lastmod: p.updatedAt?.toISOString()?.split("T")[0],
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  c.header("Content-Type", "application/xml; charset=utf-8");
  c.header("Cache-Control", "public, max-age=3600");
  return c.body(xml);
});
