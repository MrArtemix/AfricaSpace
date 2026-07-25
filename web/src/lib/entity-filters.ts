/**
 * Helpers partagés annuaire ↔ carte pour les filtres URL.
 */

export type SharedEntitySearch = {
  country?: string;
  type?: string; // CSV
  sector?: string; // CSV
  asa?: boolean;
  continent?: string;
  q?: string;
};

/** Ajoute/retire une valeur d'une liste CSV. */
export function toggleCsv(
  csv: string | undefined,
  value: string,
): string | undefined {
  const set = new Set(csv ? csv.split(",") : []);
  set.has(value) ? set.delete(value) : set.add(value);
  return set.size ? [...set].join(",") : undefined;
}

/** Parse un CSV en tableau (vide si absent). */
export function parseCsv(csv: string | undefined): string[] {
  return csv ? csv.split(",").filter(Boolean) : [];
}

/** Parse bbox=w,s,e,n → [west, south, east, north] ou null. */
export function parseBbox(
  raw: string | undefined,
): [number, number, number, number] | null {
  if (!raw) return null;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return null;
  const [w, s, e, n] = parts as [number, number, number, number];
  return [w, s, e, n];
}

/** Sérialise une bbox pour l'URL. */
export function formatBbox(
  bbox: [number, number, number, number],
): string {
  return bbox.map((n) => n.toFixed(5)).join(",");
}

/** Couches carte activées (CSV). Défaut : entities. */
export type MapLayerId = "entities" | "events" | "heatmap" | "satellite";

export function parseLayers(raw: string | undefined): Set<MapLayerId> {
  const defaults = new Set<MapLayerId>(["entities"]);
  if (!raw) return defaults;
  const allowed: MapLayerId[] = ["entities", "events", "heatmap", "satellite"];
  const set = new Set<MapLayerId>();
  for (const part of raw.split(",")) {
    if ((allowed as string[]).includes(part)) set.add(part as MapLayerId);
  }
  if (!set.has("entities") && !set.has("events")) set.add("entities");
  return set;
}

export function formatLayers(layers: Set<MapLayerId>): string | undefined {
  const list = [...layers];
  // "entities" alone is the default → omit from URL
  if (list.length === 1 && list[0] === "entities") return undefined;
  return list.join(",");
}

/** Point dans bbox [w,s,e,n] ? */
export function pointInBbox(
  lng: number,
  lat: number,
  bbox: [number, number, number, number],
): boolean {
  const [w, s, e, n] = bbox;
  return lng >= w && lng <= e && lat >= s && lat <= n;
}
