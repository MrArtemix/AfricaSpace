import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type DiscoveriesResponse = InferResponseType<typeof api.discoveries.$get>;
export type Discovery = DiscoveriesResponse["data"][number];

export function discoveriesQueryOptions(params: {
  entityId?: string;
  page?: number;
}) {
  return queryOptions({
    queryKey: ["discoveries", params],
    queryFn: async () => {
      const res = await api.discoveries.$get({
        query: {
          entityId: params.entityId,
          page: params.page ? String(params.page) : undefined,
        },
      });
      if (!res.ok) throw new Error("Échec du chargement des découvertes.");
      return res.json();
    },
  });
}
