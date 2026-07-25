import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock, History, Radio } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AnimatedCounter } from "~/components/ui/animated-counter";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { eventsQueryOptions } from "~/lib/events";
import { cn } from "~/lib/utils";

type StatCardProps = {
  icon: React.ReactNode;
  value: number;
  label: string;
  accent: string;
  delay: number;
};

function StatCard({ icon, value, label, accent, delay }: StatCardProps) {
  return (
    <ScrollReveal delay={delay}>
      <div className="glass-panel group flex items-center gap-3 rounded-xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-stellar/25 hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)]">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            accent,
          )}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <span className="font-display text-2xl font-bold tabular-nums text-ink">
            <AnimatedCounter value={value} duration={1200} />
          </span>
          <p className="truncate text-xs text-muted">{label}</p>
        </div>
      </div>
    </ScrollReveal>
  );
}

export function EventsStats() {
  const { t } = useTranslation();

  const { data: upcoming } = useQuery(
    eventsQueryOptions({ phase: "before", page: 1 }),
  );
  const { data: live } = useQuery(
    eventsQueryOptions({ phase: "during", page: 1 }),
  );
  const { data: past } = useQuery(
    eventsQueryOptions({ phase: "after", page: 1 }),
  );

  const upcomingCount = upcoming?.meta?.total ?? upcoming?.data?.length ?? 0;
  const liveCount = live?.meta?.total ?? live?.data?.length ?? 0;
  const pastCount = past?.meta?.total ?? past?.data?.length ?? 0;
  const total = upcomingCount + liveCount + pastCount;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard
        icon={<CalendarDays className="size-5 text-stellar-dim" />}
        value={total}
        label={t("eventsPage.stats_events_total")}
        accent="bg-stellar/15"
        delay={0}
      />
      <StatCard
        icon={<Clock className="size-5 text-stellar-dim" />}
        value={upcomingCount}
        label={t("eventsPage.stats_events_upcoming")}
        accent="bg-stellar/10"
        delay={80}
      />
      <StatCard
        icon={<Radio className="size-5 text-emerald-300" />}
        value={liveCount}
        label={t("eventsPage.stats_events_live")}
        accent="bg-emerald-500/15"
        delay={160}
      />
      <StatCard
        icon={<History className="size-5 text-muted" />}
        value={pastCount}
        label={t("eventsPage.stats_events_past")}
        accent="bg-surface-2/80"
        delay={240}
      />
    </div>
  );
}
