import { CalendarClock, MapPin, Rocket, Trophy, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { OpportunitiesResponse } from "~/lib/pulse";
import { cn } from "~/lib/utils";

const TYPE_ICON: Record<string, typeof Rocket> = {
  launch: Rocket,
  conference: Users,
  hackathon: Trophy,
  competition: Trophy,
  training: Users,
  salon: Users,
  institutional: Users,
};

function urgencyClass(days: number): string {
  if (days <= 7) return "border-solar/40 bg-solar/10 text-solar-dim";
  if (days <= 30) return "border-stellar/30 bg-stellar/10 text-stellar-dim";
  return "border-border bg-surface-2/60 text-muted";
}

export function PulseOpportunityRadar({
  data,
  isLoading,
}: {
  data?: OpportunitiesResponse;
  isLoading?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const items = data?.data ?? [];

  if (!isLoading && items.length === 0) return null;

  return (
    <section aria-label={t("pulse.opportunities_title")} className="space-y-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          {t("pulse.opportunities_title")}
        </h2>
        <p className="text-sm text-muted">{t("pulse.opportunities_desc")}</p>
      </div>

      {isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-border bg-surface-2/40"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((op) => {
            const Icon = TYPE_ICON[op.type] ?? CalendarClock;
            const dateLabel = new Date(op.startDate).toLocaleDateString(
              i18n.language.startsWith("fr") ? "fr-FR" : "en-GB",
              { day: "numeric", month: "short", year: "numeric" },
            );
            return (
              <a
                key={op.id}
                href={op.href}
                className="group flex gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-stellar/35"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-stellar/15 text-stellar">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        urgencyClass(op.daysUntil),
                      )}
                    >
                      {op.daysUntil === 0
                        ? t("pulse.opp_today")
                        : t("pulse.opp_in_days", { count: op.daysUntil })}
                    </span>
                    <span className="text-[10px] uppercase tracking-wide text-muted">
                      {t(`eventType.${op.type}`, { defaultValue: op.type })}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:underline">
                    {op.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                    <span>{dateLabel}</span>
                    {(op.location || op.isVirtual) && (
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="size-3" />
                        {op.isVirtual ? t("pulse.opp_virtual") : op.location}
                      </span>
                    )}
                    {op.entityName && (
                      <span>
                        {isoToFlag(op.entityCountry)} {op.entityName}
                      </span>
                    )}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
