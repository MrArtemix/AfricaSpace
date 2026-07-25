import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/_index")({
  component: GovernanceOverview,
});

function GovernanceOverview() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.governance")} — ${t("admin.title")}` });

  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin", "governance", "stats"],
    queryFn: async () => {
      const res = await api.admin.governance.stats.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("admin.totalEntities")} value={stats?.entities?.total} color="text-stellar" />
        <StatCard label={t("admin.verified")} value={stats?.entities?.verified} color="text-emerald-400" />
        <StatCard label={t("admin.totalUsers")} value={stats?.users} color="text-blue-400" />
        <StatCard label={t("admin.totalEvents")} value={stats?.content?.events} color="text-purple-400" />
        <StatCard label={t("admin.governancePublications")} value={stats?.content?.publications} color="text-amber-400" />
        <StatCard label={t("admin.governanceDiscoveries")} value={stats?.content?.discoveries} color="text-cyan-400" />
        <StatCard label={t("admin.governancePrograms")} value={stats?.content?.programs} color="text-rose-400" />
        <StatCard label={t("admin.governancePendingRequests")} value={stats?.pendingEntityRequests} color="text-orange-400" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/admin/governance/sectors"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governanceSectors")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governanceSectorsDesc")}</p>
        </Link>
        <Link
          to="/admin/governance/countries"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governanceCountries")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governanceCountriesDesc")}</p>
        </Link>
        <Link
          to="/admin/governance/featured"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governanceFeatured")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governanceFeaturedDesc")}</p>
        </Link>
        <Link
          to="/admin/governance/announcements"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governanceAnnouncements")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governanceAnnouncementsDesc")}</p>
        </Link>
        <Link
          to="/admin/governance/pulse"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governancePulse")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governancePulseDesc")}</p>
        </Link>
        <Link
          to="/admin/governance/stats"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <h3 className="text-lg font-semibold text-white">{t("admin.governanceStats")}</h3>
          <p className="mt-1 text-sm text-muted">{t("admin.governanceStatsDesc")}</p>
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value?: number; color: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>{value ?? "—"}</p>
    </div>
  );
}
