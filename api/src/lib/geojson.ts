/**
 * Helpers pour lire/écrire des colonnes PostGIS `geography` en GeoJSON.
 *
 *   SELECT : `asGeoJSON(entity.coordinates)` → renvoie un GeoJSON.Point.
 *   INSERT : `pointFromGeoJSON(point)` → SQL `ST_GeomFromGeoJSON(...)::geography`.
 *
 * On passe toujours par du GeoJSON côté application, jamais de WKT/WKB.
 */
import { type SQL, sql } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";

/** Projette une colonne geography en GeoJSON au SELECT. */
export const asGeoJSON = <T extends GeoJSON.Geometry = GeoJSON.Geometry>(
  col: AnyColumn,
): SQL<T | null> => sql<T | null>`ST_AsGeoJSON(${col})::json`;

/** Construit une valeur geography à insérer depuis un GeoJSON Point. */
export const pointFromGeoJSON = (point: GeoJSON.Point): SQL =>
  sql`ST_GeomFromGeoJSON(${JSON.stringify(point)})::geography`;

/** Fabrique un GeoJSON Point depuis lon/lat. */
export const point = (lon: number, lat: number): GeoJSON.Point => ({
  type: "Point",
  coordinates: [lon, lat],
});
