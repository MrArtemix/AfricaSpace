import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type PublicationsResponse = InferResponseType<
  typeof api.publications.$get
>;
export type Publication = PublicationsResponse["data"][number];

export type PublicationDetailResponse = InferResponseType<
  typeof api.publications["by-slug"][":slug"]
>;

export function publicationsQueryOptions(params: {
  entityId?: string;
  type?: string;
  sort?: "newest" | "oldest" | "title";
  page?: number;
}) {
  return queryOptions({
    queryKey: ["publications", params],
    queryFn: async () => {
      const res = await api.publications.$get({
        query: {
          entityId: params.entityId,
          type: params.type,
          sort: params.sort,
          page: params.page ? String(params.page) : undefined,
        },
      });
      if (!res.ok) throw new Error("Échec du chargement des publications.");
      return res.json();
    },
  });
}

export function publicationDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["publication", id],
    queryFn: async () => {
      const res = await api.publications[":id"].$get({ param: { id } });
      if (!res.ok) throw new Error("Publication introuvable.");
      return res.json();
    },
  });
}

export function publicationBySlugQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["publication", "slug", slug],
    queryFn: async () => {
      const res = await api.publications["by-slug"][":slug"].$get({
        param: { slug },
      });
      if (!res.ok) throw new Error("Publication introuvable.");
      return res.json();
    },
  });
}
