/**
 * Couche données de l'annuaire : appelle `GET /entities` via le client RPC
 * type-safe et expose les options de requête React Query.
 */
import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type EntitiesResponse = InferResponseType<typeof api.entities.$get>;
export type EntityListItem = EntitiesResponse["data"][number];
export type Facets = EntitiesResponse["facets"];
export type EntityDetail = InferResponseType<
  (typeof api.entities)[":slug"]["$get"]
>;

export type EntityQuery = {
  search?: string;
  country?: string;
  type?: string; // CSV
  sector?: string; // CSV
  language?: string;
  asa?: boolean;
  sort?: "relevance" | "name" | "created" | "country";
  page?: number;
};

export function entitiesQueryOptions(params: EntityQuery) {
  return queryOptions({
    queryKey: ["entities", params],
    queryFn: async () => {
      const res = await api.entities.$get({
        query: {
          search: params.search || undefined,
          country: params.country || undefined,
          type: params.type || undefined,
          sector: params.sector || undefined,
          language: params.language || undefined,
          asa: params.asa ? "true" : undefined,
          sort: params.sort,
          page: params.page ? String(params.page) : undefined,
        },
      });
      if (!res.ok) throw new Error("Échec du chargement de l'annuaire.");
      return res.json();
    },
  });
}

export type EntityGeoJSON = InferResponseType<
  typeof api.entities.geojson.$get
>;

export function entitiesGeoJsonQueryOptions() {
  return queryOptions({
    queryKey: ["entities-geojson"],
    queryFn: async () => {
      const res = await api.entities.geojson.$get();
      if (!res.ok) throw new Error("Échec du chargement de la carte.");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

export type EntityStats = InferResponseType<typeof api.entities.stats.$get>;

export function entityStatsQueryOptions() {
  return queryOptions({
    queryKey: ["entities-stats"],
    queryFn: async () => {
      const res = await api.entities.stats.$get();
      if (!res.ok) throw new Error("Échec du chargement des statistiques.");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

export type EventsGeoJSON = InferResponseType<
  typeof api.events.geojson.$get
>;

export function eventsGeoJsonQueryOptions() {
  return queryOptions({
    queryKey: ["events-geojson"],
    queryFn: async () => {
      const res = await api.events.geojson.$get();
      if (!res.ok) throw new Error("Échec du chargement des événements carte.");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function entityDetailQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["entity", slug],
    queryFn: async () => {
      const res = await api.entities[":slug"].$get({ param: { slug } });
      if (!res.ok) throw new Error("Entité introuvable.");
      return res.json();
    },
  });
}
