import { Activity, Building2, Globe2, Radar, Rocket } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CountUp } from "~/components/count-up";
import type { HeartbeatResponse } from "~/lib/pulse";
import { cn } from "~/lib/utils";

function formatRelative(iso: string | null | undefined, locale: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);
  if (diffMin < 1) return locale.startsWith("fr") ? "à l'instant" : "just now";
  if (diffMin < 60)
    return locale.startsWith("fr") ? `il y a ${diffMin} min` : `${diffMin}m ago`;
  if (diffH < 24)
    return locale.startsWith("fr") ? `il y a ${diffH}h` : `${diffH}h ago`;
  return locale.startsWith("fr") ? `il y a ${diffD}j` : `${diffD}d ago`;
}

export function PulseHeartbeat({
  data,
  isLoading,
}: {
  data?: HeartbeatResponse;
  isLoading?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const vitals = data?.vitals;
  const deltas = data?.deltas;
  const last = data?.lastSignal;
  const next = data?.nextMajorEvent;
  const hasPulse = (deltas?.signals24h ?? 0) > 0;

  const cards = [
    {
      key: "entities",
      label: t("pulse.stat_entities"),
      value: vitals?.entities ?? 0,
      icon: Building2,
    },
    {
      key: "countries",
      label: t("pulse.stat_countries"),
      value: vitals?.countries ?? 0,
      icon: Globe2,
    },
    {
      key: "satellites",
      label: t("pulse.stat_missions"),
      value: vitals?.satellites ?? 0,
      icon: Rocket,
    },
    {
      key: "agencies",
      label: t("pulse.stat_agencies"),
      value: vitals?.agencies ?? 0,
      icon: Radar,
    },
  ];

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-surface/80">
      <div
        className={cn(
          "pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-solar/10 blur-3xl transition-opacity",
          hasPulse ? "opacity-100" : "opacity-40",
        )}
      />
      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span
                className={cn(
                  "relative inline-flex size-2.5 rounded-full bg-solar",
                  hasPulse && "animate-pulse",
                )}
              />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
                {t("pulse.live_label")}
              </p>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {t("pulse.title")}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
              {t("pulse.subtitle")}
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-void/40 px-4 py-3 text-right">
            <p className="flex items-center justify-end gap-1.5 text-xs font-medium text-muted">
              <Activity className="size-3.5 text-solar" />
              {t("pulse.delta_label")}
            </p>
            <p className="mt-1 font-display text-lg font-semibold tabular-nums text-ink">
              {isLoading ? "—" : (
                <>
                  <span className="text-solar">+{deltas?.signals24h ?? 0}</span>
                  <span className="mx-1.5 text-muted">/</span>
                  <span>+{deltas?.signals7d ?? 0}</span>
                </>
              )}
            </p>
            <p className="text-[11px] text-muted">{t("pulse.delta_hint")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {cards.map((card) => (
            <div
              key={card.key}
              className="glass-panel relative overflow-hidden rounded-xl px-4 py-4 text-center"
            >
              <card.icon className="mx-auto mb-2 size-4 text-stellar-dim" />
              <p className="font-display text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                {isLoading ? (
                  <span className="inline-block h-8 w-12 animate-pulse rounded bg-surface-2" />
                ) : (
                  <CountUp value={card.value} />
                )}
              </p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted">
                {card.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-border/60 pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted">
            <span className="font-medium text-ink/90">{t("pulse.last_signal")}: </span>
            {last ? (
              <>
                <span className="text-ink">{last.title}</span>
                <span className="text-muted">
                  {" "}
                  · {formatRelative(last.occurredAt, i18n.language)}
                </span>
              </>
            ) : (
              <span>—</span>
            )}
          </p>
          {next && (
            <p className="text-muted sm:text-right">
              <span className="font-medium text-solar-dim">
                {t("pulse.next_event")}:{" "}
              </span>
              <span className="text-ink">{next.title}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
