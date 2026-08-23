import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Globe2,
  Landmark,
  Rocket,
  Calendar,
  Shield,
  FileText,
  Users,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSeo } from "~/lib/seo";
import { ScrollReveal } from "~/components/ui/scroll-reveal";

function GovernanceCard({
  icon: Icon,
  title,
  body,
  accent = "stellar",
}: {
  icon: typeof Globe2;
  title: string;
  body: string;
  accent?: "stellar" | "solar" | "green" | "purple";
}) {
  const colors = {
    stellar: "text-stellar border-stellar/20 bg-stellar/[0.06]",
    solar: "text-solar border-solar/20 bg-solar/[0.06]",
    green: "text-green-400 border-green-400/20 bg-green-400/[0.06]",
    purple: "text-purple-400 border-purple-400/20 bg-purple-400/[0.06]",
  };

  return (
    <ScrollReveal>
      <div className="glass-panel specular-surface h-full rounded-2xl p-6 transition-all duration-300 hover:border-white/[0.08] hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]">
        <div className={`mb-4 inline-flex size-10 items-center justify-center rounded-xl border ${colors[accent]}`}>
          <Icon className="size-5" />
        </div>
        <h3 className="font-display text-base font-semibold text-ink sm:text-lg">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </ScrollReveal>
  );
}

function StepCard({
  number,
  icon: Icon,
  title,
  body,
}: {
  number: string;
  icon: typeof Rocket;
  title: string;
  body: string;
}) {
  return (
    <div className="relative flex flex-col items-center text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-solar/20 bg-solar/5 transition-all duration-300 hover:border-solar/40 hover:bg-solar/10">
        <Icon className="size-6 text-solar" />
      </div>
      <span className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-solar-dim">
        {number}
      </span>
      <h3 className="mb-2 font-display text-base font-semibold text-ink sm:text-lg">{title}</h3>
      <p className="max-w-xs text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}

export const Route = createFileRoute("/governance")({ component: GovernancePage });

function GovernancePage() {
  const { t } = useTranslation();

  useSeo({
    title: `${t("governance.title")} — Africa Space`,
    description: t("governance.subtitle"),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: t("governance.title"),
      description: t("governance.subtitle"),
    },
  });

  const structure = [
    {
      icon: Globe2,
      title: t("governance.structure_ua"),
      body: t("governance.structure_ua_desc"),
      accent: "stellar" as const,
    },
    {
      icon: Landmark,
      title: t("governance.structure_afsa"),
      body: t("governance.structure_afsa_desc"),
      accent: "solar" as const,
    },
    {
      icon: Rocket,
      title: t("governance.structure_aspace"),
      body: t("governance.structure_aspace_desc"),
      accent: "green" as const,
    },
    {
      icon: Calendar,
      title: t("governance.structure_aspex"),
      body: t("governance.structure_aspex_desc"),
      accent: "purple" as const,
    },
    {
      icon: Shield,
      title: t("governance.structure_octal"),
      body: t("governance.structure_octal_desc"),
      accent: "stellar" as const,
    },
  ];

  const methodology = [
    {
      number: "01",
      icon: FileText,
      title: t("governance.methodology_step1_title"),
      body: t("governance.methodology_step1_desc"),
    },
    {
      number: "02",
      icon: Shield,
      title: t("governance.methodology_step2_title"),
      body: t("governance.methodology_step2_desc"),
    },
    {
      number: "03",
      icon: Landmark,
      title: t("governance.methodology_step3_title"),
      body: t("governance.methodology_step3_desc"),
    },
    {
      number: "04",
      icon: ExternalLink,
      title: t("governance.methodology_step4_title"),
      body: t("governance.methodology_step4_desc"),
    },
  ];

  const transparency = [
    {
      icon: Globe2,
      title: t("governance.transparency_data"),
      body: t("governance.transparency_data_desc"),
      accent: "stellar" as const,
    },
    {
      icon: FileText,
      title: t("governance.transparency_audit"),
      body: t("governance.transparency_audit_desc"),
      accent: "solar" as const,
    },
    {
      icon: Users,
      title: t("governance.transparency_moderation"),
      body: t("governance.transparency_moderation_desc"),
      accent: "green" as const,
    },
    {
      icon: Calendar,
      title: t("governance.transparency_report"),
      body: t("governance.transparency_report_desc"),
      accent: "purple" as const,
    },
  ];

  return (
    <div>
      {/* ─── HERO ─── */}
      <section className="bg-cosmos border-b border-border/50">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:py-28">
          <ScrollReveal>
            <span className="hero-word mb-6 inline-flex items-center gap-2.5 rounded-full border border-border/80 bg-surface/50 px-5 py-2 text-xs font-medium tracking-wide text-solar-dim backdrop-blur-sm">
              <span className="orbit-dot relative inline-block size-1.5 rounded-full bg-solar" />
              {t("home.afsa_badge")}
            </span>
            <h1 className="font-display max-w-4xl text-balance text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl md:text-6xl">
              {t("governance.title")}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted sm:text-xl">
              {t("governance.subtitle")}
            </p>
          </ScrollReveal>
        </div>
      </section>

      <div className="section-divider" />

      {/* ─── STRUCTURE ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("governance.structure_title")}
          </p>
          <h2 className="font-display mx-auto mb-14 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("governance.structure_title")}
          </h2>
        </ScrollReveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {structure.map((item, i) => (
            <ScrollReveal key={item.title} delay={i * 100}>
              <GovernanceCard {...item} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <div className="section-divider" />

      {/* ─── MÉTHODOLOGIE ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("governance.methodology_title")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("governance.methodology_title")}
          </h2>
          <p className="mx-auto mb-16 max-w-2xl text-center text-base text-muted">
            {t("governance.methodology_intro")}
          </p>
        </ScrollReveal>
        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute inset-x-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent lg:block" />
          {methodology.map((step, i) => (
            <ScrollReveal key={step.number} delay={i * 120}>
              <StepCard {...step} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <div className="section-divider" />

      {/* ─── TRANSPARENCE ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("governance.transparency_title")}
          </p>
          <h2 className="font-display mx-auto mb-14 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("governance.transparency_title")}
          </h2>
        </ScrollReveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {transparency.map((item, i) => (
            <ScrollReveal key={item.title} delay={i * 100}>
              <GovernanceCard {...item} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <div className="section-divider" />

      {/* ─── CTA FINAL ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-8">
        <ScrollReveal>
          <div className="glass-panel relative overflow-hidden rounded-3xl px-8 py-16 text-center sm:px-16 sm:py-20">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -right-20 -top-20 size-[300px] rounded-full bg-stellar/8 blur-[80px]" />
              <div className="absolute -bottom-20 -left-20 size-[250px] rounded-full bg-solar/6 blur-[70px]" />
            </div>
            <div className="relative z-10">
              <h2 className="font-display mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                {t("governance.cta_aspace")}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted">
                {t("governance.subtitle")}
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/directory"
                  className="btn-primary inline-flex h-12 items-center gap-2 rounded-xl bg-solar px-6 font-semibold text-night transition-all duration-300 hover:shadow-[0_0_24px_rgba(232,201,122,0.25)]"
                >
                  {t("governance.cta_aspace")}
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/asa"
                  className="btn-secondary inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-surface/70 px-6 font-semibold text-ink backdrop-blur-sm transition-all duration-300 hover:border-solar/25 hover:bg-surface-2"
                >
                  {t("governance.cta_asa")}
                </Link>
                <Link
                  to="/events"
                  className="btn-secondary inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-surface/70 px-6 font-semibold text-ink backdrop-blur-sm transition-all duration-300 hover:border-solar/25 hover:bg-surface-2"
                >
                  {t("governance.cta_events")}
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
