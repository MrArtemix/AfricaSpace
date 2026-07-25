import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  BadgeCheck,
  Award,
  Camera,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Satellite,
  ShieldPlus,
  Upload,
} from "lucide-react";
import { entityDetailQueryOptions, type EntityDetail } from "~/lib/entities";
import { teamMembersQueryOptions } from "~/lib/team-members";
import { publicationsQueryOptions } from "~/lib/publications";
import { programsQueryOptions } from "~/lib/programs";
import { ProgramCard } from "~/components/programs/program-card";
import { missionsQueryOptions } from "~/lib/missions";
import { barometreQueryOptions } from "~/lib/barometre";
import { isoToFlag } from "~/lib/flag";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";
import { api } from "~/lib/api";
import { useQuery as useRQ } from "@tanstack/react-query";
import { useSession } from "~/lib/auth";
import { nicheQueryOptions, saveNiche, uploadNicheAsset } from "~/lib/niche";
import {
  EntityAboutProfile,
  EntityFundingSection,
  EntityPartnersSection,
  EntityProjectsSection,
  EntityQuickInfo,
} from "~/components/entity/entity-profile-body";
import { FollowButton } from "~/components/entity/follow-button";

export const Route = createFileRoute("/entity/$slug")({
  component: EntityPage,
});

function getEntitySections(e: EntityDetail): string[] {
  const sections = ["about", "team"];
  const hasExpertise =
    (e.expertiseDomains?.length ?? 0) > 0 || (e.technologies?.length ?? 0) > 0;
  if (hasExpertise) sections.push("expertise");

  const hasProjects = (e.projects as unknown[] | undefined)?.length;
  const hasFunding = (e.funding as unknown[] | undefined)?.length;
  const hasPartners =
    (e.partners?.length ?? 0) > 0 ||
    ((e as EntityDetail & { partnerLinks?: unknown[] }).partnerLinks?.length ?? 0) > 0;

  switch (e.type) {
    case "gov_agency":
      sections.push("missions", "programs", "publications");
      break;
    case "private_company":
      sections.push("services", "missions", "discoveries", "publications");
      break;
    case "startup":
      sections.push("product", "team_detail");
      if (hasFunding) sections.push("funding");
      break;
    case "university":
      sections.push("research", "publications");
      if (hasPartners) sections.push("partnerships");
      break;
    case "research_lab":
      sections.push("research", "publications", "equipment", "missions");
      break;
    case "media":
      sections.push("publications", "shows", "team_detail");
      break;
    case "ngo":
      if (hasProjects) sections.push("projects");
      sections.push("impact", "publications");
      if (hasPartners) sections.push("partners");
      break;
    case "international_org":
      sections.push("members", "barometer", "programs", "publications");
      break;
  }

  if ((e.satellites as unknown[] | undefined)?.length) sections.push("satellites");
  if (e.awards?.length) sections.push("awards");
  sections.push("events");
  if (e.photos?.length) sections.push("gallery");

  return sections;
}

const SECTION_KEYS: Record<string, string> = {
  about: "entitySections.about",
  team: "entitySections.leaders",
  missions: "entitySections.missions",
  programs: "entitySections.programs",
  publications: "entitySections.publications",
  discoveries: "entitySections.discoveries",
  events: "entitySections.events",
  services: "entitySections.services",
  product: "entitySections.product",
  team_detail: "entitySections.team",
  funding: "entitySections.funding",
  research: "entitySections.research",
  partnerships: "entitySections.partnerships",
  equipment: "entitySections.equipment",
  shows: "entitySections.shows",
  projects: "entitySections.projects",
  impact: "entitySections.impact",
  partners: "entitySections.partners",
  members: "entitySections.members",
  barometer: "entitySections.barometer",
  expertise: "entitySections.expertise_domains",
  satellites: "entitySections.satellites",
  awards: "entitySections.awards",
  gallery: "entitySections.gallery",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const TYPE_BADGE_COLORS: Record<string, string> = {
  gov_agency: "bg-blue-500/15 text-blue-300",
  private_company: "bg-emerald-500/15 text-emerald-300",
  startup: "bg-purple-500/15 text-purple-300",
  university: "bg-amber-500/15 text-amber-300",
  research_lab: "bg-cyan-500/15 text-cyan-300",
  media: "bg-rose-500/15 text-rose-300",
  ngo: "bg-yellow-500/15 text-yellow-300",
  international_org: "bg-orange-500/15 text-orange-300",
};

function EntityPage() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { data: niche } = useQuery(nicheQueryOptions());
  const { data: e, isLoading, isError } = useQuery(entityDetailQueryOptions(slug));
  const [activeSection, setActiveSection] = useState<string>("about");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const isOwner = !!session && !!niche && !!e && niche.slug === e.slug;

  async function onBannerUpload(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    if (!file || !e) return;
    setUploadingBanner(true);
    try {
      const url = await uploadNicheAsset("banner", file);
      await saveNiche({ bannerUrl: url });
      queryClient.setQueryData(entityDetailQueryOptions(slug).queryKey, (old: EntityDetail | undefined) =>
        old ? { ...old, bannerUrl: url } : old,
      );
    } finally {
      setUploadingBanner(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  }

  async function onLogoUpload(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    if (!file || !e) return;
    setUploadingLogo(true);
    try {
      const url = await uploadNicheAsset("logo", file);
      await saveNiche({ logoUrl: url });
      queryClient.setQueryData(entityDetailQueryOptions(slug).queryKey, (old: EntityDetail | undefined) =>
        old ? { ...old, logoUrl: url } : old,
      );
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  }

  useSeo({
    title: e ? `${e.name} — Africa Space` : "Africa Space",
    description: e?.shortBio ?? undefined,
    image: e?.logoUrl,
    jsonLd: e
      ? {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: e.name,
          alternateName: e.acronym ?? undefined,
          description: e.description ?? e.shortBio ?? undefined,
          url: e.website ?? undefined,
          logo: e.logoUrl ?? undefined,
          areaServed: e.country,
        }
      : undefined,
  });

  if (isLoading) {
    return <div className="py-32 text-center text-muted">{t("directory.loading")}</div>;
  }
  if (isError || !e) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-32 text-center">
        <p className="text-muted">{t("entity.not_found")}</p>
        <Link
          to="/directory"
          className="mt-4 inline-block text-stellar-dim hover:text-stellar"
        >
          {t("entity.back_to_directory")}
        </Link>
      </div>
    );
  }

  const sections = getEntitySections(e);

  return (
    <article>
      <div
        className={cn(
          "relative z-0 h-40 w-full overflow-hidden bg-cosmos sm:h-56",
          isOwner && "group/banner cursor-pointer",
        )}
        style={
          e.bannerUrl
            ? {
                backgroundImage: `url(${e.bannerUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
        onClick={isOwner ? () => bannerInputRef.current?.click() : undefined}
      >
        <div className="relative mx-auto h-full max-w-5xl px-4">
          <Link
            to="/directory"
            className="absolute left-0 top-4 inline-flex items-center gap-1.5 rounded-full bg-night/60 px-3 py-1.5 text-sm text-white/80 backdrop-blur-sm transition-colors hover:bg-night/80 hover:text-white"
            onClick={(ev) => ev.stopPropagation()}
          >
            <ArrowLeft className="size-4" /> {t("entity.back_to_directory")}
          </Link>
        </div>
        {isOwner && (
          <>
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onBannerUpload}
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-night/0 transition-colors group-hover/banner:bg-night/30">
              {uploadingBanner ? (
                <Loader2 className="size-6 text-white animate-spin" />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-night/60 px-3 py-1.5 text-sm text-white opacity-0 backdrop-blur-sm transition-opacity group-hover/banner:opacity-100">
                  <Upload className="size-4" /> {t("niche.upload_banner")}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4">
        <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div
            className={cn(
              "relative",
              isOwner && "group/logo cursor-pointer",
            )}
            onClick={isOwner ? () => logoInputRef.current?.click() : undefined}
          >
            {e.logoUrl ? (
              <img
                src={e.logoUrl}
                alt=""
                className="size-24 rounded-2xl border-4 border-void object-cover"
              />
            ) : (
              <div className="flex size-24 items-center justify-center rounded-2xl border-4 border-void bg-surface-2 text-2xl font-bold text-stellar-dim">
                {initials(e.name)}
              </div>
            )}
            {isOwner && (
              <>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onLogoUpload}
                />
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-night/0 transition-colors group-hover/logo:bg-night/50">
                  {uploadingLogo ? (
                    <Loader2 className="size-5 text-white animate-spin" />
                  ) : (
                    <Camera className="size-5 text-white opacity-0 transition-opacity group-hover/logo:opacity-100" />
                  )}
                </div>
              </>
            )}
          </div>
          <div className="flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-ink">{e.name}</h1>
              {e.acronym && (
                <span className="text-sm text-muted">({e.acronym})</span>
              )}
              {e.asaCertified && (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-solar/15 px-2.5 py-1 text-xs font-medium text-solar"
                  title={t("entity.certified")}
                >
                  <BadgeCheck className="size-3.5" /> AfSA
                </span>
              )}
              <span className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium",
                TYPE_BADGE_COLORS[e.type] ?? "bg-surface-2 text-muted"
              )}>
                {t(`entityType.${e.type}`)}
              </span>
            </div>
            <p className="mt-1 text-muted">
              {isoToFlag(e.country)} {e.country}
            </p>
            {session && <FollowButton entityId={e.id} className="mt-3" />}
          </div>
        </div>

        <EntityQuickInfo entity={e} />

        {/* Section tabs */}
        <div className="mt-6 flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
          {sections.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveSection(key)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                activeSection === key
                  ? "bg-surface-2 text-ink"
                  : "text-muted hover:text-ink",
              )}
            >
              {t(SECTION_KEYS[key] ?? key)}
            </button>
          ))}
        </div>

        {/* Content + sidebar */}
        <div className="mt-6 grid grid-cols-1 gap-8 pb-16 md:grid-cols-[1fr_280px]">
          <div className="space-y-6">
            {activeSection === "about" && <EntityAboutProfile entity={e} />}
            {activeSection === "team" && <TeamSection entityId={e.id} />}
            {activeSection === "missions" && <MissionsSection entityId={e.id} />}
            {activeSection === "programs" && <ProgramsSection entityId={e.id} />}
            {activeSection === "publications" && <PublicationsSection entityId={e.id} />}
            {activeSection === "discoveries" && <DiscoveriesSection entityId={e.id} />}
            {activeSection === "events" && <EventsSection entityId={e.id} />}
            {activeSection === "services" && <PlaceholderSection text={e.description} />}
            {activeSection === "product" && <PlaceholderSection text={e.description} />}
            {activeSection === "team_detail" && <TeamSection entityId={e.id} />}
            {activeSection === "funding" && <EntityFundingSection funding={e.funding} />}
            {activeSection === "research" && <DiscoveriesSection entityId={e.id} />}
            {activeSection === "partnerships" && (
              <EntityPartnersSection
                partners={e.partners}
                partnerLinks={(e as EntityDetail & { partnerLinks?: { name: string; slug: string | null }[] }).partnerLinks}
              />
            )}
            {activeSection === "equipment" && <PlaceholderSection text={e.description} />}
            {activeSection === "shows" && <PlaceholderSection text={e.description} />}
            {activeSection === "projects" && <EntityProjectsSection projects={e.projects} />}
            {activeSection === "impact" && <PlaceholderSection text={e.budget} />}
            {activeSection === "partners" && (
              <EntityPartnersSection
                partners={e.partners}
                partnerLinks={(e as EntityDetail & { partnerLinks?: { name: string; slug: string | null }[] }).partnerLinks}
              />
            )}
            {activeSection === "members" && <PlaceholderSection text={e.description} />}
            {activeSection === "barometer" && <BarometerSection />}
            {activeSection === "expertise" && <ExpertiseSection entity={e} />}
            {activeSection === "satellites" && <SatellitesSection entity={e} />}
            {activeSection === "awards" && <AwardsSection entity={e} />}
            {activeSection === "gallery" && <GallerySection entity={e} />}
          </div>

          <aside className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-border bg-surface/60 p-5 text-sm">
              <InfoRow label={t("entity.founded")} value={e.foundedYear} />
              <InfoRow label={t("entity.staff")} value={e.staff} />
              <InfoRow label={t("entity.budget")} value={e.budget} />
              {e.cities?.length > 0 && (
                <InfoRow label={t("entitySections.cities")} value={e.cities.join(", ")} />
              )}
              <InfoRow
                label={t("entity.languages")}
                value={e.languages.map((l) => l.toUpperCase()).join(", ") || null}
              />
            </div>

            {e.sectors.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface/60 p-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  {t("entity.sectors")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {e.sectors.map((s: string) => (
                    <span
                      key={s}
                      className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-ink/80"
                    >
                      {t(`sector.${s}`)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {e.website && (
                <a
                  href={e.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-solar px-4 font-semibold text-night hover:bg-solar-dim"
                >
                  <ExternalLink className="size-4" /> {t("entity.visit_site")}
                </a>
              )}
              {e.contactEmail && (
                <a
                  href={`mailto:${e.contactEmail}`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 font-semibold text-ink hover:bg-surface-2"
                >
                  <Mail className="size-4" /> {t("entity.contact")}
                </a>
              )}
              {e.contactPhone && (
                <div className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm text-muted">
                  <Globe className="size-4" /> {e.contactPhone}
                </div>
              )}
              {e.address && (
                <div className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm text-muted">
                  <MapPin className="size-4" /> {e.address}
                </div>
              )}
              {e.coordinates && (
                <Link
                  to="/map"
                  search={{ focus: e.slug }}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-stellar-dim hover:bg-surface-2 hover:text-stellar"
                >
                  <MapPin className="size-4" /> {t("map.view_on_map")}
                </Link>
              )}
              <Link
                to="/claim/$slug"
                params={{ slug: e.slug }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink"
              >
                <ShieldPlus className="size-4" /> {t("entity.claim")}
              </Link>
            </div>

            {(e.linkedinUrl || e.twitterUrl || (e.socialLinks && typeof e.socialLinks === "object" && Object.keys(e.socialLinks as Record<string, string>).length > 0)) && (
              <div className="rounded-2xl border border-border bg-surface/60 p-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  {t("entity.social_follow")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {e.linkedinUrl && (
                    <a
                      href={e.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted hover:text-ink"
                    >
                      LinkedIn
                    </a>
                  )}
                  {e.twitterUrl && (
                    <a
                      href={e.twitterUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted hover:text-ink"
                    >
                      Twitter
                    </a>
                  )}
                  {e.socialLinks && typeof e.socialLinks === "object" &&
                    Object.entries(e.socialLinks as Record<string, string>)
                      .filter(([k]) => k !== "linkedin" && k !== "twitter")
                      .map(([key, url]) => (
                        <a
                          key={key}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted hover:text-ink"
                        >
                          {key}
                        </a>
                      ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </article>
  );
}

function TeamSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();
  const { data: members, isLoading } = useQuery(teamMembersQueryOptions(entityId));

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!members?.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_leaders")}</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_leaders")}
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {members.map((m) => (
          <div key={m.id} className="flex items-start gap-3 rounded-2xl border border-border bg-surface/60 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold text-stellar-dim">
              {initials(m.name)}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-ink">{m.name}</p>
              {m.title && <p className="text-sm text-muted">{m.title}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MissionsSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();
  const { data: missions, isLoading } = useQuery(missionsQueryOptions(entityId));

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!missions?.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_missions")}</p>;

  const fmt = new Intl.DateTimeFormat("fr", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_missions")}
      </h2>
      <div className="space-y-3">
        {missions.map((m) => (
          <div key={m.id} className="rounded-2xl border border-border bg-surface/60 p-5">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-ink">{m.name}</h3>
              {m.status && (
                <span className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  m.status === "active" ? "bg-emerald-500/15 text-emerald-300" :
                  m.status === "completed" ? "bg-surface-2 text-muted" :
                  "bg-stellar/15 text-stellar-dim"
                )}>
                  {m.status}
                </span>
              )}
            </div>
            {m.description && <p className="mt-1 text-sm text-muted line-clamp-2">{m.description}</p>}
            <div className="mt-2 flex gap-3 text-xs text-muted">
              {m.startDate && <span>{fmt.format(new Date(m.startDate))}</span>}
              {m.endDate && <span>→ {fmt.format(new Date(m.endDate))}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgramsSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery(programsQueryOptions({ entityId }));

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!data?.data.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_programs")}</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_programs")}
      </h2>
      <div className="space-y-3">
        {data.data.map((p) => (
          <ProgramCard key={p.id} program={p} showEntity={false} />
        ))}
      </div>
    </div>
  );
}

function PublicationsSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery(publicationsQueryOptions({ entityId }));
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const { data: expandedData, isLoading: loadingExpanded } = useQuery({
    queryKey: ["publication", "slug", expandedSlug],
    queryFn: async () => {
      if (!expandedSlug) return null;
      const res = await api.publications["by-slug"][":slug"].$get({ param: { slug: expandedSlug } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!expandedSlug,
  });

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!data?.data.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_publications")}</p>;

  const regular = data.data.filter((p) => p.type !== "scientific");
  const scientific = data.data.filter((p) => p.type === "scientific");

  const TYPE_COLORS: Record<string, string> = {
    article: "bg-stellar/15 text-stellar",
    press_release: "bg-solar/15 text-solar",
    announcement: "bg-emerald-500/15 text-emerald-300",
    report: "bg-purple-500/15 text-purple-300",
    opinion: "bg-amber-500/15 text-amber-300",
    long_article: "bg-cyan-500/15 text-cyan-300",
    scientific: "bg-indigo-500/15 text-indigo-300",
    photo_album: "bg-pink-500/15 text-pink-300",
    video: "bg-rose-500/15 text-rose-300",
  };

  const renderCard = (p: { id: string; slug: string; type: string; title: string; author: string | null; summary: string | null; publishedAt: string | null }, colorClass?: string) => {
    const isExpanded = expandedSlug === p.slug;
    return (
      <div key={p.id} className={cn("rounded-2xl border transition-colors", isExpanded ? "border-solar/30 bg-surface/80" : "border-border bg-surface/60 hover:border-border/80")}>
        <button
          type="button"
          onClick={() => setExpandedSlug(isExpanded ? null : p.slug)}
          className="w-full text-left p-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", colorClass ?? "border border-border text-muted")}>
                {t(`publicationType.${p.type}`)}
              </span>
              {p.publishedAt && <span className="text-xs text-muted">{new Date(p.publishedAt).toLocaleDateString()}</span>}
            </div>
            <span className="text-xs text-solar font-medium">{isExpanded ? t("feed.see_less") : t("feed.see_more")}</span>
          </div>
          <h3 className="mt-2 font-semibold text-ink">{p.title}</h3>
          {p.author && <p className="mt-1 text-xs text-muted">{p.author}</p>}
          {!isExpanded && p.summary && <p className="mt-1 text-sm text-muted line-clamp-2">{p.summary}</p>}
        </button>

        {isExpanded && (
          <div className="px-5 pb-5">
            {expandedData?.imageUrl && (
              <div className="w-full mb-4 rounded-xl overflow-hidden">
                <img src={expandedData.imageUrl} alt="" className="w-full max-h-[520px] object-cover" />
              </div>
            )}
            {expandedData && (
              <div className="space-y-4">
                {expandedData.summary && <p className="text-[15px] text-ink/80 leading-relaxed font-medium">{expandedData.summary}</p>}
                {expandedData.content && <div className="text-[15px] text-ink/80 leading-relaxed whitespace-pre-wrap">{expandedData.content}</div>}
              </div>
            )}
            {loadingExpanded && (
              <div className="space-y-3 py-4">
                <div className="skeleton h-4 w-full rounded" />
                <div className="skeleton h-4 w-5/6 rounded" />
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {regular.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {t("entitySections.tab_publications")}
          </h2>
          {regular.map((p) => renderCard(p, TYPE_COLORS[p.type] ?? "border border-border text-muted"))}
        </div>
      )}

      {scientific.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-indigo-300/80">
            {t("entitySections.tab_scientific_publications", "Publications scientifiques")}
          </h2>
          {scientific.map((p) => renderCard(p, "bg-indigo-500/15 text-indigo-300"))}
        </div>
      )}
    </div>
  );
}

function DiscoveriesSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();

  const { data, isLoading } = useRQ({
    queryKey: ["discoveries", entityId],
    queryFn: async () => {
      const res = await api.discoveries.$get({ query: { entityId } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!data?.data.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_discoveries")}</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_discoveries")}
      </h2>
      <div className="space-y-3">
        {data.data.map((d) => (
          <div key={d.id} className="rounded-2xl border border-border bg-surface/60 p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                {t(`discoveries.type_${d.type}`)}
              </span>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                {d.domain}
              </span>
            </div>
            <h3 className="mt-2 font-semibold text-ink">{d.title}</h3>
            {d.summary && <p className="mt-1 text-sm text-muted line-clamp-2">{d.summary}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function EventsSection({ entityId }: { entityId: string }) {
  const { t } = useTranslation();

  const { data, isLoading } = useRQ({
    queryKey: ["events", "entity", entityId],
    queryFn: async () => {
      const res = await api.events.$get({ query: {} });
      if (!res.ok) throw new Error("Failed");
      const all = await res.json();
      return { data: all.data.filter((ev: { entityId?: string | null }) => ev.entityId === entityId) };
    },
  });

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!data?.data.length) return <p className="py-8 text-center text-muted">{t("entitySections.empty_events")}</p>;

  const fmt = new Intl.DateTimeFormat("fr", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_events")}
      </h2>
      <div className="space-y-3">
        {data.data.map((ev) => (
          <Link
            key={ev.id}
            to="/event/$id"
            params={{ id: ev.id }}
            className="block rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:bg-surface-2"
          >
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                {t(`eventType.${ev.type}`)}
              </span>
              <span className="text-xs text-muted">{fmt.format(new Date(ev.startDate))}</span>
            </div>
            <h3 className="mt-2 font-semibold text-ink">{ev.title}</h3>
            {ev.location && <p className="mt-1 text-sm text-muted">{ev.location}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}

function BarometerSection() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery(barometreQueryOptions());

  if (isLoading) return <p className="py-8 text-center text-muted">{t("directory.loading")}</p>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.tab_barometer")}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface/60 p-4 text-center">
          <div className="text-2xl font-bold text-solar">{data.live.entities_referenced}</div>
          <div className="mt-1 text-xs uppercase tracking-wide text-muted">
            {t("asaPage.entities_referenced")}
          </div>
        </div>
        {data.metrics.slice(0, 5).map((m) => {
          const n = Number(m.value);
          return (
            <div key={m.key} className="rounded-2xl border border-border bg-surface/60 p-4 text-center">
              <div className="text-2xl font-bold text-solar">
                {Number.isFinite(n) ? n.toLocaleString("fr-FR") : m.value}
                {m.unit ? <span className="ml-1 text-base">{m.unit}</span> : null}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wide text-muted">
                {m.label ?? m.key}
              </div>
            </div>
          );
        })}
      </div>
      {data.live.next_major_event && (
        <div className="rounded-2xl border border-solar/20 bg-solar/5 p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-solar">{t("asaPage.next_event")}</p>
          <p className="mt-1 font-semibold text-ink">{data.live.next_major_event}</p>
        </div>
      )}
    </div>
  );
}

function ExpertiseSection({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const domains = e.expertiseDomains ?? [];
  const techs = e.technologies ?? [];

  if (!domains.length && !techs.length) {
    return <p className="py-8 text-center text-muted">—</p>;
  }

  return (
    <div className="space-y-6">
      {domains.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            {t("entitySections.expertise_domains")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {domains.map((d) => (
              <span
                key={d}
                className="rounded-full border border-stellar/30 bg-stellar/10 px-3 py-1 text-sm text-stellar-dim"
              >
                {d}
              </span>
            ))}
          </div>
        </section>
      )}
      {techs.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            {t("entitySections.technologies")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {techs.map((t2) => (
              <span
                key={t2}
                className="rounded-full border border-border bg-surface px-3 py-1 text-sm text-ink/80"
              >
                {t2}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SatellitesSection({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const sats = (e.satellites as Array<{ name: string; launchYear?: number; status?: string }> | undefined) ?? [];

  if (!sats.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_satellites")}</p>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.satellites")}
      </h2>
      <div className="space-y-3">
        {sats.map((s, i) => (
          <div key={i} className="flex items-start gap-3 rounded-2xl border border-border bg-surface/60 p-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2">
              <Satellite className="size-4 text-stellar-dim" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-ink">{s.name}</p>
              <div className="mt-0.5 flex gap-2 text-xs text-muted">
                {s.launchYear && <span>{s.launchYear}</span>}
                {s.status && (
                  <span className={cn(
                    "rounded-full px-2 py-0.5 font-medium",
                    s.status === "active" ? "bg-emerald-500/15 text-emerald-300" :
                    s.status === "decommissioned" ? "bg-surface-2 text-muted" :
                    "bg-stellar/15 text-stellar-dim"
                  )}>
                    {s.status}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AwardsSection({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const awards = e.awards ?? [];

  if (!awards.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_awards")}</p>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.awards")}
      </h2>
      <div className="space-y-2">
        {awards.map((a, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-surface/60 p-4">
            <Award className="size-5 shrink-0 text-solar" />
            <p className="text-sm text-ink">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function GallerySection({ entity: e }: { entity: EntityDetail }) {
  const { t } = useTranslation();
  const photos = e.photos ?? [];

  if (!photos.length) {
    return <p className="py-8 text-center text-muted">{t("entitySections.empty_gallery")}</p>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("entitySections.gallery")}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, i) => (
          <div key={i} className="aspect-video overflow-hidden rounded-xl border border-border">
            <img
              src={url}
              alt=""
              className="h-full w-full object-cover transition-transform hover:scale-105"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function PlaceholderSection({ text }: { text?: string | number | null }) {
  return (
    <p className="py-8 text-center text-muted">
      {text || "—"}
    </p>
  );
}

function InfoRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </div>
  );
}
