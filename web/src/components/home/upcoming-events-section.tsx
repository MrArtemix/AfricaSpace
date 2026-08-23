import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Calendar, MapPin, ArrowRight, Globe } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { eventsQueryOptions } from "~/lib/events";
import { ScrollReveal } from "~/components/ui/scroll-reveal";

export function UpcomingEventsSection() {
  const { t } = useTranslation();
  const { data: eventsRes, isLoading } = useQuery(
    eventsQueryOptions({ phase: "before", page: 1 }),
  );
  const upcoming = eventsRes?.data?.slice(0, 3) ?? [];

  // If no data from API, show a placeholder with the mock data
  const fallback = !upcoming.length && !isLoading;

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <ScrollReveal>
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
          {t("home.events_live_label")}
        </p>
        <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("home.events_live_title")}
        </h2>
        <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
          {t("home.events_live_subtitle")}
        </p>
      </ScrollReveal>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel h-52 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : fallback ? (
        <div className="text-center">
          <p className="text-sm text-muted">{t("home.events_live_empty")}</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((evt, i) => (
            <ScrollReveal key={evt.id} delay={i * 80}>
              <Link
                to="/events"
                className="group glass-panel specular-surface flex h-full flex-col rounded-2xl p-6 transition-all duration-300 hover:border-solar/25 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]"
              >
                {/* Type badge */}
                <div className="mb-4 inline-flex items-center gap-1.5 self-start rounded-full border border-stellar/15 bg-stellar/[0.06] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.15em] text-stellar-dim/80">
                  <Calendar className="size-3" />
                  {t(`eventType.${evt.type}`, evt.type)}
                </div>

                {/* Date */}
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-solar-dim/80">
                  <Calendar className="size-3.5" />
                  <span>
                    {evt.startDate
                      ? new Date(evt.startDate).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "À venir"}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-display mb-3 flex-1 text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-solar-dim">
                  {evt.title}
                </h3>

                {/* Location */}
                {evt.location && (
                  <div className="flex items-center gap-2 text-xs text-muted/70">
                    {evt.isVirtual ? (
                      <Globe className="size-3.5" />
                    ) : (
                      <MapPin className="size-3.5" />
                    )}
                    <span>{evt.location}</span>
                  </div>
                )}

                {/* Phase badge */}
                <div className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-solar/10 px-3 py-1 text-[0.55rem] font-bold uppercase tracking-[0.15em] text-solar">
                  <div className="size-1.5 rounded-full bg-solar animate-pulse" />
                  {t("event.phase_before", "À venir")}
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      )}

      <ScrollReveal delay={200}>
        <div className="mt-10 text-center">
          <Link
            to="/events"
            className="btn-primary magnetic-cta inline-flex h-12 items-center gap-2 rounded-xl border border-solar/30 bg-solar/10 px-6 font-semibold text-solar backdrop-blur-sm transition-all duration-300 hover:bg-solar/20 hover:shadow-[0_0_24px_rgba(232,201,122,0.15)]"
          >
            {t("home.events_live_all")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  );
}