import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/stats")({
  component: GovernanceStats,
});

function GovernanceStats() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.governanceStats")} — ${t("admin.title")}` });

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
      <h3 className="text-lg font-semibold text-white">{t("admin.governanceStats")}</h3>

      {/* Entities */}
      <section>
        <h4 className="mb-3 text-sm font-medium text-muted uppercase tracking-wider">{t("admin.entities")}</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t("admin.totalEntities")} value={stats?.entities?.total} color="text-stellar" />
          <StatCard label={t("admin.verified")} value={stats?.entities?.verified} color="text-emerald-400" />
          <StatCard label={t("admin.certified")} value={stats?.entities?.certified} color="text-amber-400" />
          <StatCard label={t("admin.archived")} value={stats?.entities?.archived} color="text-red-400" />
        </div>
      </section>

      {/* Users & Orgs */}
      <section>
        <h4 className="mb-3 text-sm font-medium text-muted uppercase tracking-wider">{t("admin.users")}</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t("admin.totalUsers")} value={stats?.users} color="text-blue-400" />
          <StatCard label={t("admin.organizations")} value={stats?.organizations} color="text-purple-400" />
          <StatCard label={t("admin.members")} value={stats?.members} color="text-cyan-400" />
        </div>
      </section>

      {/* Content */}
      <section>
        <h4 className="mb-3 text-sm font-medium text-muted uppercase tracking-wider">{t("admin.content")}</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t("admin.totalEvents")} value={stats?.content?.events} color="text-purple-400" />
          <StatCard label={t("admin.governancePublications")} value={stats?.content?.publications} color="text-amber-400" />
          <StatCard label={t("admin.governanceDiscoveries")} value={stats?.content?.discoveries} color="text-cyan-400" />
          <StatCard label={t("admin.governancePrograms")} value={stats?.content?.programs} color="text-rose-400" />
        </div>
      </section>

      {/* Activity */}
      <section>
        <h4 className="mb-3 text-sm font-medium text-muted uppercase tracking-wider">{t("admin.activity")}</h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label={t("admin.followers")} value={stats?.followers} color="text-emerald-400" />
          <StatCard label={t("admin.governancePendingRequests")} value={stats?.pendingEntityRequests} color="text-orange-400" />
        </div>
      </section>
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
