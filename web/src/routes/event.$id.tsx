import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  CalendarDays,
  ExternalLink,
  Globe,
  MapPin,
  Tag,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

export const Route = createFileRoute("/event/$id")({
  component: EventDetailPage,
});

function EventDetailPage() {
  const { id } = Route.useParams();
  const { t, i18n } = useTranslation();

  const {
    data: ev,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const res = await api.events[":id"].$get({ param: { id } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const fmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "fr", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const fmtRange = (start: string, end: string | null) => {
    const s = fmt.format(new Date(start));
    if (!end) return s;
    return `${s} — ${fmt.format(new Date(end))}`;
  };

  useSeo({
    title: ev?.title ?? t("eventsPage.not_found"),
    description: ev?.description ?? ev?.title,
    image: ev?.imageUrl,
    url: `https://africaspace.africa/event/${id}`,
    type: "article",
    jsonLd: ev
      ? {
          "@context": "https://schema.org",
          "@type": "Event",
          name: ev.title,
          description: ev.description,
          startDate: ev.startDate,
          endDate: ev.endDate,
          location: ev.isVirtual
            ? undefined
            : ev.location
              ? { "@type": "Place", name: ev.location }
              : undefined,
          organizer: ev.organizer
            ? { "@type": "Organization", name: ev.organizer }
            : undefined,
          url: ev.registrationUrl,
          eventAttendanceMode: ev.isVirtual
            ? "https://schema.org/OnlineEventAttendanceMode"
            : "https://schema.org/OfflineEventAttendanceMode",
        }
      : undefined,
  });

  if (isLoading) {
    return (
      <div className="py-32 text-center text-muted">
        {t("directory.loading")}
      </div>
    );
  }

  if (isError || !ev) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-32 text-center">
        <p className="text-muted">{t("eventsPage.not_found")}</p>
        <Link
          to="/events"
          className="mt-4 inline-block text-stellar-dim hover:text-stellar"
        >
          {t("eventsPage.back")}
        </Link>
      </div>
    );
  }

  const phase =
    ev.phase ??
    (new Date(ev.startDate) > new Date()
      ? "before"
      : !ev.endDate || new Date(ev.endDate) >= new Date()
        ? "during"
        : "after");

  const phaseStyle =
    phase === "during"
      ? "bg-emerald-500/15 text-emerald-300"
      : phase === "before"
        ? "bg-stellar/15 text-stellar-dim"
        : "bg-surface-2 text-muted";

  return (
    <article>
      {ev.imageUrl && (
        <div
          className="h-48 w-full bg-cosmos sm:h-64"
          style={{
            backgroundImage: `linear-gradient(to top, rgba(5,7,15,0.8), rgba(5,7,15,0.2)), url(${ev.imageUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      )}

      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link
          to="/events"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
        >
          ← {t("eventsPage.back")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              phaseStyle,
            )}
          >
            {t(`eventsPage.${phase}`)}
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">
            {t(`eventType.${ev.type}`)}
          </span>
          {ev.lang && (
            <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted uppercase">
              {ev.lang}
            </span>
          )}
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
          {ev.title}
        </h1>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-stellar-dim" />
            {fmtRange(ev.startDate, ev.endDate)}
          </span>
          {ev.isVirtual ? (
            <span className="inline-flex items-center gap-1.5">
              <Globe className="size-4 text-stellar-dim" />
              {t("eventsPage.virtual")}
            </span>
          ) : ev.location ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 text-stellar-dim" />
              {ev.location}
            </span>
          ) : null}
          {ev.organizer && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-4 text-stellar-dim" />
              {ev.organizer}
            </span>
          )}
        </div>

        {ev.description && (
          <section className="mt-8">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("eventsPage.description")}
            </h2>
            <p className="whitespace-pre-line leading-relaxed text-ink/90">
              {ev.description}
            </p>
          </section>
        )}

        {ev.tags && ev.tags.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted">
              <Tag className="size-3.5" /> {t("eventsPage.detail_tags")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {ev.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-ink/80"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {ev.registrationUrl && (
            <a
              href={ev.registrationUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`${t("eventsPage.register")} — ${ev.title}`}
              className="btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-solar px-6 font-semibold text-night hover:bg-solar-dim"
            >
              {t("eventsPage.register")} <ExternalLink className="size-4" />
            </a>
          )}
          {ev.liveUrl && (
            <a
              href={ev.liveUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`${t("eventsPage.live")} — ${ev.title}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-6 font-semibold text-ink hover:bg-surface-2"
            >
              <Globe className="size-4" /> {t("eventsPage.live")}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
