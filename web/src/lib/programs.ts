import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type ProgramsResponse = InferResponseType<typeof api.programs.$get>;
export type Program = ProgramsResponse["data"][number];

export function programsQueryOptions(params: {
  entityId?: string;
  domain?: string;
  status?: string;
  sort?: "newest" | "oldest" | "title";
  search?: string;
  page?: number;
}) {
  return queryOptions({
    queryKey: ["programs", params],
    queryFn: async () => {
      const res = await api.programs.$get({
        query: {
          entityId: params.entityId,
          domain: params.domain,
          status: params.status,
          sort: params.sort,
          search: params.search,
          page: params.page ? String(params.page) : undefined,
        },
      });
      if (!res.ok) throw new Error("Échec du chargement des programmes.");
      return res.json();
    },
  });
}

export function programBySlugQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["program", "slug", slug],
    queryFn: async () => {
      // @ts-expect-error Hono client types don't fully infer nested param routes
      const res = await api.programs.slug[":slug"].$get({
        param: { slug },
      });
      if (!res.ok) throw new Error("Programme introuvable.");
      return res.json() as Promise<ProgramDetailResponse>;
    },
  });
}

export interface ProgramDetailResponse {
  id: string
  entityId: string
  title: string
  slug: string
  domain: string
  status: string
  summary: string | null
  content: string | null
  imageUrl: string | null
  startDate: string | null
  endDate: string | null
  budget: string | null
  publishedAt: string | null
  createdAt: string | null
  entityName: string
  entitySlug: string
  entityCountry: string
  entityLogoUrl: string | null
}
