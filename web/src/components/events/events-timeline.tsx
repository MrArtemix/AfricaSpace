import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, MapPin, Radio } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import {
  dayKey,
  eventTypeAccent,
  phaseAccent,
  proximityKind,
} from "~/lib/event-ui";
import type { EventItem, Phase } from "~/lib/events";
import { cn } from "~/lib/utils";

type EventsTimelineProps = {
  events: EventItem[];
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

function ProximityBadge({
  startDate,
  phase,
}: {
  startDate: string;
  phase: Phase;
}) {
  const { t } = useTranslation();
  const prox = proximityKind(startDate, phase);
  if (!prox.kind) return null;

  const label =
    prox.kind === "live"
      ? t("eventsPage.proximity_live")
      : prox.kind === "today"
        ? t("eventsPage.proximity_today")
        : prox.kind === "tomorrow"
          ? t("eventsPage.proximity_tomorrow")
          : t("eventsPage.proximity_in_days", { count: prox.days });

  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
        prox.kind === "live"
          ? "bg-emerald-500/20 text-emerald-300 event-live-pulse"
          : "bg-solar/15 text-solar-dim",
      )}
    >
      {label}
    </span>
  );
}

function EventRow({ e, fmt }: { e: EventItem; fmt: Intl.DateTimeFormat }) {
  const { t, i18n } = useTranslation();
  const phase = e.phase as Phase;
  const dayFmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
    day: "numeric",
    month: "short",
  });
  const start = new Date(e.startDate);

  return (
    <div className="group relative flex gap-4 pl-2">
      <div className="relative flex w-12 shrink-0 flex-col items-center">
        <span
          className={cn(
            "relative z-10 mt-5 size-3 rounded-full border-2 border-void",
            phase === "during"
              ? "bg-emerald-400 event-live-pulse"
              : phase === "before"
                ? "bg-stellar"
                : "bg-muted",
          )}
        />
      </div>

      <div className="glass-panel min-w-0 flex-1 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-stellar/30 hover:shadow-[0_12px_36px_rgba(0,0,0,0.3)] sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex w-14 shrink-0 flex-col items-center rounded-xl border border-border/60 bg-surface-2/80 py-2 text-center transition-colors group-hover:border-stellar/25">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              {dayFmt.format(start).split(" ").slice(-1)[0]}
            </span>
            <span className="font-display text-xl font-bold tabular-nums text-ink leading-none">
              {start.getDate()}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  phaseAccent(phase),
                )}
              >
                {t(`eventsPage.${phase}`)}
              </span>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs font-medium",
                  eventTypeAccent(e.type),
                )}
              >
                {t(`eventType.${e.type}`)}
              </span>
              <ProximityBadge startDate={e.startDate} phase={phase} />
            </div>

            <h3 className="mt-2 font-semibold text-ink">
              <Link
                to="/event/$id"
                params={{ id: e.id }}
                aria-label={`${e.title} — ${fmt.format(start)}`}
                className="transition-colors hover:text-solar-dim"
              >
                {e.title}
              </Link>
            </h3>

            <div className="mt-1 flex flex-wrap gap-3 text-sm text-muted">
              <span className="tabular-nums">{fmt.format(start)}</span>
              {e.isVirtual ? (
                <span className="inline-flex items-center gap-1">
                  <Radio className="size-3.5" /> {t("eventsPage.virtual")}
                </span>
              ) : e.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" /> {e.location}
                </span>
              ) : null}
              {e.organizer && <span>· {e.organizer}</span>}
            </div>

            {e.registrationUrl && (
              <a
                href={e.registrationUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-sm font-medium text-stellar-dim transition-colors hover:text-stellar"
              >
                {t("eventsPage.register")} →
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function EventsTimeline({
  events,
  page,
  pageSize,
  onPageChange,
}: EventsTimelineProps) {
  const { t, i18n } = useTranslation();

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [i18n.resolvedLanguage],
  );

  const groups = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const e of events) {
      const key = dayKey(e.startDate);
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [events]);

  const hasNext = events.length >= pageSize;
  const hasPrev = page > 1;

  const dayLabelFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    [i18n.resolvedLanguage],
  );

  return (
    <div>
      <div className="relative space-y-8">
        <div
          aria-hidden
          className="pointer-events-none absolute top-2 bottom-2 left-[1.625rem] w-px bg-gradient-to-b from-stellar/50 via-border to-transparent"
        />
        {groups.map(([key, items]) => (
          <div key={key}>
            <p className="sticky top-20 z-[1] mb-3 ml-14 w-fit rounded-full border border-border/60 bg-night/85 px-3 py-1 text-xs font-medium capitalize text-muted backdrop-blur">
              {dayLabelFmt.format(new Date(items[0]?.startDate))}
            </p>
            <div className="space-y-3">
              {items.map((e, i) => (
                <ScrollReveal key={e.id} delay={Math.min(i, 6) * 60}>
                  <EventRow e={e} fmt={fmt} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        ))}
      </div>

      {(hasPrev || hasNext) && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-border px-3 text-sm text-muted hover:bg-surface hover:text-ink disabled:opacity-30 active:scale-[0.98]"
          >
            <ChevronLeft className="size-4" />
            {t("eventsPage.pagination_prev")}
          </button>
          <span className="text-sm tabular-nums text-muted">
            {t("eventsPage.pagination_page", { page })}
          </span>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-border px-3 text-sm text-muted hover:bg-surface hover:text-ink disabled:opacity-30 active:scale-[0.98]"
          >
            {t("eventsPage.pagination_next")}
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
