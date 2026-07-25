import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  PulseActivityMap,
  PulseAxisTabs,
  PulseCountryCompare,
  PulseCountryStrip,
  PulseDigestCard,
  PulseHeartbeat,
  PulseOpportunityRadar,
  PulseSignalCard,
  PulseSpotlight,
} from "~/components/pulse";
import {
  fetchPulseSignals,
  pulseActivityGeoQueryOptions,
  pulseCountriesQueryOptions,
  pulseHeartbeatQueryOptions,
  pulseOpportunitiesQueryOptions,
  pulseSpotlightQueryOptions,
  type PulseAxis,
} from "~/lib/pulse";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/pulse")({
  component: PulsePage,
});

function PulsePage() {
  const { t } = useTranslation();
  const [axis, setAxis] = useState<PulseAxis>("all");
  const sentinelRef = useRef<HTMLDivElement>(null);

  useSeo({
    title: `${t("pulse.title")} — Africa Space`,
    description: t("pulse.subtitle"),
  });

  const heartbeat = useQuery(pulseHeartbeatQueryOptions());
  const spotlight = useQuery(pulseSpotlightQueryOptions());
  const countries = useQuery(pulseCountriesQueryOptions());
  const opportunities = useQuery(pulseOpportunitiesQueryOptions());
  const activityGeo = useQuery(pulseActivityGeoQueryOptions());

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["pulse", "signals", axis],
    queryFn: ({ pageParam }) =>
      fetchPulseSignals({
        cursor: pageParam as string | undefined,
        axis,
      }),
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });

  const signals = data?.pages.flatMap((p) => p.data) ?? [];

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-12">
      <PulseHeartbeat data={heartbeat.data} isLoading={heartbeat.isLoading} />

      <div className="mt-6 space-y-8">
        <PulseSpotlight data={spotlight.data} />

        <PulseDigestCard
          heartbeat={heartbeat.data}
          opportunities={opportunities.data}
        />

        <PulseActivityMap
          data={activityGeo.data}
          isLoading={activityGeo.isLoading}
        />

        <PulseCountryStrip
          data={countries.data}
          isLoading={countries.isLoading}
        />

        <PulseCountryCompare countriesData={countries.data} />

        <PulseOpportunityRadar
          data={opportunities.data}
          isLoading={opportunities.isLoading}
        />

        <PulseAxisTabs value={axis} onChange={setAxis} />

        <section aria-label={t("pulse.stream_title")}>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-ink">
              {t("pulse.stream_title")}
            </h2>
            <Link
              to="/feed"
              className="text-xs font-medium text-muted transition-colors hover:text-stellar-dim"
            >
              {t("pulse.goto_feed")}
            </Link>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl border border-border bg-surface-2/40"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-border bg-surface px-6 py-10 text-center">
              <p className="text-muted">{t("pulse.error")}</p>
            </div>
          ) : signals.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface px-6 py-12 text-center">
              <p className="text-lg text-muted">{t("pulse.empty")}</p>
              <p className="mt-2 text-sm text-muted">{t("pulse.empty_hint")}</p>
              <Link
                to="/directory"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 text-sm font-semibold text-night transition-colors hover:bg-solar-dim"
              >
                {t("pulse.explore_entities")}
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {signals.map((signal) => (
                <PulseSignalCard
                  key={`${signal.signalType}-${signal.id}`}
                  signal={signal}
                />
              ))}

              <div ref={sentinelRef} className="h-4" />

              {isFetchingNextPage && (
                <div className="h-20 animate-pulse rounded-xl border border-border bg-surface-2/40" />
              )}

              {!hasNextPage && signals.length > 0 && (
                <p className="py-4 text-center text-sm text-muted">
                  {t("pulse.end_of_stream")}
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
