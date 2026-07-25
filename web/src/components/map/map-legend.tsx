import { useTranslation } from "react-i18next";
import { EVENT_MARKER_COLOR, TYPE_COLORS } from "~/lib/map-style";

export function MapLegend({ showEvents }: { showEvents?: boolean }) {
  const { t } = useTranslation();

  return (
    <div className="glass-panel rounded-xl px-3 py-2.5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
        {t("map.legend")}
      </p>
      <div className="flex flex-col gap-1.5">
        {TYPE_COLORS.map(({ key, color }) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full ring-1 ring-white/10"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs text-ink">{t(`entityType.${key}`)}</span>
          </div>
        ))}
        {showEvents && (
          <div className="mt-1 flex items-center gap-2 border-t border-border pt-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full ring-1 ring-white/10"
              style={{ backgroundColor: EVENT_MARKER_COLOR }}
            />
            <span className="text-xs text-ink">{t("map.layer_events")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
