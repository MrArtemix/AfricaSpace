import { Link } from "@tanstack/react-router";
import { MapIcon, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Starfield } from "~/components/ui/starfield";
import { useSession } from "~/lib/auth";

function AnimatedTitle({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <span>
      {words.map((word, i) => (
        <span
          key={`hw-${word}-${i}`}
          className="hero-word"
          style={{ animationDelay: `${200 + i * 120}ms` }}
        >
          {word}{" "}
        </span>
      ))}
    </span>
  );
}

export function EventsHero() {
  const { t } = useTranslation();
  const { data: session } = useSession();

  return (
    <section className="bg-cosmos relative overflow-hidden rounded-2xl border border-border/60 px-5 py-8 sm:px-8 sm:py-10">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <Starfield count={36} />
      </div>
      <div className="film-grain pointer-events-none" />
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stellar-dim">
            {t("eventsPage.mission_label")}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink text-balance sm:text-4xl">
            <AnimatedTitle text={t("eventsPage.title")} />
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            {t("eventsPage.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/map"
            search={{ layers: "events" }}
            className="chip-interactive inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-night/60 px-4 text-sm font-medium text-ink backdrop-blur hover:border-stellar/40"
          >
            <MapIcon className="size-4 text-stellar-dim" />
            {t("eventsPage.map_layer")}
          </Link>
          {session?.user && (
            <Link
              to="/dashboard/events/new"
              className="btn-primary inline-flex h-10 items-center gap-2 rounded-xl bg-solar px-4 text-sm font-semibold text-night hover:bg-solar-dim active:scale-[0.98]"
            >
              <Plus className="size-4" />
              {t("eventsPage.create_cta")}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
