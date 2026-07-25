import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Map, { Layer, Source } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { ActivityGeoResponse } from "~/lib/pulse";
import { COSMIC_STYLE } from "~/lib/map-style";

const AFRICA_VIEW = { longitude: 18, latitude: 2, zoom: 2.2 };

export function PulseActivityMap({
  data,
  isLoading,
}: {
  data?: ActivityGeoResponse;
  isLoading?: boolean;
}) {
  const { t } = useTranslation();

  const geojson = useMemo(() => {
    if (!data) {
      return { type: "FeatureCollection" as const, features: [] };
    }
    return {
      type: "FeatureCollection" as const,
      features: data.features ?? [],
    };
  }, [data]);

  const count = data?.features?.length ?? 0;

  return (
    <section aria-label={t("pulse.map_title")} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            {t("pulse.map_title")}
          </h2>
          <p className="text-sm text-muted">{t("pulse.map_desc")}</p>
        </div>
        <a
          href="/map?continent=Africa&layers=heatmap,entities"
          className="shrink-0 text-xs font-medium text-muted transition-colors hover:text-stellar-dim"
        >
          {t("pulse.goto_map")}
        </a>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-void">
        {isLoading ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-muted sm:h-[280px]">
            {t("directory.loading")}
          </div>
        ) : (
          <Map
            initialViewState={AFRICA_VIEW}
            mapStyle={COSMIC_STYLE}
            style={{ width: "100%", height: 280 }}
            attributionControl={false}
            dragRotate={false}
            pitchWithRotate={false}
          >
            {/* Fond raster CARTO (source déclarée dans COSMIC_STYLE) */}
            <Layer
              id="pulse-carto-bg"
              type="raster"
              source="carto"
              paint={{ "raster-opacity": 0.9 }}
            />
            <Source id="pulse-activity" type="geojson" data={geojson}>
              <Layer
                id="pulse-heat"
                type="heatmap"
                paint={{
                  "heatmap-weight": [
                    "interpolate",
                    ["linear"],
                    ["coalesce", ["get", "weight"], 1],
                    0,
                    0,
                    8,
                    1,
                  ],
                  "heatmap-intensity": 1.1,
                  "heatmap-radius": [
                    "interpolate",
                    ["linear"],
                    ["zoom"],
                    1,
                    12,
                    6,
                    28,
                  ],
                  "heatmap-opacity": 0.85,
                  "heatmap-color": [
                    "interpolate",
                    ["linear"],
                    ["heatmap-density"],
                    0,
                    "rgba(5,7,15,0)",
                    0.2,
                    "rgba(79,124,255,0.35)",
                    0.45,
                    "rgba(90,209,232,0.55)",
                    0.7,
                    "rgba(232,201,122,0.75)",
                    1,
                    "rgba(255,140,66,0.9)",
                  ],
                }}
              />
              <Layer
                id="pulse-points"
                type="circle"
                minzoom={4}
                paint={{
                  "circle-radius": 3,
                  "circle-color": "#e8c97a",
                  "circle-opacity": 0.7,
                  "circle-stroke-width": 0.5,
                  "circle-stroke-color": "#0b0e1a",
                }}
              />
            </Source>
          </Map>
        )}
        <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-void/70 px-2 py-1 text-[10px] text-muted backdrop-blur-sm">
          {t("pulse.map_points", { count })}
        </div>
      </div>
    </section>
  );
}
