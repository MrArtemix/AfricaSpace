import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  getDaysInMonth,
  getFirstDayOfWeek,
  parseIsoDate,
} from "~/lib/event-ui";
import { type EventItem, type Phase, eventsQueryOptions } from "~/lib/events";
import { cn } from "~/lib/utils";

type EventsMonthGridProps = {
  year: number;
  month: number; // 0-indexed
  type?: string;
  phase?: Phase;
  onMonthChange: (year: number, month: number) => void;
};

export function EventsMonthGrid({
  year,
  month,
  type,
  phase,
  onMonthChange,
}: EventsMonthGridProps) {
  const { t, i18n } = useTranslation();
  const now = new Date();

  const { data: eventsData, isLoading } = useQuery(
    eventsQueryOptions({ type, phase, page: 1 }),
  );

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
      month: "long",
      year: "numeric",
    }).format(new Date(year, month, 1));
  }, [year, month, i18n.resolvedLanguage]);

  const weekdays = useMemo(() => {
    const base = new Date(2024, 0, 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
        weekday: "short",
      }).format(d);
    });
  }, [i18n.resolvedLanguage]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  const eventsByDay = useMemo(() => {
    const map: Record<number, EventItem[]> = {};
    for (const ev of eventsData?.data ?? []) {
      const { year: ey, month: em, day: ed } = parseIsoDate(ev.startDate);
      if (ey === year && em === month) {
        if (!map[ed]) map[ed] = [];
        map[ed]?.push(ev);
      }
    }
    return map;
  }, [eventsData, year, month]);

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prev = () => {
    if (month === 0) onMonthChange(year - 1, 11);
    else onMonthChange(year, month - 1);
  };
  const next = () => {
    if (month === 11) onMonthChange(year + 1, 0);
    else onMonthChange(year, month + 1);
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={prev}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-ink active:scale-[0.98]"
          aria-label={t("eventsPage.calendar_prev")}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 className="font-display text-lg font-bold capitalize text-ink">
          {monthLabel}
        </h2>
        <button
          type="button"
          onClick={next}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-ink active:scale-[0.98]"
          aria-label={t("eventsPage.calendar_next")}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-px text-center text-xs font-medium text-muted">
        {weekdays.map((d) => (
          <div key={d} className="py-2 capitalize">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px rounded-xl border border-border/60 bg-border/40 p-px">
        {cells.map((day, i) => {
          const isToday =
            day === now.getDate() &&
            month === now.getMonth() &&
            year === now.getFullYear();
          const dayEvents = day ? (eventsByDay[day] ?? []) : [];

          return (
            <div
              key={i}
              className={cn(
                "min-h-[72px] rounded-lg bg-void p-1.5 transition-colors sm:min-h-[88px] sm:p-2",
                isToday && "bg-stellar/10 ring-1 ring-stellar/30",
                !day && "opacity-40",
              )}
            >
              {day && (
                <>
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      isToday ? "font-semibold text-stellar-dim" : "text-muted",
                    )}
                  >
                    {day}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <Link
                        key={ev.id}
                        to="/event/$id"
                        params={{ id: ev.id }}
                        className="block truncate rounded bg-stellar/20 px-1.5 py-0.5 text-[10px] text-stellar-dim transition-colors hover:bg-stellar/30"
                        title={ev.title}
                      >
                        {ev.title}
                      </Link>
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="block text-[10px] text-muted">
                        {t("eventsPage.calendar_more", {
                          count: dayEvents.length - 3,
                        })}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {isLoading && (
        <p className="mt-4 text-center text-sm text-muted">
          {t("directory.loading")}
        </p>
      )}
    </div>
  );
}
