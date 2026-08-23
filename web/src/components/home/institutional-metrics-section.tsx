import { useTranslation } from "react-i18next";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { useQuery } from "@tanstack/react-query";
import { barometreQueryOptions } from "~/lib/barometre";
import { CountUp } from "~/components/count-up";
import { FileText, ArrowUpRight } from "lucide-react";

export function InstitutionalMetricsSection() {
  const { t } = useTranslation();
  const { data: baro } = useQuery(barometreQueryOptions());
  const metrics = baro?.metrics ?? [];
  const byKey = Object.fromEntries(metrics.map((m) => [m.key, Number(m.value) || 0]));

  const stats = [
    {
      key: "satellites",
      value: byKey.satellites_active ?? 58,
      label: t("home.institutional_stat_satellites"),
    },
    {
      key: "agencies",
      value: byKey.asaf_agencies_count ?? 12,
      label: t("home.institutional_stat_agencies"),
    },
    {
      key: "engineers",
      value: byKey.engineers_trained ?? 15000,
      label: t("home.institutional_stat_engineers"),
    },
    {
      key: "programs",
      value: byKey.national_programs ?? 24,
      label: t("home.institutional_stat_programs"),
    },
  ];

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <ScrollReveal>
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
          {t("home.institutional_label")}
        </p>
        <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("home.institutional_title")}
        </h2>
        <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
          {t("home.institutional_subtitle")}
        </p>
      </ScrollReveal>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <ScrollReveal key={s.key} delay={i * 80}>
            <div className="stat-glow-border glass-panel specular-surface group relative overflow-hidden rounded-2xl px-6 py-8 text-center transition-all duration-300 hover:border-solar/30 hover:shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-solar/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <p className="font-display text-5xl font-bold tabular-nums text-ink sm:text-6xl">
                <CountUp value={s.value} />
                <span className="text-2xl text-solar-dim">+</span>
              </p>
              <p className="mt-3 text-sm font-medium uppercase tracking-wider text-muted">
                {s.label}
              </p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Treaty link */}
      <ScrollReveal delay={300}>
        <div className="mt-10 flex items-center justify-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-border/40" />
          <a
            href="https://au.int/en/treaties/african-space-agency-statute"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-stellar/20 bg-stellar/[0.04] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-stellar-dim transition-all duration-300 hover:border-stellar/40 hover:bg-stellar/[0.08] hover:shadow-[0_0_20px_rgba(79,124,255,0.1)]"
          >
            <FileText className="size-3.5" />
            {t("home.institutional_treaty")}
            <ArrowUpRight className="size-3" />
          </a>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-border/40" />
        </div>
      </ScrollReveal>
    </section>
  );
}