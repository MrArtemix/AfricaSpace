import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageSquare, Handshake } from "lucide-react";
import { ScrollReveal } from "~/components/ui/scroll-reveal";

export function DiplomaticCtaSection() {
  const { t } = useTranslation();

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <ScrollReveal>
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
          {t("home.diplo_label")}
        </p>
        <h2 className="font-display mx-auto mb-4 max-w-2xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("home.diplo_title")}
        </h2>
        <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
          {t("home.diplo_subtitle")}
        </p>
      </ScrollReveal>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Nation CTA */}
        <ScrollReveal delay={0}>
          <div className="group glass-panel specular-surface relative overflow-hidden rounded-2xl p-8 transition-all duration-300 hover:border-solar/30 hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]">
            <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-solar/5 blur-[50px] transition-all duration-500 group-hover:bg-solar/10" />
            <div className="relative z-10">
              <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-solar/10 text-solar transition-all duration-300 group-hover:bg-solar/15 group-hover:shadow-[0_0_24px_rgba(232,201,122,0.1)]">
                <MessageSquare className="size-6" />
              </div>
              <h3 className="font-display mb-3 text-xl font-semibold text-ink">
                {t("home.diplo_nation_title")}
              </h3>
              <p className="mb-6 text-sm leading-relaxed text-muted">
                {t("home.diplo_nation_body")}
              </p>
              <Link
                to="/about"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-solar/30 bg-solar/10 px-5 text-sm font-semibold text-solar transition-all duration-300 hover:bg-solar/20 hover:shadow-[0_0_20px_rgba(232,201,122,0.15)]"
              >
                {t("home.diplo_nation_cta")}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {/* Partner CTA */}
        <ScrollReveal delay={100}>
          <div className="group glass-panel specular-surface relative overflow-hidden rounded-2xl p-8 transition-all duration-300 hover:border-stellar/30 hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]">
            <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-stellar/5 blur-[50px] transition-all duration-500 group-hover:bg-stellar/10" />
            <div className="relative z-10">
              <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-stellar/10 text-stellar-dim transition-all duration-300 group-hover:bg-stellar/15 group-hover:shadow-[0_0_24px_rgba(79,124,255,0.1)]">
                <Handshake className="size-6" />
              </div>
              <h3 className="font-display mb-3 text-xl font-semibold text-ink">
                {t("home.diplo_partner_title")}
              </h3>
              <p className="mb-6 text-sm leading-relaxed text-muted">
                {t("home.diplo_partner_body")}
              </p>
              <Link
                to="/about"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-stellar/30 bg-stellar/10 px-5 text-sm font-semibold text-stellar-dim transition-all duration-300 hover:bg-stellar/20 hover:shadow-[0_0_20px_rgba(79,124,255,0.15)]"
              >
                {t("home.diplo_partner_cta")}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}