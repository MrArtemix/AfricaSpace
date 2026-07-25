import type { StyleSpecification } from "maplibre-gl";

/**
 * Style cartographique « cosmique » : fond nuit profonde + tuiles raster
 * sombres CARTO (gratuites, sans token). Plan B élégant au Mapbox premium du
 * SFD, cohérent avec le thème de la plateforme.
 */
export const COSMIC_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
  sources: {
    carto: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap, © CARTO",
    },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#05070f" } },
    // Raster carto ajouté via JSX (Source déjà dans `sources`)
  ],
};

/** Couleur de marqueur par type d'entité (expression MapLibre `match`). */
export const TYPE_COLOR_MATCH = [
  "match",
  ["get", "type"],
  "gov_agency", "#e8c97a",
  "private_company", "#4f7cff",
  "startup", "#33d6a6",
  "university", "#c98cff",
  "research_lab", "#5ad1e8",
  "media", "#ff8f6b",
  "ngo", "#ffd166",
  "international_org", "#f2e0b4",
  "#9db0ff",
] as const;

/** Liste des types avec leur couleur (pour légende + filtres). */
export const TYPE_COLORS = [
  { key: "gov_agency", color: "#e8c97a" },
  { key: "private_company", color: "#4f7cff" },
  { key: "startup", color: "#33d6a6" },
  { key: "university", color: "#c98cff" },
  { key: "research_lab", color: "#5ad1e8" },
  { key: "media", color: "#ff8f6b" },
  { key: "ngo", color: "#ffd166" },
  { key: "international_org", color: "#f2e0b4" },
] as const;

/** Couleur des marqueurs événements. */
export const EVENT_MARKER_COLOR = "#ff6b9d";

/** Poids heatmap : certif ASA + densité sectorielle légère. */
export function heatmapWeight(props: {
  asaCertified?: boolean;
  type?: string;
  weight?: number;
}): number {
  if (typeof props.weight === "number" && Number.isFinite(props.weight)) {
    return Math.max(0.2, props.weight);
  }
  let w = 1;
  if (props.asaCertified) w += 2;
  if (props.type === "gov_agency" || props.type === "international_org") w += 1;
  if (props.type === "startup") w += 0.5;
  return w;
}

/** Source raster satellite (Esri World Imagery, gratuite, sans token). */
export const SATELLITE_SOURCE = "satellite";
export const SATELLITE_TILES = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
];
export const SATELLITE_ATTRIBUTION = "© Esri, Maxar, Earthstar Geographics";

