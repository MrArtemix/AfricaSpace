import { BadgeCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { EntityGeoJSONFeature } from "./types";

type MapEntityListProps = {
  features: EntityGeoJSONFeature[];
  selectedSlug?: string;
  onSelect: (feature: EntityGeoJSONFeature) => void;
  onClose: () => void;
};

export function MapEntityList({
  features,
  selectedSlug,
  onSelect,
  onClose,
}: MapEntityListProps) {
  const { t } = useTranslation();

  return (
    <div className="pointer-events-auto glass-panel flex h-full max-h-[min(32rem,70vh)] w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl shadow-elevated">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="font-semibold text-ink">
          {t("map.list")}{" "}
          <span className="text-muted">({features.length})</span>
        </h3>
        <button type="button" onClick={onClose} className="text-muted hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto">
        {features.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-muted">
            {t("map.no_results")}
          </li>
        ) : (
          features.map((f) => {
            const p = f.properties;
            const active = selectedSlug === p.slug;
            return (
              <li key={p.slug}>
                <button
                  type="button"
                  onClick={() => onSelect(f)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60 ${
                    active ? "bg-stellar/10" : ""
                  }`}
                >
                  <span className="text-base">{isoToFlag(p.country)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-sm font-medium text-ink">
                      {p.acronym || p.name}
                      {p.asaCertified && (
                        <BadgeCheck className="size-3.5 shrink-0 text-solar" />
                      )}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {t(`entityType.${p.type}`)}
                    </p>
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
