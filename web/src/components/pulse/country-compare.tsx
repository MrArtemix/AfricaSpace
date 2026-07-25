import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import {
  pulseCompareQueryOptions,
  type CountriesResponse,
} from "~/lib/pulse";
import { cn } from "~/lib/utils";

const FALLBACK = ["NG", "KE", "ZA", "EG", "GH", "MA", "CI", "SN"];

export function PulseCountryCompare({
  countriesData,
}: {
  countriesData?: CountriesResponse;
}) {
  const { t } = useTranslation();
  const suggestions = useMemo(() => {
    const fromApi = (countriesData?.data ?? []).map((c) => c.country);
    const merged = [...fromApi, ...FALLBACK];
    return [...new Set(merged)].slice(0, 12);
  }, [countriesData]);

  const [selected, setSelected] = useState<string[]>(["NG", "KE", "ZA"]);

  const toggle = (cc: string) => {
    setSelected((prev) => {
      if (prev.includes(cc)) {
        if (prev.length <= 2) return prev;
        return prev.filter((x) => x !== cc);
      }
      if (prev.length >= 3) return [...prev.slice(1), cc];
      return [...prev, cc];
    });
  };

  const compareKey = selected.slice().sort().join(",");
  const compare = useQuery({
    ...pulseCompareQueryOptions(selected),
    enabled: selected.length >= 2,
  });

  const rows = compare.data?.data ?? [];
  const metrics: {
    key: keyof (typeof rows)[number];
    label: string;
  }[] = [
    { key: "entities", label: t("pulse.compare_entities") },
    { key: "agencies", label: t("pulse.compare_agencies") },
    { key: "startups", label: t("pulse.compare_startups") },
    { key: "publications7d", label: t("pulse.compare_pubs") },
    { key: "missions", label: t("pulse.compare_missions") },
    { key: "upcomingEvents", label: t("pulse.compare_events") },
  ];

  return (
    <section aria-label={t("pulse.compare_title")} className="space-y-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          {t("pulse.compare_title")}
        </h2>
        <p className="text-sm text-muted">{t("pulse.compare_desc")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {suggestions.map((cc) => {
          const active = selected.includes(cc);
          return (
            <button
              key={cc}
              type="button"
              onClick={() => toggle(cc)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                active
                  ? "border-solar/50 bg-solar/15 text-solar-dim"
                  : "border-border bg-surface text-muted hover:text-ink",
              )}
            >
              {isoToFlag(cc)} {cc}
            </button>
          );
        })}
      </div>

      {compare.isLoading ? (
        <div className="h-40 animate-pulse rounded-xl border border-border bg-surface-2/40" />
      ) : compare.isError ? (
        <p className="text-sm text-muted">{t("pulse.error")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2/40 text-xs text-muted">
                <th className="px-3 py-2 font-medium">{t("pulse.compare_metric")}</th>
                {rows.map((r) => (
                  <th key={r.country} className="px-3 py-2 font-semibold text-ink">
                    {isoToFlag(r.country)} {r.country}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => {
                const values = rows.map((r) => Number(r[m.key]) || 0);
                const max = Math.max(...values, 1);
                return (
                  <tr key={m.key} className="border-b border-border/50">
                    <td className="px-3 py-2 text-muted">{m.label}</td>
                    {rows.map((r) => {
                      const val = Number(r[m.key]) || 0;
                      const isTop = val === max && val > 0;
                      return (
                        <td
                          key={`${r.country}-${m.key}`}
                          className={cn(
                            "px-3 py-2 tabular-nums",
                            isTop ? "font-semibold text-solar" : "text-ink",
                          )}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="px-3 py-2 text-[11px] text-muted" key={compareKey}>
            {t("pulse.compare_hint")}
          </p>
        </div>
      )}
    </section>
  );
}
