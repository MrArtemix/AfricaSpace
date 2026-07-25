import { BadgeCheck, Filter, RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { EntityGeoJSONCollection } from "./types";

export type MapFilterValues = {
  country?: string;
  type?: string; // CSV (conservé pour deep-links URL)
  sector?: string; // CSV
  asa?: boolean;
  continent?: string;
  q?: string;
};

type MapFilterPanelProps = {
  data: EntityGeoJSONCollection;
  filters: MapFilterValues;
  onChange: (patch: Partial<MapFilterValues>) => void;
  onReset: () => void;
  open: boolean;
  onToggle: () => void;
};

function toggleCsvLocal(csv: string | undefined, value: string): string | undefined {
  const set = new Set(csv ? csv.split(",") : []);
  set.has(value) ? set.delete(value) : set.add(value);
  return set.size ? [...set].join(",") : undefined;
}

const CONTINENTS = [
  "Africa",
  "Europe",
  "Asia",
  "North America",
  "South America",
  "Oceania",
] as const;

export function MapFilterPanel({
  data,
  filters,
  onChange,
  onReset,
  open,
  onToggle,
}: MapFilterPanelProps) {
  const { t } = useTranslation();
  const features = data.features;

  const allCountries = [
    ...new Set(features.map((f) => f.properties.country)),
  ].sort();
  const allSectors = [
    ...new Set(features.flatMap((f) => f.properties.sectors ?? [])),
  ].sort();

  const sectorSet = new Set(filters.sector ? filters.sector.split(",") : []);

  const activeCount =
    sectorSet.size +
    (filters.country ? 1 : 0) +
    (filters.asa ? 1 : 0) +
    (filters.continent ? 1 : 0) +
    (filters.q ? 1 : 0);

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-border bg-night/80 px-3 py-1.5 text-sm text-ink backdrop-blur hover:bg-surface"
      >
        <Filter className="size-4" />
        {t("map.filters")}
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-stellar text-[10px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="pointer-events-auto glass-panel absolute left-4 top-14 z-30 flex max-h-[calc(100%-6rem)] w-[min(18rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl shadow-elevated">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-semibold text-ink">{t("map.filters")}</h3>
            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  className="text-xs text-stellar-dim hover:text-stellar"
                >
                  <RotateCcw className="mr-1 inline size-3" />
                  {t("directory.reset")}
                </button>
              )}
              <button
                type="button"
                onClick={onToggle}
                className="text-muted hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            <button
              type="button"
              onClick={() => onChange({ asa: filters.asa ? undefined : true })}
              className={`mb-4 flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                filters.asa
                  ? "border-solar/40 bg-solar/10 text-solar"
                  : "border-border bg-surface/50 text-ink hover:bg-surface-2"
              }`}
            >
              <BadgeCheck className="size-4 shrink-0" />
              {t("directory.asa_only")}
            </button>

            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                {t("map.continent")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CONTINENTS.map((c) => {
                  const active = filters.continent === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        onChange({
                          continent: active ? undefined : c,
                        })
                      }
                      className={`chip-interactive rounded-full border px-2.5 py-1 text-xs ${
                        active
                          ? "border-stellar/40 bg-stellar/10 text-stellar"
                          : "border-border bg-surface/50 text-muted hover:text-ink"
                      }`}
                    >
                      {t(`map.continent_${c.replace(/\s+/g, "_").toLowerCase()}`, {
                        defaultValue: c,
                      })}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                {t("directory.country")}
              </p>
              <select
                value={filters.country ?? ""}
                onChange={(e) =>
                  onChange({
                    country: e.target.value || undefined,
                  })
                }
                className="input w-full text-sm"
              >
                <option value="">{t("map.all_countries")}</option>
                {allCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                {t("directory.sector")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {allSectors.map((s) => {
                  const active = sectorSet.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        onChange({
                          sector: toggleCsvLocal(filters.sector, s),
                        })
                      }
                      className={`chip-interactive rounded-full border px-2.5 py-1 text-xs ${
                        active
                          ? "border-stellar/40 bg-stellar/10 text-stellar"
                          : "border-border bg-surface/50 text-muted hover:text-ink"
                      }`}
                    >
                      {t(`sector.${s}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
