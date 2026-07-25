/**
 * Corps de la fiche profil publique : sections conditionnelles
 * (description, expertise, projets, satellites, récompenses, financements, partenaires).
 * Les sections vides sont masquées — aucune placeholder « non renseigné ».
 */
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Building2,
  CalendarDays,
  ExternalLink,
  Landmark,
  Linkedin,
  MapPin,
  Rocket,
  Satellite,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { EntityDetail } from "~/lib/entities";
import { missionsQueryOptions } from "~/lib/missions";
import { EntityTimeline } from "~/components/entity/entity-timeline";

type ProjectItem = {
  title?: string;
  titre?: string;
  description?: string;
  year?: number | string;
  annee?: number | string;
};

type SatelliteItem = {
  name?: string;
  nom?: string;
  launchYear?: number | string;
  annee_lancement?: number | string;
  status?: string;
  statut?: string;
};

type FundingItem = {
  amount?: string;
  montant?: string;
  year?: number | string;
  annee?: number | string;
  source?: string;
};

type PartnerLink = { name: string; slug: string | null };

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-ink/85">
      {children}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
      {children}
    </h2>
  );
}

/** Bandeau infos rapides — uniquement les champs renseignés. */
export function EntityQuickInfo({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const cities = asArray<string>(e.cities);
  const items: { icon: React.ReactNode; label: string; href?: string }[] = [];

  if (e.foundedYear) {
    items.push({
      icon: <CalendarDays className="size-3.5 shrink-0" />,
      label: `${t("entity.founded")} ${e.foundedYear}`,
    });
  }
  if (e.staff) {
    items.push({
      icon: <Users className="size-3.5 shrink-0" />,
      label: `${e.staff} ${t("entity.staff").toLowerCase()}`,
    });
  }
  if (cities.length > 0) {
    items.push({
      icon: <MapPin className="size-3.5 shrink-0" />,
      label: cities.join(", "),
    });
  }
  if (e.website) {
    items.push({
      icon: <ExternalLink className="size-3.5 shrink-0" />,
      label: e.website.replace(/^https?:\/\//, "").replace(/\/$/, ""),
      href: e.website,
    });
  }
  if (e.linkedinUrl) {
    items.push({
      icon: <Linkedin className="size-3.5 shrink-0" />,
      label: "LinkedIn",
      href: e.linkedinUrl,
    });
  }
  if (e.twitterUrl) {
    items.push({
      icon: <ExternalLink className="size-3.5 shrink-0" />,
      label: "X / Twitter",
      href: e.twitterUrl,
    });
  }

  if (items.length === 0) return null;

  return (
    <div className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-border/80 bg-surface/50 p-3 sm:p-4">
      {items.map((item) =>
        item.href ? (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:text-ink"
          >
            {item.icon}
            <span className="max-w-[220px] truncate">{item.label}</span>
          </a>
        ) : (
          <span
            key={item.label}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-muted"
          >
            {item.icon}
            {item.label}
          </span>
        ),
      )}
    </div>
  );
}

export function EntityAboutProfile({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const { data: missions } = useQuery(missionsQueryOptions(e.id));

  const expertise = asArray<string>(e.expertiseDomains);
  const technologies = asArray<string>(e.technologies);
  const projects = asArray<ProjectItem>(e.projects);
  const satellites = asArray<SatelliteItem>(e.satellites);
  const awards = asArray<string>(e.awards);
  const funding = asArray<FundingItem>(e.funding);
  const photos = asArray<string>(e.photos);
  const partnerLinks = asArray<PartnerLink>(
    (e as EntityDetail & { partnerLinks?: PartnerLink[] }).partnerLinks,
  );
  const partnerNames = partnerLinks.length
    ? partnerLinks
    : asArray<string>(e.partners).map((name) => ({ name, slug: null }));

  const longDesc = e.description || e.shortBio;

  return (
    <div className="space-y-8">
      {longDesc && (
        <section>
          <SectionTitle>{t("entitySections.about")}</SectionTitle>
          <p className="whitespace-pre-line leading-relaxed text-ink/90">
            {longDesc}
          </p>
        </section>
      )}

      {(expertise.length > 0 || technologies.length > 0) && (
        <section className="space-y-4">
          {expertise.length > 0 && (
            <div>
              <SectionTitle>{t("entitySections.expertise_domains")}</SectionTitle>
              <div className="flex flex-wrap gap-1.5">
                {expertise.map((d) => (
                  <Chip key={d}>{d}</Chip>
                ))}
              </div>
            </div>
          )}
          {technologies.length > 0 && (
            <div>
              <SectionTitle>{t("entitySections.technologies")}</SectionTitle>
              <div className="flex flex-wrap gap-1.5">
                {technologies.map((tech) => (
                  <Chip key={tech}>{tech}</Chip>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {projects.length > 0 && (
        <section>
          <SectionTitle>{t("entitySections.projects")}</SectionTitle>
          <div className="space-y-3">
            {projects.map((p, i) => {
              const title = p.title || p.titre || "—";
              const year = p.year ?? p.annee;
              return (
                <div
                  key={`${title}-${i}`}
                  className="rounded-2xl border border-border bg-surface/60 p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2">
                      <Rocket className="size-4 text-stellar-dim" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-ink">{title}</h3>
                        {year != null && year !== "" && (
                          <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                            {year}
                          </span>
                        )}
                      </div>
                      {p.description && (
                        <p className="mt-1 text-sm text-muted">{p.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {missions && missions.length > 0 && (
        <section>
          <SectionTitle>{t("entitySections.missions")}</SectionTitle>
          <div className="space-y-3">
            {missions.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-border bg-surface/60 p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2">
                    <Landmark className="size-4 text-stellar-dim" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-ink">{m.name}</h3>
                      {m.status && (
                        <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                          {m.status}
                        </span>
                      )}
                    </div>
                    {m.description && (
                      <p className="mt-1 text-sm text-muted">{m.description}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <EntityTimeline entity={e} />

      {satellites.length > 0 && (
        <section>
          <SectionTitle>{t("entitySections.satellites")}</SectionTitle>
          <div className="space-y-3">
            {satellites.map((s, i) => {
              const name = s.name || s.nom || "—";
              const year = s.launchYear ?? s.annee_lancement;
              const status = s.status || s.statut;
              return (
                <div
                  key={`${name}-${i}`}
                  className="rounded-2xl border border-border bg-surface/60 p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2">
                      <Satellite className="size-4 text-stellar-dim" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-ink">{name}</h3>
                        {year != null && year !== "" && (
                          <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                            {year}
                          </span>
                        )}
                        {status && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                            {status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(awards.length > 0 || funding.length > 0) && (
        <section className="space-y-6">
          {awards.length > 0 && (
            <div>
              <SectionTitle>{t("entitySections.awards")}</SectionTitle>
              <ul className="space-y-2">
                {awards.map((a) => (
                  <li
                    key={a}
                    className="flex items-start gap-2 text-sm text-ink/90"
                  >
                    <Award className="mt-0.5 size-4 shrink-0 text-solar" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {funding.length > 0 && (
            <div>
              <SectionTitle>{t("entitySections.funding")}</SectionTitle>
              <div className="space-y-3">
                {funding.map((f, i) => {
                  const amount = f.amount || f.montant || "—";
                  const year = f.year ?? f.annee;
                  return (
                    <div
                      key={`${amount}-${i}`}
                      className="flex items-start gap-3 rounded-2xl border border-border bg-surface/60 p-4"
                    >
                      <Building2 className="mt-0.5 size-4 shrink-0 text-stellar-dim" />
                      <div>
                        <p className="font-medium text-ink">{amount}</p>
                        <p className="text-sm text-muted">
                          {[year, f.source].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {partnerNames.length > 0 && (
        <section>
          <SectionTitle>{t("entitySections.partners")}</SectionTitle>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {partnerNames.map((p) =>
              p.slug ? (
                <li key={p.name}>
                  <Link
                    to="/entity/$slug"
                    params={{ slug: p.slug }}
                    className="text-sm font-medium text-stellar-dim hover:text-stellar"
                  >
                    {p.name}
                  </Link>
                </li>
              ) : (
                <li key={p.name} className="text-sm text-ink/80">
                  {p.name}
                </li>
              ),
            )}
          </ul>
        </section>
      )}

      {photos.length > 0 && (
        <section>
          <SectionTitle>{t("entitySections.gallery")}</SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url) => (
              <img
                key={url}
                src={url}
                alt=""
                className="aspect-video w-full rounded-xl object-cover ring-1 ring-white/5"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Affiche uniquement projets / satellites / financements / partenaires (onglets dédiés). */
export function EntityProjectsSection({ projects }: { projects: unknown }) {
  const { t } = useTranslation();
  const items = asArray<ProjectItem>(projects);
  if (!items.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_projects")}</p>;
  }
  return (
    <div className="space-y-3">
      <SectionTitle>{t("entitySections.projects")}</SectionTitle>
      {items.map((p, i) => {
        const title = p.title || p.titre || "—";
        const year = p.year ?? p.annee;
        return (
          <div key={`${title}-${i}`} className="rounded-2xl border border-border bg-surface/60 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-ink">{title}</h3>
              {year != null && year !== "" && (
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">{year}</span>
              )}
            </div>
            {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function EntityFundingSection({ funding }: { funding: unknown }) {
  const { t } = useTranslation();
  const items = asArray<FundingItem>(funding);
  if (!items.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_funding")}</p>;
  }
  return (
    <div className="space-y-3">
      <SectionTitle>{t("entitySections.funding")}</SectionTitle>
      {items.map((f, i) => {
        const amount = f.amount || f.montant || "—";
        const year = f.year ?? f.annee;
        return (
          <div key={`${amount}-${i}`} className="rounded-2xl border border-border bg-surface/60 p-4">
            <p className="font-medium text-ink">{amount}</p>
            <p className="text-sm text-muted">{[year, f.source].filter(Boolean).join(" · ")}</p>
          </div>
        );
      })}
    </div>
  );
}

export function EntityPartnersSection({
  partners,
  partnerLinks,
}: {
  partners: unknown;
  partnerLinks?: PartnerLink[] | null;
}) {
  const { t } = useTranslation();
  const links =
    partnerLinks && partnerLinks.length > 0
      ? partnerLinks
      : asArray<string>(partners).map((name) => ({ name, slug: null as string | null }));
  if (!links.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_partners")}</p>;
  }
  return (
    <div>
      <SectionTitle>{t("entitySections.partners")}</SectionTitle>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">
        {links.map((p) =>
          p.slug ? (
            <li key={p.name}>
              <Link
                to="/entity/$slug"
                params={{ slug: p.slug }}
                className="text-sm font-medium text-stellar-dim hover:text-stellar"
              >
                {p.name}
              </Link>
            </li>
          ) : (
            <li key={p.name} className="text-sm text-ink/80">
              {p.name}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
