import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import type { GeoJSONSource } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Map, {
  Layer,
  type MapLayerMouseEvent,
  type MapRef,
  NavigationControl,
  Popup,
  Source,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapEntityList } from "~/components/map/map-entity-list";
import { MapFilterPanel } from "~/components/map/map-filter-panel";
import { MapLegend } from "~/components/map/map-legend";
import { MapPopupContent } from "~/components/map/map-popup";
import { MapSearch } from "~/components/map/map-search";
import { MapStats } from "~/components/map/map-stats";
import { MapToolbar } from "~/components/map/map-toolbar";
import { MapTypeFilter } from "~/components/map/map-type-filter";
import type {
  EntityGeoJSONCollection,
  EntityGeoJSONFeature,
  EventGeoJSONCollection,
  HoverTooltip,
  MapPopupState,
} from "~/components/map/types";
import {
  type MapLayerId,
  formatLayers,
  parseLayers,
} from "~/lib/entity-filters";
import {
  entitiesGeoJsonQueryOptions,
  eventsGeoJsonQueryOptions,
} from "~/lib/entities";
import {
  COSMIC_STYLE,
  EVENT_MARKER_COLOR,
  SATELLITE_ATTRIBUTION,
  SATELLITE_SOURCE,
  SATELLITE_TILES,
  TYPE_COLOR_MATCH,
  heatmapWeight,
} from "~/lib/map-style";
import { useSeo } from "~/lib/seo";

const AFRICA_VIEW = { longitude: 18, latitude: 2, zoom: 2.4 };

type MapSearchParams = {
  country?: string;
  type?: string;
  sector?: string;
  asa?: boolean;
  continent?: string;
  q?: string;
  layers?: string;
  focus?: string;
};

export const Route = createFileRoute("/map")({
  validateSearch: (s: Record<string, unknown>): MapSearchParams => ({
    country: typeof s.country === "string" && s.country ? s.country : undefined,
    type: typeof s.type === "string" && s.type ? s.type : undefined,
    sector: typeof s.sector === "string" && s.sector ? s.sector : undefined,
    asa: s.asa === true || s.asa === "true" ? true : undefined,
    continent:
      typeof s.continent === "string" && s.continent ? s.continent : undefined,
    q: typeof s.q === "string" && s.q ? s.q : undefined,
    layers: typeof s.layers === "string" && s.layers ? s.layers : undefined,
    focus: typeof s.focus === "string" && s.focus ? s.focus : undefined,
  }),
  component: MapPage,
});

function featureToEntityPopup(f: EntityGeoJSONFeature): MapPopupState {
  const [lng, lat] = f.geometry.coordinates;
  const p = f.properties;
  return {
    kind: "entity",
    lng,
    lat,
    slug: p.slug,
    name: p.name,
    acronym: p.acronym,
    type: p.type,
    country: p.country,
    sectors: p.sectors ?? [],
    shortBio: p.shortBio ?? null,
    asaCertified: Boolean(p.asaCertified),
  };
}

function MapPage() {
  const { t } = useTranslation();
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef<string | null>(null);

  const [popup, setPopup] = useState<MapPopupState | null>(null);
  const [hover, setHover] = useState<HoverTooltip | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const layers = useMemo(() => parseLayers(sp.layers), [sp.layers]);

  const {
    data: entitiesRaw,
    isLoading: entitiesLoading,
    isError: entitiesError,
  } = useQuery(entitiesGeoJsonQueryOptions());
  const { data: eventsRaw } = useQuery({
    ...eventsGeoJsonQueryOptions(),
    enabled: layers.has("events"),
  });

  useSeo({
    title: t("nav.map"),
    description: t("home.subtitle"),
    url: "https://africaspace.africa/map",
  });

  const entitiesData = entitiesRaw as EntityGeoJSONCollection | undefined;
  const eventsData = eventsRaw as EventGeoJSONCollection | undefined;

  const setSearch = useCallback(
    (patch: Partial<MapSearchParams>) => {
      navigate({
        search: (prev) => {
          const next = { ...prev, ...patch };
          for (const key of Object.keys(next) as (keyof MapSearchParams)[]) {
            if (next[key] === undefined || next[key] === false || next[key] === "") {
              delete next[key];
            }
          }
          return next;
        },
      });
    },
    [navigate],
  );

  const toggleLayer = useCallback(
    (id: MapLayerId) => {
      const next = new Set(layers);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (!next.has("entities") && !next.has("events")) next.add("entities");
      setSearch({ layers: formatLayers(next) });
    },
    [layers, setSearch],
  );

  const filteredEntities = useMemo(() => {
    const empty: EntityGeoJSONCollection = {
      type: "FeatureCollection",
      features: [],
    };
    if (!entitiesData) return empty;

    const types = sp.type ? sp.type.split(",") : [];
    const sectors = sp.sector ? sp.sector.split(",") : [];
    const q = sp.q?.toLowerCase();

    const features = entitiesData.features
      .filter((f) => {
        const p = f.properties;
        if (sp.country && p.country !== sp.country) return false;
        if (sp.continent && p.continent !== sp.continent) return false;
        if (types.length && !types.includes(p.type)) return false;
        const pSectors = p.sectors ?? [];
        if (sectors.length && !sectors.some((s) => pSectors.includes(s)))
          return false;
        if (sp.asa && !p.asaCertified) return false;
        if (q) {
          const hay = `${p.name} ${p.acronym ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          weight: heatmapWeight(f.properties),
        },
      }));

    return { type: "FeatureCollection" as const, features };
  }, [entitiesData, sp]);

  const filteredEvents = useMemo(() => {
    const empty: EventGeoJSONCollection = {
      type: "FeatureCollection",
      features: [],
    };
    if (!eventsData || !layers.has("events")) return empty;
    return {
      type: "FeatureCollection" as const,
      features: eventsData.features,
    };
  }, [eventsData, layers]);

  const typeCounts = useMemo(() => {
    if (!entitiesData) return {} as Record<string, number>;
    const counts: Record<string, number> = {};
    for (const f of entitiesData.features) {
      const tp = f.properties.type;
      if (tp) counts[tp] = (counts[tp] ?? 0) + 1;
    }
    return counts;
  }, [entitiesData]);

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || filteredEntities.features.length === 0) return;
    if (sp.focus) return;

    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;
    for (const f of filteredEntities.features) {
      const [lng, lat] = f.geometry.coordinates;
      minLng = Math.min(minLng, lng);
      minLat = Math.min(minLat, lat);
      maxLng = Math.max(maxLng, lng);
      maxLat = Math.max(maxLat, lat);
    }
    if (!Number.isFinite(minLng)) return;

    const span = Math.max(maxLng - minLng, maxLat - minLat);
    if (span > 80 && !sp.country && !sp.continent && !sp.type && !sp.asa)
      return;

    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: 80, maxZoom: 8, duration: 800 },
    );
  }, [
    filteredEntities.features,
    sp.country,
    sp.continent,
    sp.type,
    sp.asa,
    sp.focus,
  ]);

  useEffect(() => {
    if (!sp.focus || !entitiesData || focusedRef.current === sp.focus) return;
    const f = entitiesData.features.find((x) => x.properties.slug === sp.focus);
    if (!f) return;
    focusedRef.current = sp.focus;
    const popupState = featureToEntityPopup(f);
    setPopup(popupState);
    mapRef.current?.easeTo({
      center: [popupState.lng, popupState.lat],
      zoom: 8,
      duration: 1000,
    });
  }, [sp.focus, entitiesData]);

  const openEntity = useCallback((f: EntityGeoJSONFeature) => {
    const popupState = featureToEntityPopup(f);
    setPopup(popupState);
    mapRef.current?.easeTo({
      center: [popupState.lng, popupState.lat],
      zoom: 9,
      duration: 1000,
    });
  }, []);

  const onClick = (e: MapLayerMouseEvent) => {
    const f = e.features?.[0];
    if (!f) {
      setPopup(null);
      return;
    }
    const map = mapRef.current?.getMap();
    const coords = (f.geometry as GeoJSON.Point).coordinates;
    const lng = coords[0] ?? 0;
    const lat = coords[1] ?? 0;

    if (f.layer?.id === "events-points") {
      const p = f.properties as {
        id: string;
        title: string;
        type: string;
        phase: string;
        location: string | null;
        startDate: string;
      };
      setPopup({
        kind: "event",
        lng,
        lat,
        id: p.id,
        title: p.title,
        type: p.type,
        phase: p.phase,
        location: p.location,
        startDate: p.startDate,
      });
      return;
    }

    if (f.properties?.cluster && map) {
      const src = map.getSource("entities") as GeoJSONSource;
      src
        .getClusterExpansionZoom(f.properties.cluster_id as number)
        .then((zoom) => map.easeTo({ center: [lng, lat], zoom }))
        .catch(() => {});
      return;
    }

    const p = f.properties as Record<string, unknown>;
    setPopup({
      kind: "entity",
      lng,
      lat,
      slug: String(p.slug),
      name: String(p.name),
      acronym: (p.acronym as string | null) ?? null,
      type: String(p.type),
      country: String(p.country),
      sectors: Array.isArray(p.sectors)
        ? (p.sectors as string[])
        : typeof p.sectors === "string"
          ? (JSON.parse(p.sectors) as string[])
          : [],
      shortBio: (p.shortBio as string | null) ?? null,
      asaCertified: Boolean(p.asaCertified),
    });
  };

  const onMouseMove = (e: MapLayerMouseEvent) => {
    const map = mapRef.current?.getMap();
    if (!map) {
      setHover(null);
      return;
    }
    const f = e.features?.[0];
    if (!f || f.properties?.cluster) {
      map.getCanvas().style.cursor = "";
      setHover(null);
      return;
    }
    map.getCanvas().style.cursor = "pointer";
    const coords = (f.geometry as GeoJSON.Point).coordinates;
    const label =
      f.layer?.id === "events-points"
        ? String(f.properties?.title ?? "")
        : String(f.properties?.acronym || f.properties?.name || "");
    setHover({
      lng: coords[0] ?? 0,
      lat: coords[1] ?? 0,
      label,
    });
  };

  const exportGeoJson = () => {
    const blob = new Blob([JSON.stringify(filteredEntities, null, 2)], {
      type: "application/geo+json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `africaspace-entities-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const interactiveIds = [
    ...(layers.has("entities") ? ["clusters", "unclustered"] : []),
    ...(layers.has("events") ? ["events-points"] : []),
  ];

  return (
    <div
      ref={containerRef}
      className="relative h-[calc(100vh-4rem)] w-full bg-void"
    >
      <Map
        ref={mapRef}
        initialViewState={AFRICA_VIEW}
        mapStyle={COSMIC_STYLE}
        interactiveLayerIds={interactiveIds}
        onClick={onClick}
        onMouseMove={onMouseMove}
        onMouseLeave={() => {
          setHover(null);
          const map = mapRef.current?.getMap();
          if (map) map.getCanvas().style.cursor = "";
        }}
      >
        <NavigationControl position="top-right" showCompass={false} />

        {/* Satellite raster source (toujours chargé, visibilité basculée) */}
        <Source
          id={SATELLITE_SOURCE}
          type="raster"
          tiles={SATELLITE_TILES}
          tileSize={256}
          attribution={SATELLITE_ATTRIBUTION}
        />
        <Layer
          id="satellite-bg"
          type="raster"
          source={SATELLITE_SOURCE}
          layout={{ visibility: layers.has("satellite") ? "visible" : "none" }}
          paint={{ "raster-opacity": 1 }}
        />
        <Layer
          id="carto-bg"
          type="raster"
          source="carto"
          layout={{ visibility: layers.has("satellite") ? "none" : "visible" }}
          paint={{ "raster-opacity": 0.85 }}
        />

        {layers.has("entities") && (
          <Source
            id="entities"
            type="geojson"
            data={filteredEntities as GeoJSON.FeatureCollection}
            cluster
            clusterRadius={50}
            clusterMaxZoom={12}
          >
            <Layer
              id="clusters"
              type="circle"
              filter={["has", "point_count"]}
              paint={{
                "circle-color": "#e8c97a",
                "circle-opacity": 0.85,
                "circle-radius": [
                  "step",
                  ["get", "point_count"],
                  18,
                  10,
                  24,
                  50,
                  32,
                ],
                "circle-stroke-width": 2,
                "circle-stroke-color": "#0b0e1a",
              }}
            />
            <Layer
              id="cluster-count"
              type="symbol"
              filter={["has", "point_count"]}
              layout={{
                "text-field": ["get", "point_count_abbreviated"],
                "text-font": ["Noto Sans Bold"],
                "text-size": 13,
              }}
              paint={{ "text-color": "#0b0e1a" }}
            />
            <Layer
              id="unclustered"
              type="circle"
              filter={["!", ["has", "point_count"]]}
              paint={{
                "circle-color": TYPE_COLOR_MATCH as unknown as string,
                "circle-radius": 7,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#05070f",
              }}
            />
            {layers.has("heatmap") && (
              <Layer
                id="heatmap"
                type="heatmap"
                paint={{
                  "heatmap-weight": ["coalesce", ["get", "weight"], 1],
                  "heatmap-intensity": [
                    "interpolate", ["linear"], ["zoom"],
                    0, 1, 12, 3,
                  ],
                  "heatmap-color": [
                    "interpolate", ["linear"], ["heatmap-density"],
                    0, "rgba(11,14,26,0)",
                    0.2, "#1a1d3a",
                    0.4, "#3b2e6e",
                    0.6, "#8b3a6e",
                    0.8, "#e8c97a",
                    1, "#fff",
                  ],
                  "heatmap-radius": [
                    "interpolate", ["linear"], ["zoom"],
                    0, 2, 12, 20,
                  ],
                  "heatmap-opacity": 0.6,
                }}
              />
            )}
          </Source>
        )}

        {layers.has("events") && (
          <Source
            id="events"
            type="geojson"
            data={filteredEvents as GeoJSON.FeatureCollection}
          >
            <Layer
              id="events-points"
              type="circle"
              paint={{
                "circle-color": EVENT_MARKER_COLOR,
                "circle-radius": 8,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#05070f",
              }}
            />
          </Source>
        )}

        {hover && !popup && (
          <Popup
            longitude={hover.lng}
            latitude={hover.lat}
            closeButton={false}
            closeOnClick={false}
            anchor="top"
            offset={12}
            className="as-popup"
            maxWidth="200px"
          >
            <p className="px-1 py-0.5 text-xs font-medium text-ink">
              {hover.label}
            </p>
          </Popup>
        )}

        {popup && (
          <Popup
            longitude={popup.lng}
            latitude={popup.lat}
            anchor="bottom"
            offset={14}
            closeButton={false}
            onClose={() => setPopup(null)}
            className="as-popup"
            maxWidth="280px"
          >
            <MapPopupContent
              popup={popup}
              onZoom={() =>
                mapRef.current?.easeTo({
                  center: [popup.lng, popup.lat],
                  zoom: 10,
                  duration: 800,
                })
              }
            />
          </Popup>
        )}
      </Map>

      {entitiesLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-void/40">
          <p className="rounded-full border border-border bg-night/90 px-4 py-2 text-sm text-ink backdrop-blur">
            {t("map.loading")}
          </p>
        </div>
      )}
      {entitiesError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <p className="rounded-xl border border-border bg-night/90 px-4 py-3 text-sm text-ink backdrop-blur">
            {t("map.error")}
          </p>
        </div>
      )}
      {!entitiesLoading &&
        !entitiesError &&
        filteredEntities.features.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center">
            <p className="rounded-xl border border-border bg-night/90 px-4 py-3 text-sm text-muted backdrop-blur">
              {t("map.no_results")}
            </p>
          </div>
        )}

      <div className="pointer-events-none absolute left-1/2 top-4 z-20 flex w-full max-w-xl -translate-x-1/2 flex-col items-center gap-3 px-4">
        {entitiesData && (
          <MapSearch data={entitiesData} onSelect={openEntity} />
        )}
        {entitiesData && (
          <div className="hidden sm:block">
            <MapStats data={filteredEntities} />
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-col gap-2">
        <MapFilterPanel
          data={entitiesData ?? { type: "FeatureCollection", features: [] }}
          filters={{
            country: sp.country,
            type: sp.type,
            sector: sp.sector,
            asa: sp.asa,
            continent: sp.continent,
            q: sp.q,
          }}
          onChange={(patch) => setSearch(patch)}
          onReset={() =>
            navigate({
              search: (prev) => ({
                layers: prev.layers,
                focus: prev.focus,
              }),
            })
          }
          open={filterOpen}
          onToggle={() => setFilterOpen(!filterOpen)}
        />
        <MapToolbar
          count={filteredEntities.features.length}
          layers={layers}
          onToggleLayer={toggleLayer}
          onRecenter={() =>
            mapRef.current?.easeTo({ ...AFRICA_VIEW, duration: 800 })
          }
          onExport={exportGeoJson}
          listOpen={listOpen}
          onToggleList={() => setListOpen((v) => !v)}
          fullscreen={fullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
        <MapTypeFilter
          typeCsv={sp.type}
          onChange={(typeCsv) => setSearch({ type: typeCsv })}
          counts={typeCounts}
        />
        <Link
          to="/directory"
          search={{
            country: sp.country,
            type: sp.type,
            sector: sp.sector,
            asa: sp.asa,
          }}
          className="pointer-events-auto inline-flex w-fit items-center gap-2 rounded-full border border-border bg-night/80 px-3 py-1.5 text-sm text-stellar-dim backdrop-blur hover:bg-surface hover:text-stellar"
        >
          {t("map.view_directory")} →
        </Link>
      </div>

      {listOpen && (
        <div className="pointer-events-none absolute right-4 top-4 z-20 bottom-20 md:bottom-4">
          <MapEntityList
            features={filteredEntities.features}
            selectedSlug={
              popup?.kind === "entity" ? popup.slug : undefined
            }
            onSelect={openEntity}
            onClose={() => setListOpen(false)}
          />
        </div>
      )}

      <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden sm:block">
        <div className="pointer-events-auto">
          <MapLegend showEvents={layers.has("events")} />
        </div>
      </div>
    </div>
  );
}
