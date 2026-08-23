import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type ProgramsResponse = InferResponseType<typeof api.programs.$get>;
export type Program = ProgramsResponse["data"][number];

export interface ProgramPartner {
  id: string;
  programId: string;
  name: string;
  acronym: string | null;
  type: string;
  country: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  entityId: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface ProgramMilestone {
  id: string;
  programId: string;
  title: string;
  description: string | null;
  date: string;
  achieved: boolean;
  icon: string;
  sortOrder: number;
  createdAt: string;
}

export interface ProgramRelated {
  id: string;
  title: string;
  slug: string;
  domain: string;
  status: string;
  summary: string | null;
  imageUrl: string | null;
  entityName: string;
  entitySlug: string;
  entityLogoUrl: string | null;
}

export interface ProgramObjective {
  label: string;
  description?: string;
  icon?: string;
}

export interface ProgramImpact {
  metric: string;
  value: string;
  unit?: string;
  icon?: string;
  description?: string;
}

export interface ProgramAnalytic {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  color?: string;
}

export interface ProgramTechnology {
  name: string;
  category?: string;
  description?: string;
}

export interface ProgramDocument {
  title: string;
  type: string;
  url: string;
  date?: string;
  language?: string;
}

export interface ProgramDetailResponse {
  id: string;
  entityId: string;
  title: string;
  slug: string;
  domain: string;
  status: string;
  summary: string | null;
  content: string | null;
  imageUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  budget: string | null;
  countries: string[];
  featured: boolean;
  objectives: ProgramObjective[];
  impacts: ProgramImpact[];
  analytics: ProgramAnalytic[];
  technologies: ProgramTechnology[];
  documents: ProgramDocument[];
  publishedAt: string | null;
  createdAt: string | null;
  entityName: string;
  entitySlug: string;
  entityCountry: string;
  entityLogoUrl: string | null;
  partners: ProgramPartner[];
  milestones: ProgramMilestone[];
  related: ProgramRelated[];
}

export interface ProgramStats {
  total: number;
  active: number;
  planned: number;
  completed: number;
  countriesCount: number;
}

export function programsQueryOptions(params: {
  entityId?: string;
  domain?: string;
  status?: string;
  country?: string;
  featured?: boolean;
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
          country: params.country,
          featured: params.featured !== undefined ? String(params.featured) : undefined,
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

export function programStatsQueryOptions() {
  return queryOptions({
    queryKey: ["programs", "stats"],
    queryFn: async () => {
      const res = await (api.programs as any).stats.$get();
      if (!res.ok) throw new Error("Échec du chargement des stats.");
      return res.json() as Promise<ProgramStats>;
    },
    staleTime: 60_000,
  });
}

export function programBySlugQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["program", "slug", slug],
    queryFn: async () => {
      const res = await (api.programs as any).slug[":slug"].$get({ param: { slug } });
      if (!res.ok) throw new Error("Programme introuvable.");
      return res.json() as Promise<ProgramDetailResponse>;
    },
  });
}

/** Couleur de badge selon le statut */
export function statusColor(status: string) {
  switch (status) {
    case "active":    return "bg-emerald-500/15 text-emerald-300 border-emerald-500/20";
    case "completed": return "bg-surface-2 text-muted border-border";
    case "planned":   return "bg-stellar/15 text-stellar-dim border-stellar/20";
    case "suspended": return "bg-amber-500/15 text-amber-300 border-amber-500/20";
    case "cancelled": return "bg-red-500/15 text-red-400 border-red-500/20";
    default:          return "bg-surface-2 text-muted border-border";
  }
}

/** Couleur d'accent du domaine (pour les sections de la liste) */
export const DOMAIN_COLORS: Record<string, string> = {
  earth_observation: "text-teal-400",
  telecom:           "text-blue-400",
  navigation:        "text-violet-400",
  exploration:       "text-orange-400",
  education:         "text-yellow-400",
  research:          "text-pink-400",
  defense:           "text-red-400",
};
