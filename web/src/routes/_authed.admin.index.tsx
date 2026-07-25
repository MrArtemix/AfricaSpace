import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const { t } = useTranslation();

  useSeo({ title: t("admin.title") });

  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const res = await api.admin.stats.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) {
    return <p className="text-muted">{t("directory.loading")}</p>;
  }

  const cards = stats
    ? [
        { label: t("adminDashboard.stats_entities"), value: stats.entities, color: "text-stellar", link: "/admin/entities" },
        { label: t("adminDashboard.stats_users"), value: stats.users, color: "text-blue-400", link: "/admin/users" },
        { label: t("adminDashboard.stats_events"), value: stats.events, color: "text-emerald-400", link: "/admin/events" },
        { label: t("adminDashboard.stats_pending"), value: stats.totalPending, color: "text-amber-400", link: undefined },
        { label: t("adminDashboard.stats_publications"), value: stats.publications, color: "text-purple-400", link: undefined },
        { label: t("adminDashboard.stats_discoveries"), value: stats.discoveries, color: "text-cyan-400", link: undefined },
        { label: t("adminDashboard.stats_programs"), value: stats.programs, color: "text-rose-400", link: undefined },
        { label: t("adminDashboard.stats_followers"), value: stats.followers, color: "text-orange-400", link: undefined },
      ]
    : [];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) =>
          card.link ? (
            <Link
              key={card.label}
              to={card.link}
              className="rounded-xl border border-border bg-surface p-5 transition-colors hover:bg-surface-2"
            >
              <p className="text-xs text-muted">{card.label}</p>
              <p className={`mt-1 text-2xl font-bold ${card.color}`}>{card.value}</p>
            </Link>
          ) : (
            <div
              key={card.label}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <p className="text-xs text-muted">{card.label}</p>
              <p className={`mt-1 text-2xl font-bold ${card.color}`}>{card.value}</p>
            </div>
          ),
        )}
      </div>

      {/* Quick links */}
      <div className="mt-8">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
          {t("adminDashboard.quick_links")}
        </h2>
        <div className="flex flex-wrap gap-3">
          {[
            { to: "/admin/users", label: t("adminDashboard.users") },
            { to: "/admin/entities", label: t("adminDashboard.entities") },
            { to: "/admin/claims", label: t("adminDashboard.claims") },
            { to: "/admin/events", label: t("admin.events") },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
