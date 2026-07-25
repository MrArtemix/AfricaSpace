import { CalendarDays, List } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { EVENT_TYPES, eventTypeAccent } from "~/lib/event-ui";
import type { Phase } from "~/lib/events";
import { cn } from "~/lib/utils";

export type EventsView = "list" | "month";

type EventsFiltersProps = {
  phase: Phase;
  type?: string;
  view: EventsView;
  onPhaseChange: (phase: Phase) => void;
  onTypeChange: (type: string | undefined) => void;
  onViewChange: (view: EventsView) => void;
};

const PHASES: Phase[] = ["before", "during", "after"];

export function EventsFilters({
  phase,
  type,
  view,
  onPhaseChange,
  onTypeChange,
  onViewChange,
}: EventsFiltersProps) {
  const { t } = useTranslation();
  const tabsRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const root = tabsRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>("[data-active='true']");
    if (!active) return;
    const box = root.getBoundingClientRect();
    const link = active.getBoundingClientRect();
    setPill({ left: link.left - box.left, width: link.width, ready: true });
  }, [phase]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          ref={tabsRef}
          className="relative flex flex-1 gap-1 rounded-xl border border-border/80 bg-surface/60 p-1 backdrop-blur-sm"
          role="tablist"
          aria-label={t("eventsPage.phase_filter")}
        >
          <span
            aria-hidden
            className={cn(
              "nav-orbit-pill pointer-events-none absolute top-1 bottom-1 rounded-lg",
              pill.ready && "nav-orbit-pill--ready",
            )}
            style={{
              transform: `translateX(${pill.left}px)`,
              width: pill.width,
              opacity: pill.ready ? 1 : 0,
            }}
          />
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={phase === p}
              data-active={phase === p}
              onClick={() => onPhaseChange(p)}
              className={cn(
                "relative z-10 flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors active:scale-[0.98]",
                phase === p ? "text-ink" : "text-muted hover:text-ink",
              )}
            >
              {t(`eventsPage.${p}`)}
            </button>
          ))}
        </div>

        <div
          className="inline-flex shrink-0 gap-1 rounded-xl border border-border/80 bg-surface/60 p-1"
          role="group"
          aria-label={t("eventsPage.view_toggle")}
        >
          <button
            type="button"
            onClick={() => onViewChange("list")}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium active:scale-[0.98]",
              view === "list"
                ? "bg-stellar/20 text-ink"
                : "text-muted hover:text-ink",
            )}
            aria-pressed={view === "list"}
          >
            <List className="size-4" />
            {t("eventsPage.list_view")}
          </button>
          <button
            type="button"
            onClick={() => onViewChange("month")}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium active:scale-[0.98]",
              view === "month"
                ? "bg-stellar/20 text-ink"
                : "text-muted hover:text-ink",
            )}
            aria-pressed={view === "month"}
          >
            <CalendarDays className="size-4" />
            {t("eventsPage.calendar_view")}
          </button>
        </div>
      </div>

      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label={t("eventsPage.type_filter")}
      >
        <button
          type="button"
          onClick={() => onTypeChange(undefined)}
          className={cn(
            "chip-interactive rounded-full border px-3 py-1 text-xs font-medium active:scale-[0.97]",
            !type
              ? "border-stellar/40 bg-stellar/15 text-stellar-dim"
              : "border-border text-muted hover:text-ink",
          )}
        >
          {t("eventsPage.all_types")}
        </button>
        {EVENT_TYPES.map((key) => {
          const active = type === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onTypeChange(active ? undefined : key)}
              className={cn(
                "chip-interactive rounded-full border px-3 py-1 text-xs font-medium active:scale-[0.97]",
                active
                  ? eventTypeAccent(key)
                  : "border-border text-muted hover:text-ink",
              )}
            >
              {t(`eventType.${key}`)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
