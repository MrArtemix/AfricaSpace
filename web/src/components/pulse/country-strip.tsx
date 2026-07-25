import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { CountriesResponse } from "~/lib/pulse";
import { cn } from "~/lib/utils";

export function PulseCountryStrip({
  data,
  isLoading,
}: {
  data?: CountriesResponse;
  isLoading?: boolean;
}) {
  const { t } = useTranslation();
  const countries = data?.data ?? [];

  if (!isLoading && countries.length === 0) return null;

  return (
    <section aria-label={t("pulse.countries_title")} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            {t("pulse.countries_title")}
          </h2>
          <p className="text-sm text-muted">{t("pulse.countries_desc")}</p>
        </div>
        <a
          href="/map"
          className="shrink-0 text-xs font-medium text-muted transition-colors hover:text-stellar-dim"
        >
          {t("pulse.goto_map")}
        </a>
      </div>

      {isLoading ? (
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-16 w-24 shrink-0 animate-pulse rounded-xl bg-surface-2/50"
            />
          ))}
        </div>
      ) : (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {countries.map((c) => (
            <a
              key={c.country}
              href={`/directory?country=${encodeURIComponent(c.country)}`}
              className={cn(
                "group flex min-w-[5.5rem] shrink-0 flex-col items-center rounded-xl border border-border bg-surface px-3 py-2.5 transition-colors hover:border-solar/40",
              )}
              title={`${c.entities} · +${c.recentSignals}`}
            >
              <span className="text-xl leading-none">{isoToFlag(c.country)}</span>
              <span className="mt-1 text-xs font-semibold text-ink">{c.country}</span>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-stellar to-solar"
                  style={{ width: `${Math.max(12, c.intensity)}%` }}
                />
              </div>
              <span className="mt-1 text-[10px] tabular-nums text-muted">
                {c.entities}
                {c.recentSignals > 0 && (
                  <span className="text-solar"> · +{c.recentSignals}</span>
                )}
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
