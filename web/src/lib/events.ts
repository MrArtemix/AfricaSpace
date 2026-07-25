import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type EventsResponse = InferResponseType<typeof api.events.$get>;
export type EventItem = EventsResponse["data"][number];
export type Phase = "before" | "during" | "after";

export function eventsQueryOptions(params: {
  phase?: Phase;
  type?: string;
  page?: number;
}) {
  return queryOptions({
    queryKey: ["events", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.events.$get({
        query: {
          phase: params.phase,
          type: params.type || undefined,
          page: params.page ? String(params.page) : undefined,
        },
      });
      if (!res.ok) throw new Error("Échec du chargement des événements.");
      return res.json();
    },
  });
}
