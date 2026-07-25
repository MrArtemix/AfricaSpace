/**
 * Pulse — observatoire continental public.
 *
 *   GET  /pulse/heartbeat       vitals + deltas + last signal + next major event
 *   GET  /pulse/signals         flux multi-types (cursor), filtre axe
 *   GET  /pulse/countries       top pays par activité (strip)
 *   GET  /pulse/opportunities   radar opportunités (événements à venir)
 *   GET  /pulse/activity-geo    GeoJSON heat map Afrique
 *   GET  /pulse/compare         comparateur pays (2–3)
 *   POST /pulse/digest/email    envoi digest (admin/asa ou self)
 *   GET  /pulse/spotlight       pin AfSA actif (ou null)
 *   PUT  /pulse/spotlight       upsert pin (admin/asa)
 *   DELETE /pulse/spotlight     retire le pin
 *
 * Stockage spotlight : barometre_metric.key = "pulse_spotlight" (JSON).
 * Aucune migration dédiée.
 */
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, gt, gte, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import {
  barometreMetric,
  discovery,
  entity,
  event,
  mission,
  publication,
} from "../db/schema/business";
import { asGeoJSON } from "../lib/geojson";
import { sendPulseDigestEmail } from "../lib/mailer";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";

const SPOTLIGHT_KEY = "pulse_spotlight";
const SIGNALS_PAGE = 20;
/** Entités bulk-importées ne doivent pas noyer le flux. */
const ENTITY_SIGNAL_MAX = 3;
const ENTITY_RECENT_DAYS = 30;

const axisSchema = z.enum(["all", "trends", "launches", "policy", "research"]);
type Axis = z.infer<typeof axisSchema>;

const signalsQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(SIGNALS_PAGE),
  axis: axisSchema.default("all"),
});

const spotlightBody = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(500).optional().nullable(),
  link: z.string().min(1).max(500),
  pinnedUntil: z.string().datetime(),
});

type Spotlight = {
  title: string;
  summary: string | null;
  link: string;
  pinnedUntil: string;
  updatedAt: string;
};

type SignalType =
  | "publication"
  | "discovery"
  | "event"
  | "entity"
  | "mission";

type PulseSignal = {
  id: string;
  signalType: SignalType;
  title: string;
  summary: string | null;
  slug: string | null;
  href: string;
  occurredAt: string;
  subtype: string | null;
  imageUrl: string | null;
  entityId: string | null;
  entityName: string | null;
  entitySlug: string | null;
  entityCountry: string | null;
  entityLogoUrl: string | null;
};

/**
 * Diversifie le flux : après tri chrono, limite les runs monotypes
 * (évite 20 entités d'affilée après un import massif).
 */
function diversifySignals(items: PulseSignal[], limit: number): PulseSignal[] {
  const out: PulseSignal[] = [];
  const used = new Set<string>();
  let lastType: string | null = null;
  let run = 0;

  // Premier passage : préfère alterner les types
  for (const item of items) {
    if (out.length >= limit + 1) break;
    const key = `${item.signalType}:${item.id}`;
    if (used.has(key)) continue;
    if (item.signalType === lastType && run >= 2) continue;
    used.add(key);
    out.push(item);
    if (item.signalType === lastType) run += 1;
    else {
      lastType = item.signalType;
      run = 1;
    }
  }

  // Compléter si besoin (ordre chrono conservé)
  if (out.length < limit + 1) {
    for (const item of items) {
      if (out.length >= limit + 1) break;
      const key = `${item.signalType}:${item.id}`;
      if (used.has(key)) continue;
      used.add(key);
      out.push(item);
    }
  }

  return out;
}

function missionAxisFilter(axis: Axis) {
  if (axis === "all" || axis === "launches" || axis === "trends") return null;
  if (axis === "research") {
    return sql`${mission.status} IN ('active', 'completed') OR ${mission.status} IS NULL`;
  }
  if (axis === "policy") return sql`false`;
  return null;
}

function parseSpotlight(raw: string | null | undefined): Spotlight | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Spotlight;
    if (!data?.title || !data?.link || !data?.pinnedUntil) return null;
    if (new Date(data.pinnedUntil).getTime() <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function pubAxisFilter(axis: Axis) {
  if (axis === "all") return null;
  if (axis === "trends") {
    return sql`${publication.type} IN ('announcement', 'press_release', 'opinion', 'article')`;
  }
  if (axis === "policy") {
    return sql`${publication.type} IN ('announcement', 'press_release', 'report')`;
  }
  if (axis === "research") {
    return sql`${publication.type} IN ('scientific', 'long_article', 'report')`;
  }
  // launches: publications rarely — only press about launches via type press_release is noisy; skip pubs
  if (axis === "launches") {
    return sql`false`;
  }
  return null;
}

function discAxisFilter(axis: Axis) {
  if (axis === "all") return null;
  // discoveryType: research | innovation | observation | mission_result | partnership
  if (axis === "research") {
    return sql`${discovery.type} IN ('research', 'observation', 'mission_result')`;
  }
  if (axis === "launches") {
    return sql`${discovery.type} = 'mission_result' OR ${discovery.domain} ILIKE '%launch%' OR ${discovery.domain} ILIKE '%orbit%'`;
  }
  if (axis === "trends") {
    return sql`${discovery.type} IN ('innovation', 'partnership', 'observation')`;
  }
  if (axis === "policy") return sql`false`;
  return null;
}

function eventAxisFilter(axis: Axis) {
  if (axis === "all") return null;
  if (axis === "launches") {
    return sql`${event.type} = 'launch' OR 'launch' = ANY(${event.tags}) OR 'major' = ANY(${event.tags})`;
  }
  if (axis === "policy") {
    return sql`${event.type} IN ('institutional', 'conference')`;
  }
  if (axis === "trends") {
    return sql`${event.type} IN ('conference', 'salon', 'hackathon', 'competition')`;
  }
  if (axis === "research") {
    return sql`${event.type} IN ('training', 'astronomical')`;
  }
  return null;
}

function entityAxisFilter(axis: Axis) {
  if (axis === "all" || axis === "trends") return null;
  if (axis === "policy") {
    return sql`${entity.type} IN ('gov_agency', 'international_org', 'ngo')`;
  }
  // launches / research: skip bare entity cards
  return sql`false`;
}

export const pulseRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()

  // ── GET /pulse/heartbeat ─────────────────────────────────────
  .get("/heartbeat", async (c) => {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      stored,
      entityCountRows,
      countryCountRows,
      agencyCountRows,
      deltaPubs24,
      deltaPubs7,
      deltaDisc24,
      deltaDisc7,
      deltaEntities24,
      deltaEntities7,
      deltaEvents7,
      nextEventRows,
      lastPub,
      lastDisc,
      lastEntity,
      lastEvent,
    ] = await Promise.all([
      db
        .select({
          key: barometreMetric.key,
          value: barometreMetric.value,
          label: barometreMetric.label,
          unit: barometreMetric.unit,
          updatedAt: barometreMetric.updatedAt,
        })
        .from(barometreMetric)
        .where(sql`${barometreMetric.key} <> ${SPOTLIGHT_KEY}`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(entity)
        .where(
          and(
            eq(entity.verified, true),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        ),
      db
        .select({ count: sql<number>`count(distinct ${entity.country})::int` })
        .from(entity)
        .where(
          and(
            eq(entity.verified, true),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(entity)
        .where(
          and(
            eq(entity.type, "gov_agency"),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(publication)
        .where(
          and(
            eq(publication.status, "approved"),
            isNotNull(publication.publishedAt),
            gte(publication.publishedAt, since24h),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(publication)
        .where(
          and(
            eq(publication.status, "approved"),
            isNotNull(publication.publishedAt),
            gte(publication.publishedAt, since7d),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(discovery)
        .where(
          and(
            eq(discovery.status, "approved"),
            isNotNull(discovery.publishedAt),
            gte(discovery.publishedAt, since24h),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(discovery)
        .where(
          and(
            eq(discovery.status, "approved"),
            isNotNull(discovery.publishedAt),
            gte(discovery.publishedAt, since7d),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(entity)
        .where(
          and(
            eq(entity.verified, true),
            gte(entity.createdAt, since24h),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(entity)
        .where(
          and(
            eq(entity.verified, true),
            gte(entity.createdAt, since7d),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(event)
        .where(
          and(
            eq(event.status, "approved"),
            gte(event.startDate, since7d),
            lt(event.startDate, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
          ),
        ),
      db
        .select({ title: event.title, startDate: event.startDate, id: event.id })
        .from(event)
        .where(
          and(
            eq(event.status, "approved"),
            gt(event.startDate, sql`now()`),
            or(sql`'major' = ANY(${event.tags})`, eq(event.type, "launch")),
          ),
        )
        .orderBy(event.startDate)
        .limit(1),
      db
        .select({
          id: publication.id,
          title: publication.title,
          slug: publication.slug,
          occurredAt: publication.publishedAt,
          signalType: sql<string>`'publication'`.as("st"),
        })
        .from(publication)
        .where(
          and(eq(publication.status, "approved"), isNotNull(publication.publishedAt)),
        )
        .orderBy(desc(publication.publishedAt))
        .limit(1),
      db
        .select({
          id: discovery.id,
          title: discovery.title,
          slug: discovery.slug,
          occurredAt: discovery.publishedAt,
          signalType: sql<string>`'discovery'`.as("st"),
        })
        .from(discovery)
        .where(and(eq(discovery.status, "approved"), isNotNull(discovery.publishedAt)))
        .orderBy(desc(discovery.publishedAt))
        .limit(1),
      db
        .select({
          id: entity.id,
          title: entity.name,
          slug: entity.slug,
          occurredAt: entity.createdAt,
          signalType: sql<string>`'entity'`.as("st"),
        })
        .from(entity)
        .where(
          and(
            eq(entity.verified, true),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          ),
        )
        .orderBy(desc(entity.createdAt))
        .limit(1),
      db
        .select({
          id: event.id,
          title: event.title,
          slug: event.id,
          occurredAt: event.createdAt,
          signalType: sql<string>`'event'`.as("st"),
        })
        .from(event)
        .where(eq(event.status, "approved"))
        .orderBy(desc(event.createdAt))
        .limit(1),
    ]);

    const candidates = [
      ...lastPub,
      ...lastDisc,
      ...lastEntity,
      ...lastEvent,
    ].filter((x) => x.occurredAt);

    candidates.sort(
      (a, b) => (b.occurredAt?.getTime() ?? 0) - (a.occurredAt?.getTime() ?? 0),
    );
    const last = candidates[0] ?? null;

    const byKey = Object.fromEntries(stored.map((m) => [m.key, m]));
    const num = (key: string) => {
      const v = byKey[key]?.value;
      if (v == null) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };

    const entitiesLive = entityCountRows[0]?.count ?? 0;
    const countriesLive = countryCountRows[0]?.count ?? 0;
    const agenciesLive = agencyCountRows[0]?.count ?? 0;

    const signals24h =
      (deltaPubs24[0]?.count ?? 0) +
      (deltaDisc24[0]?.count ?? 0) +
      (deltaEntities24[0]?.count ?? 0);
    const signals7d =
      (deltaPubs7[0]?.count ?? 0) +
      (deltaDisc7[0]?.count ?? 0) +
      (deltaEntities7[0]?.count ?? 0);

    const next = nextEventRows[0] ?? null;

    return c.json({
      vitals: {
        entities: entitiesLive,
        countries: num("countries_with_program") ?? num("global_countries_count") ?? countriesLive,
        satellites: num("satellites_active") ?? 0,
        agencies: num("asaf_agencies_count") ?? agenciesLive,
      },
      metrics: stored.map((m) => ({
        key: m.key,
        value: m.value,
        label: m.label,
        unit: m.unit,
        updatedAt: m.updatedAt,
      })),
      deltas: {
        signals24h,
        signals7d,
        publications24h: deltaPubs24[0]?.count ?? 0,
        publications7d: deltaPubs7[0]?.count ?? 0,
        discoveries24h: deltaDisc24[0]?.count ?? 0,
        discoveries7d: deltaDisc7[0]?.count ?? 0,
        entities24h: deltaEntities24[0]?.count ?? 0,
        entities7d: deltaEntities7[0]?.count ?? 0,
        eventsWindow7d: deltaEvents7[0]?.count ?? 0,
      },
      lastSignal: last
        ? {
            id: last.id,
            signalType: last.signalType,
            title: last.title,
            slug: last.slug,
            occurredAt: last.occurredAt!.toISOString(),
          }
        : null,
      nextMajorEvent: next
        ? {
            id: next.id,
            title: next.title,
            startDate: next.startDate.toISOString(),
          }
        : null,
      updatedAt: new Date().toISOString(),
    });
  })

  // ── GET /pulse/signals ───────────────────────────────────────
  .get("/signals", zValidator("query", signalsQuery), async (c) => {
    const q = c.req.valid("query");
    const axis = q.axis;
    const cursorDate = q.cursor ? new Date(q.cursor) : null;
    const fetchLimit = q.limit + 1;
    const entitySince = new Date(
      Date.now() - ENTITY_RECENT_DAYS * 24 * 60 * 60 * 1000,
    );

    const pubConds = [
      eq(publication.status, "approved"),
      isNotNull(publication.publishedAt),
    ];
    const pubAxis = pubAxisFilter(axis);
    if (pubAxis) pubConds.push(pubAxis);
    if (cursorDate) pubConds.push(lt(publication.publishedAt, cursorDate));

    const discConds = [
      eq(discovery.status, "approved"),
      isNotNull(discovery.publishedAt),
    ];
    const discAxis = discAxisFilter(axis);
    if (discAxis) discConds.push(discAxis);
    if (cursorDate) discConds.push(lt(discovery.publishedAt, cursorDate));

    const eventConds = [eq(event.status, "approved")];
    const evAxis = eventAxisFilter(axis);
    if (evAxis) eventConds.push(evAxis);
    if (cursorDate) eventConds.push(lt(event.createdAt, cursorDate));

    const entityConds = [
      eq(entity.verified, true),
      isNull(entity.suspendedAt),
      isNull(entity.archivedAt),
      gte(entity.createdAt, entitySince),
    ];
    const entAxis = entityAxisFilter(axis);
    if (entAxis) entityConds.push(entAxis);
    if (cursorDate) entityConds.push(lt(entity.createdAt, cursorDate));

    const missionConds = [sql`true`];
    const mAxis = missionAxisFilter(axis);
    if (mAxis) missionConds.push(mAxis);
    if (cursorDate) missionConds.push(lt(mission.createdAt, cursorDate));

    const [pubs, discs, events, entities, missions] = await Promise.all([
      db
        .select({
          id: publication.id,
          title: publication.title,
          summary: publication.summary,
          slug: publication.slug,
          subtype: publication.type,
          imageUrl: publication.imageUrl,
          occurredAt: publication.publishedAt,
          entityId: publication.entityId,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(publication)
        .innerJoin(entity, eq(publication.entityId, entity.id))
        .where(and(...pubConds))
        .orderBy(desc(publication.publishedAt))
        .limit(fetchLimit),
      db
        .select({
          id: discovery.id,
          title: discovery.title,
          summary: discovery.summary,
          slug: discovery.slug,
          subtype: discovery.type,
          imageUrl: discovery.imageUrl,
          occurredAt: discovery.publishedAt,
          entityId: discovery.entityId,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(discovery)
        .innerJoin(entity, eq(discovery.entityId, entity.id))
        .where(and(...discConds))
        .orderBy(desc(discovery.publishedAt))
        .limit(fetchLimit),
      db
        .select({
          id: event.id,
          title: event.title,
          summary: event.description,
          slug: event.id,
          subtype: event.type,
          imageUrl: event.imageUrl,
          occurredAt: event.createdAt,
          entityId: event.entityId,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(event)
        .leftJoin(entity, eq(event.entityId, entity.id))
        .where(and(...eventConds))
        .orderBy(desc(event.createdAt))
        .limit(fetchLimit),
      db
        .select({
          id: entity.id,
          title: entity.name,
          summary: entity.shortBio,
          slug: entity.slug,
          subtype: entity.type,
          imageUrl: entity.logoUrl,
          occurredAt: entity.createdAt,
          entityId: entity.id,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(entity)
        .where(and(...entityConds))
        .orderBy(desc(entity.createdAt))
        .limit(ENTITY_SIGNAL_MAX),
      db
        .select({
          id: mission.id,
          title: mission.name,
          summary: mission.description,
          slug: mission.id,
          subtype: mission.status,
          imageUrl: sql<string | null>`null`.as("image_url"),
          occurredAt: mission.createdAt,
          entityId: mission.entityId,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(mission)
        .innerJoin(entity, eq(mission.entityId, entity.id))
        .where(and(...missionConds))
        .orderBy(desc(mission.createdAt))
        .limit(fetchLimit),
    ]);

    const mapped: PulseSignal[] = [
      ...pubs.map((p) => ({
        id: p.id,
        signalType: "publication" as const,
        title: p.title,
        summary: p.summary,
        slug: p.slug,
        href: p.entitySlug ? `/entity/${p.entitySlug}` : `/publications`,
        occurredAt: p.occurredAt!.toISOString(),
        subtype: p.subtype,
        imageUrl: p.imageUrl,
        entityId: p.entityId,
        entityName: p.entityName,
        entitySlug: p.entitySlug,
        entityCountry: p.entityCountry,
        entityLogoUrl: p.entityLogoUrl,
      })),
      ...discs.map((d) => ({
        id: d.id,
        signalType: "discovery" as const,
        title: d.title,
        summary: d.summary,
        slug: d.slug,
        href: d.entitySlug ? `/entity/${d.entitySlug}` : `/discoveries`,
        occurredAt: d.occurredAt!.toISOString(),
        subtype: d.subtype,
        imageUrl: d.imageUrl,
        entityId: d.entityId,
        entityName: d.entityName,
        entitySlug: d.entitySlug,
        entityCountry: d.entityCountry,
        entityLogoUrl: d.entityLogoUrl,
      })),
      ...events.map((e) => ({
        id: e.id,
        signalType: "event" as const,
        title: e.title,
        summary: e.summary,
        slug: e.slug,
        href: `/event/${e.id}`,
        occurredAt: e.occurredAt.toISOString(),
        subtype: e.subtype,
        imageUrl: e.imageUrl,
        entityId: e.entityId,
        entityName: e.entityName,
        entitySlug: e.entitySlug,
        entityCountry: e.entityCountry,
        entityLogoUrl: e.entityLogoUrl,
      })),
      ...entities.map((en) => ({
        id: en.id,
        signalType: "entity" as const,
        title: en.title,
        summary: en.summary,
        slug: en.slug,
        href: `/entity/${en.slug}`,
        occurredAt: en.occurredAt.toISOString(),
        subtype: en.subtype,
        imageUrl: en.imageUrl,
        entityId: en.entityId,
        entityName: en.entityName,
        entitySlug: en.entitySlug,
        entityCountry: en.entityCountry,
        entityLogoUrl: en.entityLogoUrl,
      })),
      ...missions.map((m) => ({
        id: m.id,
        signalType: "mission" as const,
        title: m.title,
        summary: m.summary,
        slug: m.slug,
        href: m.entitySlug ? `/entity/${m.entitySlug}` : `/directory`,
        occurredAt: m.occurredAt.toISOString(),
        subtype: m.subtype,
        imageUrl: m.imageUrl,
        entityId: m.entityId,
        entityName: m.entityName,
        entitySlug: m.entitySlug,
        entityCountry: m.entityCountry,
        entityLogoUrl: m.entityLogoUrl,
      })),
    ];

    mapped.sort(
      (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    );

    const diversified = diversifySignals(mapped, q.limit);
    const hasMore = diversified.length > q.limit;
    const items = hasMore ? diversified.slice(0, q.limit) : diversified;
    const lastItem = items[items.length - 1];
    const nextCursor =
      hasMore && lastItem?.occurredAt ? lastItem.occurredAt : null;

    return c.json({ data: items, meta: { nextCursor, axis } });
  })

  // ── GET /pulse/countries ─────────────────────────────────────
  // Priorité Afrique (pulse continentale) ; codes ISO valides uniquement.
  .get("/countries", async (c) => {
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const validCountry = sql`${entity.country} ~ '^[A-Z]{2}$' AND ${entity.country} <> 'XX'`;
    const africaScope = and(
      eq(entity.continent, "Africa"),
      validCountry,
      isNull(entity.suspendedAt),
      isNull(entity.archivedAt),
    );

    const [byEntities, byPubs, byEvents] = await Promise.all([
      db
        .select({
          country: entity.country,
          count: sql<number>`count(*)::int`,
        })
        .from(entity)
        .where(africaScope)
        .groupBy(entity.country)
        .orderBy(desc(sql`count(*)`))
        .limit(40),
      db
        .select({
          country: entity.country,
          count: sql<number>`count(*)::int`,
        })
        .from(publication)
        .innerJoin(entity, eq(publication.entityId, entity.id))
        .where(
          and(
            eq(publication.status, "approved"),
            gte(publication.publishedAt, since7d),
            eq(entity.continent, "Africa"),
            validCountry,
          ),
        )
        .groupBy(entity.country),
      db
        .select({
          country: entity.country,
          count: sql<number>`count(*)::int`,
        })
        .from(event)
        .innerJoin(entity, eq(event.entityId, entity.id))
        .where(
          and(
            eq(event.status, "approved"),
            gte(event.startDate, since7d),
            eq(entity.continent, "Africa"),
            validCountry,
          ),
        )
        .groupBy(entity.country),
    ]);

    const pubMap = Object.fromEntries(byPubs.map((r) => [r.country, r.count]));
    const evtMap = Object.fromEntries(byEvents.map((r) => [r.country, r.count]));

    const countries = byEntities
      .map((row) => {
        const recent =
          (pubMap[row.country] ?? 0) + (evtMap[row.country] ?? 0);
        return {
          country: row.country,
          entities: row.count,
          recentSignals: recent,
          // Score: base directory weight + recent activity boost
          score: row.count + recent * 8,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    const maxScore = countries[0]?.score ?? 1;

    return c.json({
      data: countries.map((c) => ({
        ...c,
        intensity: Math.round((c.score / maxScore) * 100),
      })),
      meta: { windowDays: 7, scope: "africa" as const },
    });
  })

  // ── GET /pulse/opportunities ─────────────────────────────────
  .get("/opportunities", async (c) => {
    const now = new Date();
    const horizon = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        id: event.id,
        title: event.title,
        type: event.type,
        summary: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        location: event.location,
        isVirtual: event.isVirtual,
        registrationUrl: event.registrationUrl,
        tags: event.tags,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityCountry: entity.country,
      })
      .from(event)
      .leftJoin(entity, eq(event.entityId, entity.id))
      .where(
        and(
          eq(event.status, "approved"),
          gte(event.startDate, now),
          lt(event.startDate, horizon),
          or(
            eq(event.type, "launch"),
            eq(event.type, "conference"),
            eq(event.type, "hackathon"),
            eq(event.type, "competition"),
            eq(event.type, "training"),
            eq(event.type, "salon"),
            eq(event.type, "institutional"),
            sql`'opportunity' = ANY(${event.tags})`,
            sql`'major' = ANY(${event.tags})`,
          ),
        ),
      )
      .orderBy(event.startDate)
      .limit(8);

    return c.json({
      data: rows.map((r) => {
        const daysUntil = Math.max(
          0,
          Math.ceil(
            (r.startDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
          ),
        );
        return {
          id: r.id,
          title: r.title,
          type: r.type,
          summary: r.summary,
          startDate: r.startDate.toISOString(),
          endDate: r.endDate?.toISOString() ?? null,
          location: r.location,
          isVirtual: r.isVirtual,
          registrationUrl: r.registrationUrl,
          tags: r.tags,
          daysUntil,
          href: `/event/${r.id}`,
          entityName: r.entityName,
          entitySlug: r.entitySlug,
          entityCountry: r.entityCountry,
        };
      }),
      meta: { horizonDays: 90 },
    });
  })

  // ── GET /pulse/activity-geo ──────────────────────────────────
  // Points africains pour heat map Pulse (respect show_coordinates).
  .get("/activity-geo", async (c) => {
    const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        id: entity.id,
        slug: entity.slug,
        name: entity.name,
        type: entity.type,
        country: entity.country,
        asaCertified: entity.asaCertified,
        geometry: asGeoJSON<GeoJSON.Point>(entity.coordinates),
        recentPubs: sql<number>`(
          SELECT count(*)::int FROM publication p
          WHERE p.entity_id = ${entity.id}
            AND p.status = 'approved'
            AND p.published_at >= ${since30d}
        )`.as("recent_pubs"),
      })
      .from(entity)
      .where(
        and(
          eq(entity.continent, "Africa"),
          eq(entity.verified, true),
          eq(entity.showCoordinates, true),
          isNull(entity.suspendedAt),
          isNull(entity.archivedAt),
          sql`coordinates IS NOT NULL`,
          sql`${entity.country} ~ '^[A-Z]{2}$' AND ${entity.country} <> 'XX'`,
        ),
      )
      .limit(2000);

    const features = rows
      .filter((r) => r.geometry)
      .map((r) => {
        const weight =
          1 + (r.asaCertified ? 2 : 0) + Math.min(5, r.recentPubs ?? 0);
        return {
          type: "Feature" as const,
          geometry: r.geometry!,
          properties: {
            id: r.id,
            slug: r.slug,
            name: r.name,
            type: r.type,
            country: r.country,
            asaCertified: r.asaCertified,
            recentPubs: r.recentPubs ?? 0,
            weight,
          },
        };
      });

    return c.json({
      type: "FeatureCollection" as const,
      features,
      meta: { scope: "africa" as const, windowDays: 30 },
    });
  })

  // ── GET /pulse/compare ───────────────────────────────────────
  .get(
    "/compare",
    zValidator(
      "query",
      z.object({
        countries: z
          .string()
          .min(2)
          .transform((s) =>
            s
              .split(",")
              .map((c) => c.trim().toUpperCase())
              .filter((c) => /^[A-Z]{2}$/.test(c) && c !== "XX"),
          )
          .refine((arr) => arr.length >= 2 && arr.length <= 3, {
            message: "2 or 3 country codes required",
          }),
      }),
    ),
    async (c) => {
      const { countries } = c.req.valid("query");
      const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const horizon = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

      const results = await Promise.all(
        countries.map(async (cc) => {
          const base = and(
            eq(entity.country, cc),
            isNull(entity.suspendedAt),
            isNull(entity.archivedAt),
          );

          const [
            totalRows,
            agenciesRows,
            startupsRows,
            pubsRows,
            missionsRows,
            upcomingRows,
          ] = await Promise.all([
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(entity)
              .where(base),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(entity)
              .where(and(base, eq(entity.type, "gov_agency"))),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(entity)
              .where(and(base, eq(entity.type, "startup"))),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(publication)
              .innerJoin(entity, eq(publication.entityId, entity.id))
              .where(
                and(
                  eq(entity.country, cc),
                  eq(publication.status, "approved"),
                  gte(publication.publishedAt, since7d),
                ),
              ),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(mission)
              .innerJoin(entity, eq(mission.entityId, entity.id))
              .where(eq(entity.country, cc)),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(event)
              .leftJoin(entity, eq(event.entityId, entity.id))
              .where(
                and(
                  eq(event.status, "approved"),
                  gte(event.startDate, now),
                  lt(event.startDate, horizon),
                  or(eq(entity.country, cc), sql`${event.location} ILIKE ${"%" + cc + "%"}`),
                ),
              ),
          ]);

          return {
            country: cc,
            entities: totalRows[0]?.count ?? 0,
            agencies: agenciesRows[0]?.count ?? 0,
            startups: startupsRows[0]?.count ?? 0,
            publications7d: pubsRows[0]?.count ?? 0,
            missions: missionsRows[0]?.count ?? 0,
            upcomingEvents: upcomingRows[0]?.count ?? 0,
          };
        }),
      );

      return c.json({ data: results, meta: { countries } });
    },
  )

  // ── POST /pulse/digest/email ─────────────────────────────────
  .post(
    "/digest/email",
    requireAuth,
    zValidator(
      "json",
      z.object({
        /** Destinataires supplémentaires (admin/asa only). */
        emails: z.array(z.string().email()).max(20).optional(),
        /** Envoyer aussi à l'utilisateur courant. */
        toSelf: z.boolean().optional().default(true),
      }),
    ),
    async (c) => {
      const user = c.get("user");
      const body = c.req.valid("json");
      const role = ((user as { role?: string }).role ?? "member") as string;
      const isPrivileged = role === "admin" || role === "asa";

      const recipients = new Set<string>();
      if (body.toSelf !== false && user.email) recipients.add(user.email);
      if (isPrivileged && body.emails?.length) {
        for (const e of body.emails) recipients.add(e);
      }
      if (recipients.size === 0) {
        return c.json(
          { error: { code: "BAD_REQUEST", message: "No recipients" } },
          400,
        );
      }

      // Build digest snapshot (same sources as public pulse)
      const [hbRes, oppRes, sigRes] = await Promise.all([
        // Inline minimal recompute via existing handlers would require app.request;
        // fetch live aggregates here for reliability.
        (async () => {
          const stored = await db
            .select({
              key: barometreMetric.key,
              value: barometreMetric.value,
            })
            .from(barometreMetric)
            .where(sql`${barometreMetric.key} <> ${SPOTLIGHT_KEY}`);
          const byKey = Object.fromEntries(stored.map((m) => [m.key, m.value]));
          const [ent] = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(entity)
            .where(
              and(
                eq(entity.verified, true),
                isNull(entity.suspendedAt),
                isNull(entity.archivedAt),
              ),
            );
          return {
            entities: ent?.count ?? 0,
            countries: Number(byKey.countries_with_program) || 0,
            satellites: Number(byKey.satellites_active) || 0,
            agencies: Number(byKey.asaf_agencies_count) || 0,
          };
        })(),
        db
          .select({
            title: event.title,
            startDate: event.startDate,
            type: event.type,
          })
          .from(event)
          .where(
            and(
              eq(event.status, "approved"),
              gt(event.startDate, sql`now()`),
              or(
                eq(event.type, "launch"),
                eq(event.type, "conference"),
                sql`'major' = ANY(${event.tags})`,
              ),
            ),
          )
          .orderBy(event.startDate)
          .limit(5),
        db
          .select({ title: publication.title })
          .from(publication)
          .where(
            and(
              eq(publication.status, "approved"),
              isNotNull(publication.publishedAt),
            ),
          )
          .orderBy(desc(publication.publishedAt))
          .limit(5),
      ]);

      const digest = {
        vitals: hbRes,
        opportunities: oppRes.map((o) => ({
          title: o.title,
          type: o.type,
          startDate: o.startDate.toISOString(),
        })),
        recentSignals: sigRes.map((s) => s.title),
        url: "https://africaspace.africa/pulse",
      };

      await Promise.all(
        [...recipients].map((to) => sendPulseDigestEmail(to, digest)),
      );

      return c.json({
        ok: true,
        sent: recipients.size,
        recipients: isPrivileged ? [...recipients] : ["self"],
      });
    },
  )

  // ── GET /pulse/spotlight ─────────────────────────────────────
  .get("/spotlight", async (c) => {
    const [row] = await db
      .select({ value: barometreMetric.value, updatedAt: barometreMetric.updatedAt })
      .from(barometreMetric)
      .where(eq(barometreMetric.key, SPOTLIGHT_KEY))
      .limit(1);

    const spotlight = parseSpotlight(row?.value);
    return c.json({ spotlight });
  })

  // ── PUT /pulse/spotlight ─────────────────────────────────────
  .put(
    "/spotlight",
    requireAuth,
    requirePlatformRole("admin", "asa"),
    zValidator("json", spotlightBody),
    async (c) => {
      const body = c.req.valid("json");
      const user = c.get("user");
      const payload: Spotlight = {
        title: body.title,
        summary: body.summary ?? null,
        link: body.link,
        pinnedUntil: body.pinnedUntil,
        updatedAt: new Date().toISOString(),
      };

      await db
        .insert(barometreMetric)
        .values({
          key: SPOTLIGHT_KEY,
          value: JSON.stringify(payload),
          label: "Pulse spotlight",
          unit: null,
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: barometreMetric.key,
          set: {
            value: JSON.stringify(payload),
            label: "Pulse spotlight",
            updatedBy: user.id,
            updatedAt: new Date(),
          },
        });

      return c.json({ spotlight: payload });
    },
  )

  // ── DELETE /pulse/spotlight ──────────────────────────────────
  .delete(
    "/spotlight",
    requireAuth,
    requirePlatformRole("admin", "asa"),
    async (c) => {
      await db
        .delete(barometreMetric)
        .where(eq(barometreMetric.key, SPOTLIGHT_KEY));
      return c.json({ spotlight: null });
    },
  );
