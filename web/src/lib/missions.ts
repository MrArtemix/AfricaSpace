import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type MissionsResponse = InferResponseType<
  (typeof api.entities)[":entityId"]["missions"]["$get"]
>;
export type Mission = MissionsResponse[number];

export function missionsQueryOptions(entityId: string) {
  return queryOptions({
    queryKey: ["missions", entityId],
    queryFn: async () => {
      const res = await api.entities[":entityId"]["missions"].$get({
        param: { entityId },
      });
      if (!res.ok) throw new Error("Échec du chargement des missions.");
      return res.json();
    },
    staleTime: 60_000,
  });
}
