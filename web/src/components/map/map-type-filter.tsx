import { Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TYPE_COLORS } from "~/lib/map-style";
import { cn } from "~/lib/utils";

type MapTypeFilterProps = {
  /** CSV des types visibles. undefined = tous affichés. */
  typeCsv: string | undefined;
  onChange: (typeCsv: string | undefined) => void;
  /** Nombre d'entités par type (données brutes). */
  counts?: Record<string, number>;
};

export function MapTypeFilter({ typeCsv, onChange, counts }: MapTypeFilterProps) {
  const { t } = useTranslation();
  const activeSet = new Set(typeCsv ? typeCsv.split(",") : []);
  const allActive = activeSet.size === 0;

  const toggle = (key: string) => {
    const next = new Set(activeSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    if (next.size === TYPE_COLORS.length || next.size === 0) {
      onChange(undefined);
    } else {
      onChange([...next].join(","));
    }
  };

  return (
    <div className="glass-panel rounded-2xl px-3 py-2.5 shadow-elevated">
      <div className="mb-2 flex items-center gap-1.5">
        <Layers className="size-3.5 text-muted" />
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          {t("map.type_filter")}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        {TYPE_COLORS.map(({ key, color }) => {
          const checked = allActive || activeSet.has(key);
          return (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm transition-colors",
                checked ? "bg-surface/60" : "hover:bg-surface/30",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(key)}
                className="sr-only"
              />
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded border-2 transition-colors",
                  checked ? "border-transparent" : "border-border bg-transparent",
                )}
                style={checked ? { backgroundColor: color } : undefined}
              >
                {checked && (
                  <svg className="size-2.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="2 6 5 9 10 3" />
                  </svg>
                )}
              </span>
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="truncate text-ink">{t(`entityType.${key}`)}</span>
              {counts?.[key] != null && counts[key] > 0 && (
                <span className="ml-auto text-xs text-muted">{counts[key]}</span>
              )}
            </label>
          );
        })}
      </div>

      {!allActive && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="mt-2 w-full rounded-lg border border-border bg-surface/30 px-2 py-1 text-xs text-muted transition-colors hover:bg-surface/50 hover:text-ink"
        >
          {t("map.show_all_types")}
        </button>
      )}
    </div>
  );
}
