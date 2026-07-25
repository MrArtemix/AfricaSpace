import { useTranslation } from "react-i18next";
import type { PulseAxis } from "~/lib/pulse";
import { cn } from "~/lib/utils";

const AXES: PulseAxis[] = ["all", "trends", "launches", "policy", "research"];

export function PulseAxisTabs({
  value,
  onChange,
}: {
  value: PulseAxis;
  onChange: (axis: PulseAxis) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stellar-dim">
          {t("pulse.sections_title")}
        </p>
        <p className="mt-1 text-sm text-muted">{t(`pulse.axis_${value}_desc`)}</p>
      </div>
      <div
        role="tablist"
        aria-label={t("pulse.sections_title")}
        className="flex flex-wrap gap-2"
      >
        {AXES.map((axis) => {
          const active = value === axis;
          return (
            <button
              key={axis}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(axis)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-solar/50 bg-solar/15 text-solar-dim"
                  : "border-border bg-surface text-muted hover:border-border hover:text-ink",
              )}
            >
              {t(`pulse.axis_${axis}`)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
