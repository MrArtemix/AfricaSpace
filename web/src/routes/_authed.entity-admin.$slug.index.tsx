import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  Users,
  FileText,
  Megaphone,
  Eye,
  BadgeCheck,
  ExternalLink,
  TrendingUp,
} from "lucide-react";

export const Route = createFileRoute("/_authed/entity-admin/$slug/")({
  component: EntityAdminOverview,
});

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

type EntityData = {
  id: string;
  slug: string;
  name: string;
  country: string;
  type: string;
  verified: boolean;
  asaCertified: boolean;
  shortBio: string | null;
  description: string | null;
  website: string | null;
  contactEmail: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  sectors: string[];
  foundedYear: number | null;
  staff: number | null;
  plan: string;
};

type Stats = {
  teamCount: number;
  publicationCount: number;
  missionCount: number;
  followerCount: number;
};

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: typeof Users;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted">{label}</p>
          <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
        </div>
        <div className={`rounded-lg p-2.5 ${color}`}>
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}

function EntityAdminOverview() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();

  const { data: entity, isLoading: loadingEntity } = useQuery<EntityData>({
    queryKey: ["entity", slug],
    queryFn: async () => {
      const res = await fetch(`${API}/entities/${slug}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const { data: stats, isLoading: loadingStats } = useQuery<Stats>({
    queryKey: ["entity-admin", slug, "stats"],
    queryFn: async () => {
      const entRes = await fetch(`${API}/entities/${slug}`);
      if (!entRes.ok) throw new Error("Not found");
      const ent = await entRes.json();
      const eid = ent.id;

      const [team, pubs, missions, followers] = await Promise.all([
        fetch(`${API}/entities/${eid}/team`).then((r) => r.json()),
        fetch(`${API}/publications?entityId=${eid}`).then((r) => r.json()),
        fetch(`${API}/entities/${eid}/missions`).then((r) => r.json()),
        fetch(`${API}/entities/${eid}/followers`).then((r) => r.json()),
      ]);

      return {
        teamCount: Array.isArray(team) ? team.length : 0,
        publicationCount: pubs?.meta?.total ?? (Array.isArray(pubs) ? pubs.length : 0),
        missionCount: Array.isArray(missions) ? missions.length : 0,
        followerCount: typeof followers?.count === "number" ? followers.count : 0,
      };
    },
    enabled: !!entity,
  });

  if (loadingEntity)
    return <p className="text-muted">{t("directory.loading")}</p>;
  if (!entity)
    return <p className="text-muted">{t("directory.notFound")}</p>;

  return (
    <div className="space-y-6">
      {/* Entity header */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="flex items-start gap-4">
          {entity.logoUrl ? (
            <img
              src={entity.logoUrl}
              alt=""
              className="size-16 rounded-xl object-cover"
            />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-xl bg-stellar/20 text-xl font-bold text-stellar">
              {entity.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-ink">{entity.name}</h2>
              {entity.verified && (
                <BadgeCheck className="size-5 text-emerald-400" />
              )}
              {entity.asaCertified && (
                <span className="rounded-full bg-solar/20 px-2 py-0.5 text-[10px] font-semibold text-solar">
                  AfSA
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              {entity.type.replace(/_/g, " ")} · {entity.country}
              {entity.plan !== "free" && (
                <span className="ml-2 rounded-full bg-stellar/20 px-2 py-0.5 text-[10px] text-stellar">
                  {entity.plan}
                </span>
              )}
            </p>
            {entity.shortBio && (
              <p className="mt-2 line-clamp-2 text-sm text-muted">
                {entity.shortBio}
              </p>
            )}
          </div>
          <Link
            to="/entity/$slug"
            params={{ slug }}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:bg-white/5 hover:text-ink"
          >
            <ExternalLink className="size-3" />
            {t("entitySections.viewPublic", "Voir")}
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("entitySections.team", "Équipe")}
          value={stats?.teamCount ?? 0}
          icon={Users}
          color="bg-blue-500/15 text-blue-400"
        />
        <StatCard
          label={t("entitySections.publications", "Publications")}
          value={stats?.publicationCount ?? 0}
          icon={FileText}
          color="bg-purple-500/15 text-purple-400"
        />
        <StatCard
          label={t("entitySections.missions", "Missions")}
          value={stats?.missionCount ?? 0}
          icon={Megaphone}
          color="bg-amber-500/15 text-amber-400"
        />
        <StatCard
          label={t("entitySections.followers", "Abonnés")}
          value={stats?.followerCount ?? 0}
          icon={TrendingUp}
          color="bg-emerald-500/15 text-emerald-400"
        />
      </div>

      {/* Quick actions */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
          {t("entitySections.quickActions", "Actions rapides")}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/entity-admin/$slug/team"
            params={{ slug }}
            className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-stellar/40 hover:bg-surface"
          >
            <Users className="size-5 text-stellar" />
            <div>
              <p className="text-sm font-medium text-ink">
                {t("entitySections.manageTeam", "Gérer l'équipe")}
              </p>
              <p className="text-xs text-muted">
                {stats?.teamCount ?? 0}{" "}
                {t("entitySections.members", "membres")}
              </p>
            </div>
          </Link>
          <Link
            to="/entity-admin/$slug/publications"
            params={{ slug }}
            className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-stellar/40 hover:bg-surface"
          >
            <FileText className="size-5 text-stellar" />
            <div>
              <p className="text-sm font-medium text-ink">
                {t("entitySections.managePubs", "Publications")}
              </p>
              <p className="text-xs text-muted">
                {stats?.publicationCount ?? 0}{" "}
                {t("entitySections.articles", "articles")}
              </p>
            </div>
          </Link>
          <Link
            to="/entity-admin/$slug/missions"
            params={{ slug }}
            className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-stellar/40 hover:bg-surface"
          >
            <Megaphone className="size-5 text-stellar" />
            <div>
              <p className="text-sm font-medium text-ink">
                {t("entitySections.manageMissions", "Missions")}
              </p>
              <p className="text-xs text-muted">
                {stats?.missionCount ?? 0}{" "}
                {t("entitySections.active", "actives")}
              </p>
            </div>
          </Link>
          <Link
            to="/entity-admin/$slug/profile"
            params={{ slug }}
            className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-stellar/40 hover:bg-surface"
          >
            <Eye className="size-5 text-stellar" />
            <div>
              <p className="text-sm font-medium text-ink">
                {t("entitySections.editProfile", "Modifier le profil")}
              </p>
              <p className="text-xs text-muted">
                {t("entitySections.bioContact", "Bio, contact, détails")}
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
