/**
 * Client Pulse (observatoire continental) — queries React Query.
 */
import { queryOptions } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";

export type PulseAxis = "all" | "trends" | "launches" | "policy" | "research";

export type HeartbeatResponse = InferResponseType<
  typeof api.pulse.heartbeat.$get
>;
export type SignalsResponse = InferResponseType<
  typeof api.pulse.signals.$get
>;
export type SpotlightResponse = InferResponseType<
  typeof api.pulse.spotlight.$get
>;
export type CountriesResponse = InferResponseType<
  typeof api.pulse.countries.$get
>;
export type OpportunitiesResponse = InferResponseType<
  typeof api.pulse.opportunities.$get
>;
export type ActivityGeoResponse = InferResponseType<
  typeof api.pulse["activity-geo"]["$get"]
>;
export type CompareResponse = InferResponseType<
  typeof api.pulse.compare.$get
>;

export type PulseSignal = SignalsResponse["data"][number];

export function pulseHeartbeatQueryOptions() {
  return queryOptions({
    queryKey: ["pulse", "heartbeat"],
    queryFn: async () => {
      const res = await api.pulse.heartbeat.$get();
      if (!res.ok) throw new Error("Failed to load pulse heartbeat");
      return res.json();
    },
    refetchInterval: 30_000,
  });
}

export function pulseSpotlightQueryOptions() {
  return queryOptions({
    queryKey: ["pulse", "spotlight"],
    queryFn: async () => {
      const res = await api.pulse.spotlight.$get();
      if (!res.ok) throw new Error("Failed to load pulse spotlight");
      return res.json();
    },
    refetchInterval: 60_000,
  });
}

export function pulseCountriesQueryOptions() {
  return queryOptions({
    queryKey: ["pulse", "countries"],
    queryFn: async () => {
      const res = await api.pulse.countries.$get();
      if (!res.ok) throw new Error("Failed to load pulse countries");
      return res.json();
    },
    staleTime: 60_000,
  });
}

export function pulseOpportunitiesQueryOptions() {
  return queryOptions({
    queryKey: ["pulse", "opportunities"],
    queryFn: async () => {
      const res = await api.pulse.opportunities.$get();
      if (!res.ok) throw new Error("Failed to load pulse opportunities");
      return res.json();
    },
    staleTime: 60_000,
  });
}

export function pulseActivityGeoQueryOptions() {
  return queryOptions({
    queryKey: ["pulse", "activity-geo"],
    queryFn: async () => {
      const res = await api.pulse["activity-geo"].$get();
      if (!res.ok) throw new Error("Failed to load pulse activity geo");
      return res.json();
    },
    staleTime: 120_000,
  });
}

export function pulseCompareQueryOptions(countries: string[]) {
  const key = countries
    .map((c) => c.toUpperCase())
    .sort()
    .join(",");
  return queryOptions({
    queryKey: ["pulse", "compare", key],
    queryFn: async () => {
      const res = await api.pulse.compare.$get({
        query: { countries: key },
      });
      if (!res.ok) throw new Error("Failed to load pulse compare");
      return res.json();
    },
    staleTime: 60_000,
  });
}

export async function fetchPulseSignals(opts: {
  cursor?: string;
  axis?: PulseAxis;
  limit?: number;
}) {
  const res = await api.pulse.signals.$get({
    query: {
      cursor: opts.cursor,
      axis: opts.axis ?? "all",
      limit: opts.limit?.toString(),
    },
  });
  if (!res.ok) throw new Error("Failed to load pulse signals");
  return res.json();
}

export async function sendPulseDigestEmail(opts?: {
  emails?: string[];
  toSelf?: boolean;
}) {
  const res = await api.pulse.digest.email.$post({
    json: {
      emails: opts?.emails,
      toSelf: opts?.toSelf ?? true,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      (body as { error?: { message?: string } } | null)?.error?.message ??
        "Failed to send digest",
    );
  }
  return res.json();
}
