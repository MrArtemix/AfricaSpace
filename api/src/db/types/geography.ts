/**
 * Custom Drizzle type pour PostGIS.
 *
 * Drizzle ne binde pas PostGIS nativement : on stocke du GeoJSON sérialisé,
 * et on wrappe les INSERT via les helpers de `src/lib/geojson.ts`
 * (`ST_GeomFromGeoJSON(...)::geography`). Au SELECT, on projette toujours
 * explicitement en GeoJSON via `asGeoJSON(col)` — ne jamais sélectionner une
 * colonne geography brute (le mapper planterait sur le WKB binaire).
 *
 * drizzle-kit met des guillemets autour de `"geography(Point, 4326)"` dans le
 * SQL généré, ce qui casse Postgres : `scripts/fix-custom-types.ts` les retire
 * après `drizzle-kit generate`.
 */
import { customType } from "drizzle-orm/pg-core";

export type GeoKind = "Point" | "LineString" | "Polygon" | "MultiPolygon";

type GeoJSONFor<K extends GeoKind> = K extends "Point"
  ? GeoJSON.Point
  : K extends "LineString"
    ? GeoJSON.LineString
    : K extends "Polygon"
      ? GeoJSON.Polygon
      : K extends "MultiPolygon"
        ? GeoJSON.MultiPolygon
        : GeoJSON.Geometry;

export const geography = <K extends GeoKind>(kind: K, srid = 4326) =>
  customType<{ data: GeoJSONFor<K>; driverData: string }>({
    dataType: () => `geography(${kind}, ${srid})`,
    toDriver: (v) => JSON.stringify(v),
    fromDriver: (v) => JSON.parse(v) as GeoJSONFor<K>,
  });
