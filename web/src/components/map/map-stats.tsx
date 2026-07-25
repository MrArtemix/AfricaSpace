import { BadgeCheck, Building2, Globe2, Rocket } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { EntityGeoJSONCollection } from "./types";

type MapStatsProps = {
  data: EntityGeoJSONCollection;
};

export function MapStats({ data }: MapStatsProps) {
  const { t } = useTranslation();
  const features = data.features;

  const countries = new Set(features.map((f) => f.properties.country));
  const types = new Set(features.map((f) => f.properties.type));
  const certified = features.filter((f) => f.properties.asaCertified).length;

  const stats = [
    {
      icon: Building2,
      value: features.length,
      label: t("map.stats_entities"),
      color: "text-stellar",
    },
    {
      icon: Globe2,
      value: countries.size,
      label: t("map.stats_countries"),
      color: "text-solar",
    },
    {
      icon: Rocket,
      value: types.size,
      label: t("map.stats_types"),
      color: "text-emerald-400",
    },
    {
      icon: BadgeCheck,
      value: certified,
      label: t("map.stats_certified"),
      color: "text-solar",
    },
  ];

  return (
    <div className="pointer-events-auto flex flex-wrap justify-center gap-2 sm:gap-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className="glass-panel flex items-center gap-2.5 rounded-xl px-3 py-2"
        >
          <s.icon className={`size-4 shrink-0 ${s.color}`} />
          <div>
            <p className="text-sm font-bold leading-none text-ink">{s.value}</p>
            <p className="mt-0.5 text-[11px] text-muted">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
