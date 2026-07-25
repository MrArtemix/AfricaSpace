/**
 * Frise chronologique d'une entité, construite à partir des champs datés
 * (fondation, projets, missions, satellites, financements).
 * Masquée s'il y a moins de 2 événements.
 */
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { EntityDetail } from "~/lib/entities";
import { missionsQueryOptions } from "~/lib/missions";
import { cn } from "~/lib/utils";

export type TimelineEvent = {
  id: string;
  year: number;
  label: string;
  kind: "founded" | "project" | "mission" | "satellite" | "funding";
};

function parseYear(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === "string") {
    const m = value.match(/(\d{4})/);
    if (m) return Number(m[1]);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.getUTCFullYear();
  }
  return null;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

const KIND_COLORS: Record<TimelineEvent["kind"], string> = {
  founded: "bg-solar ring-solar/40",
  project: "bg-stellar ring-stellar/40",
  mission: "bg-emerald-400 ring-emerald-400/40",
  satellite: "bg-cyan-400 ring-cyan-400/40",
  funding: "bg-amber-300 ring-amber-300/40",
};

export function buildTimelineEvents(
  entity: EntityDetail,
  missions: Array<{ id: string; name: string; startDate?: string | null }> | undefined,
  labels: {
    founded: string;
    project: (title: string) => string;
    mission: (name: string) => string;
    satellite: (name: string) => string;
    funding: (amount: string) => string;
  },
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  if (entity.foundedYear) {
    events.push({
      id: "founded",
      year: entity.foundedYear,
      label: labels.founded,
      kind: "founded",
    });
  }

  for (const [i, p] of asArray<{
    title?: string;
    titre?: string;
    year?: number | string;
    annee?: number | string;
  }>(entity.projects).entries()) {
    const year = parseYear(p.year ?? p.annee);
    const title = p.title || p.titre;
    if (year == null || !title) continue;
    events.push({
      id: `project-${i}`,
      year,
      label: labels.project(title),
      kind: "project",
    });
  }

  for (const m of missions ?? []) {
    const year = parseYear(m.startDate ? new Date(m.startDate) : null);
    if (year == null) continue;
    events.push({
      id: `mission-${m.id}`,
      year,
      label: labels.mission(m.name),
      kind: "mission",
    });
  }

  for (const [i, s] of asArray<{
    name?: string;
    nom?: string;
    launchYear?: number | string;
    annee_lancement?: number | string;
  }>(entity.satellites).entries()) {
    const year = parseYear(s.launchYear ?? s.annee_lancement);
    const name = s.name || s.nom;
    if (year == null || !name) continue;
    events.push({
      id: `sat-${i}`,
      year,
      label: labels.satellite(name),
      kind: "satellite",
    });
  }

  for (const [i, f] of asArray<{
    amount?: string;
    montant?: string;
    year?: number | string;
    annee?: number | string;
  }>(entity.funding).entries()) {
    const year = parseYear(f.year ?? f.annee);
    const amount = f.amount || f.montant;
    if (year == null || !amount) continue;
    events.push({
      id: `fund-${i}`,
      year,
      label: labels.funding(amount),
      kind: "funding",
    });
  }

  return events.sort((a, b) => a.year - b.year || a.label.localeCompare(b.label));
}

export function EntityTimeline({ entity }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const { data: missions } = useQuery(missionsQueryOptions(entity.id));
  const [activeId, setActiveId] = useState<string | null>(null);

  const events = useMemo(
    () =>
      buildTimelineEvents(entity, missions, {
        founded: t("timeline.founded"),
        project: (title) => t("timeline.project", { title }),
        mission: (name) => t("timeline.mission", { name }),
        satellite: (name) => t("timeline.satellite", { name }),
        funding: (amount) => t("timeline.funding", { amount }),
      }),
    [entity, missions, t],
  );

  if (events.length < 2) return null;

  const active = events.find((e) => e.id === activeId) ?? null;

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        {t("timeline.title")}
      </h2>

      {/* Desktop : frise horizontale */}
      <div className="hidden sm:block">
        <div className="relative px-2 pt-2 pb-10">
          <div className="absolute left-4 right-4 top-[1.125rem] h-px bg-border" />
          <ol className="relative flex justify-between gap-2">
            {events.map((ev) => (
              <li key={ev.id} className="relative flex min-w-0 flex-1 flex-col items-center">
                <button
                  type="button"
                  title={ev.label}
                  aria-label={`${ev.year}: ${ev.label}`}
                  onClick={() => setActiveId(activeId === ev.id ? null : ev.id)}
                  onMouseEnter={() => setActiveId(ev.id)}
                  className="group flex flex-col items-center gap-2"
                >
                  <span
                    className={cn(
                      "relative z-10 size-3.5 rounded-full ring-4 ring-void transition-transform group-hover:scale-125",
                      KIND_COLORS[ev.kind],
                      activeId === ev.id && "scale-125",
                    )}
                  />
                  <span className="text-xs font-semibold text-ink">{ev.year}</span>
                  <span className="line-clamp-2 max-w-[7rem] text-center text-[10px] leading-tight text-muted opacity-0 transition-opacity group-hover:opacity-100 sm:opacity-70">
                    {ev.label}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {active && (
          <p className="rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm text-ink/90">
            <span className="font-semibold text-solar">{active.year}</span>
            <span className="mx-2 text-muted">·</span>
            {active.label}
          </p>
        )}
      </div>

      {/* Mobile : frise verticale */}
      <ol className="relative space-y-0 border-l border-border pl-5 sm:hidden">
        {events.map((ev) => (
          <li key={ev.id} className="relative pb-5 last:pb-0">
            <span
              className={cn(
                "absolute -left-[1.4rem] top-1 size-3 rounded-full ring-4 ring-void",
                KIND_COLORS[ev.kind],
              )}
            />
            <p className="text-xs font-semibold text-solar">{ev.year}</p>
            <p className="mt-0.5 text-sm text-ink/90">{ev.label}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
