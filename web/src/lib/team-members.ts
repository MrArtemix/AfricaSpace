import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type TeamMemberResponse = InferResponseType<
  (typeof api.entities)[":entityId"]["team"]["$get"]
>;
export type TeamMember = TeamMemberResponse[number];

export function teamMembersQueryOptions(entityId: string) {
  return queryOptions({
    queryKey: ["team", entityId],
    queryFn: async () => {
      const res = await api.entities[":entityId"]["team"].$get({
        param: { entityId },
      });
      if (!res.ok) throw new Error("Échec du chargement de l'équipe.");
      return res.json();
    },
    staleTime: 60_000,
  });
}
