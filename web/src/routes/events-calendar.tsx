import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { eventsQueryOptions } from "~/lib/events";
import {
  getDaysInMonth,
  getFirstDayOfWeek,
  parseIsoDate,
} from "~/lib/event-ui";
import { useSeo } from "~/lib/seo";

type CalendarSearch = { month?: string };

export const Route = createFileRoute("/events-calendar")({
  validateSearch: (s: Record<string, unknown>): CalendarSearch => ({
    month: typeof s.month === "string" ? s.month : undefined,
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const { t, i18n } = useTranslation();
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();

  const now = new Date();
  const [rawYear, rawMonth] = sp.month
    ? sp.month.split("-").map(Number)
    : [now.getFullYear(), now.getMonth()];
  const year = rawYear ?? now.getFullYear();
  const month = rawMonth ?? now.getMonth();

  const lang = i18n.resolvedLanguage ?? "fr";

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(
        new Date(year, month, 1),
      ),
    [lang, year, month],
  );

  const weekdays = useMemo(() => {
    const base = new Date(2024, 0, 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return new Intl.DateTimeFormat(lang, { weekday: "short" }).format(d);
    });
  }, [lang]);

  useSeo({
    title: `${monthLabel} — ${t("nav.events")}`,
    description: t("eventsPage.description"),
    url: `https://africaspace.africa/events-calendar?month=${year}-${String(month + 1).padStart(2, "0")}`,
  });

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  const { data: eventsData } = useQuery(eventsQueryOptions({ page: 1 }));

  const eventsByDay = useMemo(() => {
    const map: Record<
      number,
      NonNullable<typeof eventsData>["data"][number][]
    > = {};
    for (const ev of eventsData?.data ?? []) {
      const { year: ey, month: em, day: ed } = parseIsoDate(ev.startDate);
      if (ey === year && em === month) {
        if (!map[ed]) map[ed] = [];
        map[ed]?.push(ev);
      }
    }
    return map;
  }, [eventsData, year, month]);

  const prevMonth = () => {
    const m = month === 0 ? 11 : month - 1;
    const y = month === 0 ? year - 1 : year;
    navigate({
      search: { month: `${y}-${String(m + 1).padStart(2, "0")}` },
    });
  };

  const nextMonth = () => {
    const m = month === 11 ? 0 : month + 1;
    const y = month === 11 ? year + 1 : year;
    navigate({
      search: { month: `${y}-${String(m + 1).padStart(2, "0")}` },
    });
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const totalEvents = Object.values(eventsByDay).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-ink active:scale-[0.98]"
          aria-label={t("eventsPage.calendar_prev")}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-bold capitalize text-ink">
          {monthLabel}
        </h1>
        <button
          type="button"
          onClick={nextMonth}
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
          const dayEvents = day ? eventsByDay[day] ?? [] : [];

          return (
            <div
              key={i}
              className={`min-h-[72px] rounded-lg bg-void p-1.5 transition-colors sm:min-h-[88px] sm:p-2 ${
                isToday ? "bg-stellar/10 ring-1 ring-stellar/30" : ""
              }`}
            >
              {day && (
                <>
                  <span
                    className={`text-xs tabular-nums ${
                      isToday
                        ? "font-semibold text-stellar-dim"
                        : "text-muted"
                    }`}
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

      {totalEvents === 0 && (
        <p className="mt-8 text-center text-sm text-muted">
          {t("eventsPage.no_events")}
        </p>
      )}

      <div className="mt-6 text-center">
        <Link
          to="/events"
          className="text-sm text-stellar-dim transition-colors hover:text-stellar"
        >
          ← {t("eventsPage.back")}
        </Link>
      </div>
    </main>
  );
}
