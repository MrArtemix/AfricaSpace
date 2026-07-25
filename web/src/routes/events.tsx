import { createFileRoute } from "@tanstack/react-router";
import { EventsPage } from "~/components/events/events-page";
import type { Phase } from "~/lib/events";

const PHASES: Phase[] = ["before", "during", "after"];

type EventsSearch = {
  phase?: Phase;
  type?: string;
  view?: "list" | "month";
  page?: number;
  year?: number;
  month?: number;
};

export const Route = createFileRoute("/events")({
  validateSearch: (s: Record<string, unknown>): EventsSearch => ({
    phase: PHASES.includes(s.phase as Phase) ? (s.phase as Phase) : undefined,
    type: typeof s.type === "string" && s.type ? s.type : undefined,
    view: s.view === "month" ? "month" : s.view === "list" ? "list" : undefined,
    page: typeof s.page === "number" && s.page > 1 ? s.page : undefined,
    year: typeof s.year === "number" ? s.year : undefined,
    month: typeof s.month === "number" ? s.month : undefined,
  }),
  component: EventsPage,
});
