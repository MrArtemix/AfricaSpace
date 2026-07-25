import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authed/admin/moderation")({
  component: ModerationLayout,
});

function ModerationLayout() {
  const { t } = useTranslation();

  const tabs = [
    { to: "/admin/moderation", label: t("admin.overview"), end: true },
    { to: "/admin/moderation/publications", label: t("admin.moderationPublications") },
    { to: "/admin/moderation/discoveries", label: t("admin.moderationDiscoveries") },
    { to: "/admin/moderation/programs", label: t("admin.moderationPrograms") },
    { to: "/admin/moderation/reports", label: t("admin.moderationReports") },
  ];

  return (
    <div>
      <nav className="mb-6 flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={tab.end ? { exact: true } : undefined}
            activeProps={{ className: "bg-stellar text-white" }}
            className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-ink"
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
