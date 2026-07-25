import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  EventsFilters,
  type EventsView,
} from "~/components/events/events-filters";
import { EventsHero } from "~/components/events/events-hero";
import { EventsMonthGrid } from "~/components/events/events-month-grid";
import { EventsSpotlight } from "~/components/events/events-spotlight";
import { EventsStats } from "~/components/events/events-stats";
import { EventsTimeline } from "~/components/events/events-timeline";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { type Phase, eventsQueryOptions } from "~/lib/events";
import { useSeo } from "~/lib/seo";

type EventsSearch = {
  phase?: Phase;
  type?: string;
  view?: "list" | "month";
  page?: number;
  year?: number;
  month?: number;
};

const PAGE_SIZE = 20;

export function EventsPage() {
  const { t } = useTranslation();

  useSeo({
    title: t("eventsPage.title"),
    description: t("eventsPage.description"),
    url: "https://africaspace.africa/events",
  });

  const sp = useSearch({ from: "/events" }) as EventsSearch;
  const navigate = useNavigate({ from: "/events" });
  const phase = sp.phase ?? "before";
  const view: EventsView = sp.view ?? "list";
  const page = sp.page ?? 1;

  const now = new Date();
  const [gridYear, setGridYear] = useState(sp.year ?? now.getFullYear());
  const [gridMonth, setGridMonth] = useState(sp.month ?? now.getMonth());

  const { data, isLoading, isError } = useQuery(
    eventsQueryOptions({ phase, type: sp.type, page }),
  );

  const spotlightEvent = useMemo(() => {
    if (!data?.data?.length) return undefined;
    return data.data.find((e) => e.phase === "before") ?? data.data[0];
  }, [data]);

  const handlePhaseChange = (p: Phase) =>
    navigate({ search: (s) => ({ ...s, phase: p, page: undefined }) });

  const handleTypeChange = (type: string | undefined) =>
    navigate({ search: (s) => ({ ...s, type, page: undefined }) });

  const handleViewChange = (v: EventsView) =>
    navigate({ search: (s) => ({ ...s, view: v, page: undefined }) });

  const handlePageChange = (p: number) =>
    navigate({ search: (s) => ({ ...s, page: p > 1 ? p : undefined }) });

  const handleGridMonthChange = (y: number, m: number) => {
    setGridYear(y);
    setGridMonth(m);
    navigate({
      search: (s) => ({ ...s, year: y, month: m, page: undefined }),
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <ScrollReveal>
        <EventsHero />
      </ScrollReveal>

      <ScrollReveal delay={100}>
        <EventsSpotlight event={spotlightEvent} isLoading={isLoading} />
      </ScrollReveal>

      <ScrollReveal delay={200}>
        <EventsStats />
      </ScrollReveal>

      <ScrollReveal delay={300}>
        <EventsFilters
          phase={phase}
          type={sp.type}
          view={view}
          onPhaseChange={handlePhaseChange}
          onTypeChange={handleTypeChange}
          onViewChange={handleViewChange}
        />
      </ScrollReveal>

      {view === "month" ? (
        <EventsMonthGrid
          year={gridYear}
          month={gridMonth}
          type={sp.type}
          phase={phase}
          onMonthChange={handleGridMonthChange}
        />
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={`skel-${i}`}
              className="h-28 animate-pulse rounded-2xl border border-border/40 bg-surface/30"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="py-16 text-center">
          <p className="text-muted">{t("eventsPage.not_found")}</p>
        </div>
      ) : data && data.data.length > 0 ? (
        <EventsTimeline
          events={data.data}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      ) : (
        <p className="py-16 text-center text-muted">
          {t("eventsPage.no_events")}
        </p>
      )}
    </div>
  );
}
