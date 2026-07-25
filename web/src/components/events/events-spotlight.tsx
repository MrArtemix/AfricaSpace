import { Link } from "@tanstack/react-router";
import { MapPin, Radio } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SpotlightSkeleton } from "~/components/events/events-skeleton";
import { useCountdown } from "~/hooks/use-countdown";
import { usePointerGlow } from "~/hooks/use-pointer-glow";
import { eventTypeAccent, phaseAccent } from "~/lib/event-ui";
import type { EventItem } from "~/lib/events";
import { cn } from "~/lib/utils";

type EventsSpotlightProps = {
  event: EventItem | undefined;
  isLoading: boolean;
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function EventsSpotlight({ event, isLoading }: EventsSpotlightProps) {
  const { t, i18n } = useTranslation();
  const countdown = useCountdown(
    event?.phase === "before" ? event.startDate : null,
  );
  const glow = usePointerGlow();

  if (isLoading) return <SpotlightSkeleton />;
  if (!event) return null;

  const isLive = event.phase === "during";
  const dateFmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article
      ref={glow.ref}
      onPointerMove={glow.onPointerMove}
      onPointerLeave={glow.onPointerLeave}
      className="specular-surface group relative overflow-hidden rounded-2xl border border-border/70 bg-surface/40 shadow-[0_12px_40px_rgba(0,0,0,0.25)]"
    >
      {" "}
      <div
        className="relative h-40 bg-cosmos sm:h-48"
        style={
          event.imageUrl
            ? {
                backgroundImage: `linear-gradient(to top, rgba(5,7,15,0.92), rgba(5,7,15,0.35)), url(${event.imageUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                phaseAccent(event.phase as "before" | "during" | "after"),
                isLive && "event-live-pulse",
              )}
            >
              {isLive
                ? t("eventsPage.proximity_live")
                : t("eventsPage.spotlight_next")}
            </span>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                eventTypeAccent(event.type),
              )}
            >
              {t(`eventType.${event.type}`)}
            </span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-ink text-balance sm:text-2xl">
            <Link
              to="/event/$id"
              params={{ id: event.id }}
              className="transition-colors hover:text-solar-dim"
            >
              {event.title}
            </Link>
          </h2>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-2 text-sm text-muted">
          <p className="text-ink/90">
            {dateFmt.format(new Date(event.startDate))}
          </p>
          <div className="flex flex-wrap gap-3">
            {event.isVirtual ? (
              <span className="inline-flex items-center gap-1.5">
                <Radio className="size-3.5 text-stellar-dim" />
                {t("eventsPage.virtual")}
              </span>
            ) : event.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-stellar-dim" />
                {event.location}
              </span>
            ) : null}
            {event.organizer && <span>· {event.organizer}</span>}
          </div>
        </div>

        {isLive ? (
          <div className="flex flex-wrap gap-2">
            {event.liveUrl && (
              <a
                href={event.liveUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t("eventsPage.live")} — ${event.title}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500/90 px-5 text-sm font-semibold text-night hover:bg-emerald-400 active:scale-[0.98]"
              >
                <Radio className="size-4" />
                {t("eventsPage.live")}
              </a>
            )}
            {event.registrationUrl && (
              <a
                href={event.registrationUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t("eventsPage.register")} — ${event.title}`}
                className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-2 active:scale-[0.98]"
              >
                {t("eventsPage.register")} →
              </a>
            )}
          </div>
        ) : countdown && !countdown.done ? (
          <div
            className="flex gap-2"
            role="timer"
            aria-live="polite"
            aria-atomic="true"
            aria-label={t("eventsPage.countdown_aria", {
              days: countdown.days,
              hours: countdown.hours,
              minutes: countdown.minutes,
              seconds: countdown.seconds,
            })}
          >
            {(
              [
                ["days", countdown.days],
                ["hours", countdown.hours],
                ["minutes", countdown.minutes],
                ["seconds", countdown.seconds],
              ] as const
            ).map(([key, value]) => (
              <div
                key={key}
                className="flex min-w-[3.25rem] flex-col items-center rounded-xl border border-border/80 bg-night/70 px-2 py-2"
              >
                <span className="font-display text-lg font-bold tabular-nums text-ink">
                  {key === "days" ? value : pad(value)}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted">
                  {t(`eventsPage.countdown_${key}`)}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
