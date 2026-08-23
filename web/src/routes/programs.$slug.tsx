import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, BarChart3, BookOpen, Building2, CalendarDays, CheckCircle2,
  Circle, ExternalLink, FileText, Globe2, Lightbulb, Rocket, Satellite,
  Star, Target, TrendingUp, Users2, Zap,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  programBySlugQueryOptions,
  statusColor,
  DOMAIN_COLORS,
  type ProgramDetailResponse,
  type ProgramMilestone,
  type ProgramPartner,
  type ProgramObjective,
  type ProgramImpact,
  type ProgramAnalytic,
  type ProgramTechnology,
  type ProgramDocument,
} from "~/lib/programs";
import { ProgramCard } from "~/components/programs/program-card";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

export const Route = createFileRoute("/programs/$slug")({
  component: ProgramDetailPage,
});

type Tab = "overview" | "objectives" | "impacts" | "technologies" | "timeline" | "partners" | "documents";

function ProgramDetailPage() {
  const { t } = useTranslation();
  const { slug } = Route.useParams();
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const { data: program, isLoading, error } = useQuery(programBySlugQueryOptions(slug));

  useSeo({
    title: program ? `${program.title} — Africa Space` : `${t("programs.title")} — Africa Space`,
    description: program?.summary ?? t("programs.subtitle"),
    image: program?.imageUrl ?? undefined,
  });

  if (isLoading) return <DetailSkeleton />;

  if (error || !program) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <BackLink />
        <div className="mt-16 rounded-2xl border border-border bg-surface/60 p-12 text-center">
          <p className="text-muted">{t("programs.not_found", "Programme introuvable.")}</p>
        </div>
      </div>
    );
  }

  const sc = statusColor(program.status);
  const domainColor = DOMAIN_COLORS[program.domain] ?? "text-muted";

  // Onglets — n'afficher que ceux qui ont du contenu
  const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "overview",     label: "Aperçu",        icon: <BookOpen className="size-3.5" /> },
    ...(program.objectives.length   ? [{ id: "objectives"   as Tab, label: "Objectifs",    icon: <Target className="size-3.5" />,    count: program.objectives.length }]   : []),
    ...(program.impacts.length      ? [{ id: "impacts"      as Tab, label: "Impacts",      icon: <TrendingUp className="size-3.5" />, count: program.impacts.length }]      : []),
    ...(program.technologies.length ? [{ id: "technologies" as Tab, label: "Technologies", icon: <Satellite className="size-3.5" />, count: program.technologies.length }] : []),
    ...(program.milestones.length   ? [{ id: "timeline"     as Tab, label: "Chronologie",  icon: <CalendarDays className="size-3.5" />, count: program.milestones.length }] : []),
    ...(program.partners.length     ? [{ id: "partners"     as Tab, label: "Partenaires",  icon: <Users2 className="size-3.5" />,    count: program.partners.length }]     : []),
    ...(program.documents.length    ? [{ id: "documents"    as Tab, label: "Documents",    icon: <FileText className="size-3.5" />,  count: program.documents.length }]    : []),
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <BackLink />

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border">
        {program.imageUrl ? (
          <div className="relative aspect-[21/8] w-full overflow-hidden">
            <img src={program.imageUrl} alt={program.title} className="h-full w-full object-cover brightness-40" />
            <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/50 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
              <HeroMeta program={program} sc={sc} domainColor={domainColor} />
            </div>
          </div>
        ) : (
          <div className="bg-surface/60 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface-2 border border-border">
                <Rocket className="size-7 text-stellar-dim" />
              </div>
              <HeroMeta program={program} sc={sc} domainColor={domainColor} />
            </div>
          </div>
        )}
      </div>

      {/* ── Analytics rapides si présentes ───────────────────────────── */}
      {program.analytics.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {program.analytics.map((a) => (
            <AnalyticMini key={a.label} analytic={a} />
          ))}
        </div>
      )}

      {/* ── Onglets ──────────────────────────────────────────────────── */}
      <div className="mt-6 border-b border-border overflow-x-auto">
        <div className="flex gap-0.5 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap",
                activeTab === tab.id
                  ? "border-solar text-solar"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  activeTab === tab.id ? "bg-solar/20 text-solar" : "bg-surface-2 text-muted",
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Contenu ──────────────────────────────────────────────────── */}
      <div className="mt-6">
        {activeTab === "overview"     && <OverviewTab     program={program} />}
        {activeTab === "objectives"   && <ObjectivesTab   objectives={program.objectives} />}
        {activeTab === "impacts"      && <ImpactsTab      impacts={program.impacts} />}
        {activeTab === "technologies" && <TechnologiesTab technologies={program.technologies} />}
        {activeTab === "timeline"     && <TimelineTab     milestones={program.milestones} />}
        {activeTab === "partners"     && <PartnersTab     partners={program.partners} />}
        {activeTab === "documents"    && <DocumentsTab    documents={program.documents} />}
      </div>

      {/* ── Programmes connexes ──────────────────────────────────────── */}
      {program.related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-widest text-muted">
            Programmes connexes
          </h2>
          <div className="space-y-3">
            {program.related.map((r) => (
              <ProgramCard key={r.id} program={r as any} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ── HeroMeta ──────────────────────────────────────────────────────────────────

function HeroMeta({ program, sc, domainColor }: {
  program: ProgramDetailResponse;
  sc: string;
  domainColor: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {program.featured && (
          <span className="flex items-center gap-1 rounded-full bg-solar/20 px-2.5 py-0.5 text-xs font-semibold text-solar">
            <Star className="size-3" /> Vedette
          </span>
        )}
        <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", sc)}>
          {t(`programStatus.${program.status}`)}
        </span>
        <span className={cn("rounded-full border border-border px-2.5 py-0.5 text-xs", domainColor)}>
          {t(`programDomain.${program.domain}`)}
        </span>
      </div>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">{program.title}</h1>
      {program.summary && (
        <p className="mt-2 text-base text-muted leading-relaxed max-w-2xl">{program.summary}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        {program.startDate && (
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            {new Date(program.startDate).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}
            {program.endDate && ` → ${new Date(program.endDate).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}`}
          </span>
        )}
        {program.budget && <span className="font-semibold text-ink/80">{program.budget}</span>}
        {program.countries.length > 0 && (
          <span className="flex items-center gap-1.5">
            <Globe2 className="size-3.5" />
            {program.countries.length} pays
          </span>
        )}
      </div>
    </div>
  );
}

// ── AnalyticMini ──────────────────────────────────────────────────────────────

const COLOR_MAP: Record<string, string> = {
  emerald: "bg-emerald-500",
  blue:    "bg-blue-500",
  amber:   "bg-amber-500",
  violet:  "bg-violet-500",
  teal:    "bg-teal-500",
  stellar: "bg-stellar",
  pink:    "bg-pink-500",
};

function AnalyticMini({ analytic }: { analytic: ProgramAnalytic }) {
  const pct = analytic.max ? Math.min(100, Math.round((analytic.value / analytic.max) * 100)) : null;
  const barColor = COLOR_MAP[analytic.color ?? "stellar"] ?? "bg-stellar";

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-3">
      <p className="text-[11px] text-muted truncate mb-1">{analytic.label}</p>
      <p className="text-lg font-bold text-ink">
        {analytic.value.toLocaleString()}
        {analytic.unit && <span className="ml-1 text-xs font-normal text-muted">{analytic.unit}</span>}
      </p>
      {pct !== null && (
        <div className="mt-1.5 h-1 w-full rounded-full bg-surface-2">
          <div className={cn("h-1 rounded-full transition-all", barColor)} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

// ── OverviewTab ───────────────────────────────────────────────────────────────

function OverviewTab({ program }: { program: ProgramDetailResponse }) {
  return (
    <div className="space-y-5">
      {program.content && (
        <div className="rounded-xl border border-border bg-surface/60 p-6">
          <h3 className="mb-3 text-sm font-semibold text-ink flex items-center gap-2">
            <BookOpen className="size-4 text-muted" /> Description complète
          </h3>
          <div className="text-[15px] text-ink/80 leading-relaxed whitespace-pre-wrap">
            {program.content}
          </div>
        </div>
      )}

      {program.countries.length > 0 && (
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink flex items-center gap-2">
            <Globe2 className="size-4 text-blue-400" />
            Pays impliqués
            <span className="text-xs text-muted">({program.countries.length})</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {program.countries.map((cc) => (
              <span key={cc} className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-mono text-muted">
                {cc}
              </span>
            ))}
          </div>
        </div>
      )}

      {program.entityName && (
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Entité porteuse</h3>
          <Link
            to="/entity/$slug"
            params={{ slug: program.entitySlug }}
            className="inline-flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:bg-surface-2"
          >
            {program.entityLogoUrl ? (
              <img src={program.entityLogoUrl} alt={program.entityName} className="size-10 rounded-lg object-cover" />
            ) : (
              <span className="flex size-10 items-center justify-center rounded-lg bg-surface-2">
                <Building2 className="size-5 text-muted" />
              </span>
            )}
            <div>
              <p className="font-medium text-ink">{program.entityName}</p>
              {program.entityCountry && <p className="text-xs text-muted uppercase">{program.entityCountry}</p>}
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}

// ── ObjectivesTab ─────────────────────────────────────────────────────────────

function ObjectivesTab({ objectives }: { objectives: ProgramObjective[] }) {
  if (!objectives.length) return <EmptyState label="Aucun objectif défini." />;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {objectives.map((obj, i) => (
        <div key={obj.label} className="rounded-xl border border-border bg-surface/60 p-5 flex gap-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-stellar/10 border border-stellar/20">
            <Target className="size-4 text-stellar-dim" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">#{i + 1}</span>
              <p className="text-sm font-semibold text-ink">{obj.label}</p>
            </div>
            {obj.description && <p className="text-sm text-muted leading-relaxed">{obj.description}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── ImpactsTab ────────────────────────────────────────────────────────────────

function ImpactsTab({ impacts }: { impacts: ProgramImpact[] }) {
  if (!impacts.length) return <EmptyState label="Aucun impact défini." />;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {impacts.map((imp) => (
          <div key={imp.metric} className="rounded-xl border border-border bg-surface/60 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="size-3.5 text-solar shrink-0" />
              <p className="text-xs text-muted truncate">{imp.metric}</p>
            </div>
            <p className="text-2xl font-bold text-ink">
              {imp.value}
              {imp.unit && <span className="ml-1 text-sm font-normal text-muted">{imp.unit}</span>}
            </p>
            {imp.description && <p className="mt-1 text-xs text-muted leading-relaxed">{imp.description}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── TechnologiesTab ───────────────────────────────────────────────────────────

function TechnologiesTab({ technologies }: { technologies: ProgramTechnology[] }) {
  if (!technologies.length) return <EmptyState label="Aucune technologie renseignée." />;

  const grouped: Record<string, ProgramTechnology[]> = {};
  for (const t of technologies) {
    const key = t.category ?? "Autre";
    grouped[key] ??= [];
    grouped[key].push(t);
  }

  return (
    <div className="space-y-5">
      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat}>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">{cat}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {items.map((tech) => (
              <div key={tech.name} className="rounded-xl border border-border bg-surface/60 p-4 flex gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 border border-teal-500/20">
                  <Satellite className="size-4 text-teal-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{tech.name}</p>
                  {tech.description && <p className="mt-0.5 text-xs text-muted leading-relaxed">{tech.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── TimelineTab ───────────────────────────────────────────────────────────────

function TimelineTab({ milestones }: { milestones: ProgramMilestone[] }) {
  if (!milestones.length) return <EmptyState label="Aucun jalon enregistré." />;
  const now = new Date();

  return (
    <div className="relative pl-6">
      <div className="absolute left-2 top-0 bottom-0 w-px bg-border" />
      <div className="space-y-5">
        {milestones.map((m, idx) => {
          const date = new Date(m.date);
          const isPast = date < now || m.achieved;
          const isNext = !isPast && milestones.slice(0, idx).every((p) => new Date(p.date) < now || p.achieved);
          return (
            <div key={m.id} className="relative flex gap-4">
              <div className={cn(
                "absolute -left-6 flex size-5 items-center justify-center rounded-full border-2 bg-deep",
                m.achieved ? "border-emerald-500" : isNext ? "border-solar" : "border-border",
              )}>
                {m.achieved
                  ? <CheckCircle2 className="size-3 text-emerald-400" />
                  : <Circle className={cn("size-3", isNext ? "text-solar" : "text-muted")} />
                }
              </div>
              <div className={cn(
                "flex-1 rounded-xl border p-4",
                m.achieved ? "border-emerald-500/20 bg-emerald-500/5" : isNext ? "border-solar/30 bg-solar/5" : "border-border bg-surface/60",
              )}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={cn("font-medium text-sm", m.achieved ? "text-emerald-300" : isNext ? "text-solar" : "text-ink")}>
                      {m.title}
                    </p>
                    {m.description && <p className="mt-1 text-xs text-muted">{m.description}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-xs text-muted whitespace-nowrap">
                      {date.toLocaleDateString("fr-FR", { year: "numeric", month: "short" })}
                    </span>
                    {m.achieved && <p className="text-[10px] text-emerald-400 mt-0.5">✓ Accompli</p>}
                    {isNext && <p className="text-[10px] text-solar mt-0.5">→ Prochain</p>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── PartnersTab ───────────────────────────────────────────────────────────────

const PARTNER_TYPE_LABEL: Record<string, string> = {
  agency:      "Agences spatiales",
  funder:      "Bailleurs de fonds",
  university:  "Universités & Recherche",
  industry:    "Industrie spatiale",
  institution: "Institutions",
  other:       "Autres partenaires",
};

function PartnersTab({ partners }: { partners: ProgramPartner[] }) {
  if (!partners.length) return <EmptyState label="Aucun partenaire enregistré." />;

  const grouped: Record<string, ProgramPartner[]> = {};
  for (const p of partners) {
    const key = p.type ?? "other";
    grouped[key] ??= [];
    grouped[key].push(p);
  }

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([type, list]) => (
        <div key={type}>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">
            {PARTNER_TYPE_LABEL[type] ?? type}
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {list.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface/60 p-3">
                {p.logoUrl
                  ? <img src={p.logoUrl} alt={p.name} className="size-9 rounded object-contain" />
                  : (
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2">
                      <Users2 className="size-4 text-muted" />
                    </div>
                  )
                }
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {p.acronym ? `${p.acronym} — ${p.name}` : p.name}
                  </p>
                  {p.country && <p className="text-xs text-muted uppercase">{p.country}</p>}
                </div>
                {p.websiteUrl && (
                  <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer"
                    className="shrink-0 text-muted hover:text-solar transition-colors" title={p.name}>
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── DocumentsTab ──────────────────────────────────────────────────────────────

const DOC_TYPE_ICON: Record<string, React.ReactNode> = {
  "Accord":        <FileText className="size-4 text-blue-400" />,
  "Rapport":       <BarChart3 className="size-4 text-violet-400" />,
  "Communiqué":    <Lightbulb className="size-4 text-amber-400" />,
  "Fiche technique": <Satellite className="size-4 text-teal-400" />,
};

function DocumentsTab({ documents }: { documents: ProgramDocument[] }) {
  if (!documents.length) return <EmptyState label="Aucun document disponible." />;

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <a
          key={doc.url}
          href={doc.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 rounded-xl border border-border bg-surface/60 p-4 transition-colors hover:bg-surface-2 hover:border-stellar/40 group"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 border border-border">
            {DOC_TYPE_ICON[doc.type] ?? <FileText className="size-4 text-muted" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink group-hover:text-solar transition-colors truncate">
              {doc.title}
            </p>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-muted">
              <span className="rounded border border-border px-1.5 py-0.5">{doc.type}</span>
              {doc.date && <span>{new Date(doc.date).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}</span>}
              {doc.language && <span className="font-mono">{doc.language}</span>}
            </div>
          </div>
          <ExternalLink className="size-4 shrink-0 text-muted group-hover:text-solar transition-colors" />
        </a>
      ))}
    </div>
  );
}

// ── Utilitaires ───────────────────────────────────────────────────────────────

function BackLink() {
  return (
    <Link to="/programs" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-solar transition-colors">
      <ArrowLeft className="size-4" />
      Tous les programmes
    </Link>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-10 text-center">
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="skeleton h-5 w-40 rounded" />
      <div className="skeleton aspect-[21/8] w-full rounded-2xl" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {[1,2,3,4,5].map((i) => <div key={i} className="skeleton h-16 rounded-xl" />)}
      </div>
      <div className="flex gap-1 border-b border-border pb-0">
        {[1,2,3,4].map((i) => <div key={i} className="skeleton h-8 w-24 rounded" />)}
      </div>
      <div className="space-y-3">
        {[1,2,3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
      </div>
    </div>
  );
}
