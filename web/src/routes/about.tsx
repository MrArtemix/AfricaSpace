import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Globe2, Landmark, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/about")({ component: AboutPage });

function AboutPage() {
  const { t } = useTranslation();

  useSeo({
    title: `${t("pages.about_title")} — Africa Space`,
    description: t("pages.about_mission_body"),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "About Africa Space",
      description: t("pages.about_mission_body"),
    },
  });

  const stats = [
    { value: "100+", label: t("pages.about_stats_entities"), icon: <Globe2 className="size-5" /> },
    { value: "43", label: t("pages.about_stats_countries"), icon: <Users className="size-5" /> },
    { value: "55", label: t("pages.about_stats_members"), icon: <Landmark className="size-5" /> },
    { value: "1000+", label: t("pages.about_stats_events"), icon: <ExternalLink className="size-5" /> },
  ];

  return (
    <div>
      <section className="bg-cosmos border-b border-border/50">
        <div className="mx-auto max-w-5xl px-4 py-24 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {t("pages.about_title")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            {t("footer.tagline")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="mb-3 text-xl font-semibold text-ink">{t("pages.about_mission")}</h2>
            <p className="leading-relaxed text-muted">{t("pages.about_mission_body")}</p>
          </div>
          <div>
            <h2 className="mb-3 text-xl font-semibold text-ink">{t("pages.about_vision")}</h2>
            <p className="leading-relaxed text-muted">{t("pages.about_vision_body")}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <h2 className="mb-6 text-center text-sm font-semibold uppercase tracking-widest text-solar">
          {t("pages.about_stats_entities").split(" ").slice(-1)}
        </h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-surface/60 p-5 text-center">
              <div className="mb-2 flex justify-center text-stellar-dim">{s.icon}</div>
              <div className="text-2xl font-bold text-solar">{s.value}</div>
              <div className="mt-1 text-xs uppercase tracking-wide text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="mb-3 text-xl font-semibold text-ink">{t("pages.about_team")}</h2>
            <p className="leading-relaxed text-muted">{t("pages.about_team_body")}</p>
          </div>
          <div>
            <h2 className="mb-3 text-xl font-semibold text-ink">{t("pages.about_partners")}</h2>
            <p className="leading-relaxed text-muted">{t("pages.about_partners_body")}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-border/50 bg-cosmos">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="text-2xl font-bold text-ink">{t("pages.about_contribute")}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted">{t("pages.about_contribute_body")}</p>
          <a
            href="https://github.com/africaspace"
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 font-semibold text-night hover:bg-solar-dim"
          >
            GitHub <ExternalLink className="size-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
