import {
  Crosshair,
  Download,
  Flame,
  List,
  Maximize2,
  Minimize2,
  Calendar,
  Satellite,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MapLayerId } from "~/lib/entity-filters";
import { cn } from "~/lib/utils";

type MapToolbarProps = {
  count: number;
  layers: Set<MapLayerId>;
  onToggleLayer: (id: MapLayerId) => void;
  onRecenter: () => void;
  onExport: () => void;
  listOpen: boolean;
  onToggleList: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
};

export function MapToolbar({
  count,
  layers,
  onToggleLayer,
  onRecenter,
  onExport,
  listOpen,
  onToggleList,
  fullscreen,
  onToggleFullscreen,
}: MapToolbarProps) {
  const { t } = useTranslation();

  const btn = (active?: boolean) =>
    cn(
      "pointer-events-auto inline-flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm backdrop-blur",
      active
        ? "bg-stellar/20 text-stellar"
        : "bg-night/80 text-ink hover:bg-surface",
    );

  return (
    <div className="pointer-events-none flex flex-col gap-2">
      <span className="pointer-events-auto w-fit rounded-full border border-border bg-night/80 px-3 py-1.5 text-sm text-ink backdrop-blur">
        {t("map.shown", { count })}
      </span>

      <button type="button" onClick={onRecenter} className={btn()}>
        <Crosshair className="size-4" /> {t("map.recenter")}
      </button>

      <button
        type="button"
        onClick={() => onToggleLayer("events")}
        className={btn(layers.has("events"))}
      >
        <Calendar className="size-4" /> {t("map.layer_events")}
      </button>

      <button
        type="button"
        onClick={() => onToggleLayer("heatmap")}
        className={btn(layers.has("heatmap"))}
      >
        <Flame className="size-4" /> {t("map.heatmap")}
      </button>

      <button
        type="button"
        onClick={() => onToggleLayer("satellite")}
        className={btn(layers.has("satellite"))}
      >
        <Satellite className="size-4" /> {t("map.satellite")}
      </button>

      <button type="button" onClick={onToggleList} className={btn(listOpen)}>
        <List className="size-4" /> {t("map.list")}
      </button>

      <button type="button" onClick={onExport} className={btn()}>
        <Download className="size-4" /> {t("map.export")}
      </button>

      <button type="button" onClick={onToggleFullscreen} className={btn(fullscreen)}>
        {fullscreen ? (
          <Minimize2 className="size-4" />
        ) : (
          <Maximize2 className="size-4" />
        )}{" "}
        {t("map.fullscreen")}
      </button>
    </div>
  );
}
