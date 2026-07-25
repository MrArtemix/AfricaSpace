import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type BarometreResponse = InferResponseType<typeof api.barometre.$get>;

export function barometreQueryOptions() {
  return queryOptions({
    queryKey: ["barometre"],
    queryFn: async () => {
      const res = await api.barometre.$get();
      if (!res.ok) throw new Error("Échec du chargement du baromètre.");
      return res.json();
    },
    // Polling léger : « temps réel » sans dépendance WebSocket (F-ASA-03).
    refetchInterval: 30_000,
  });
}
