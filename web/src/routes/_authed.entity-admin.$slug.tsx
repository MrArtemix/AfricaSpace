import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  Megaphone,
  UserPlus,
} from "lucide-react";

export const Route = createFileRoute("/_authed/entity-admin/$slug")({
  component: EntityAdminLayout,
});

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function EntityAdminLayout() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();

  const tabs = [
    {
      to: "/entity-admin/$slug",
      label: t("entitySections.overview", "Vue d'ensemble"),
      icon: LayoutDashboard,
      exact: true,
    },
    {
      to: "/entity-admin/$slug/members",
      label: t("entitySections.members", "Membres"),
      icon: UserPlus,
    },
    {
      to: "/entity-admin/$slug/team",
      label: t("entitySections.team", "Équipe"),
      icon: Users,
    },
    {
      to: "/entity-admin/$slug/publications",
      label: t("entitySections.publications", "Publications"),
      icon: FileText,
    },
    {
      to: "/entity-admin/$slug/missions",
      label: t("entitySections.missions", "Missions"),
      icon: Megaphone,
    },
    {
      to: "/entity-admin/$slug/profile",
      label: t("entitySections.profile", "Profil"),
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-cosmos">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <Link
          to="/entity/$slug"
          params={{ slug }}
          className="mb-4 inline-block text-sm text-muted hover:text-stellar"
        >
          ← {t("entitySections.backToEntity", "Retour à la fiche")}
        </Link>

        <div className="mb-6 flex items-center gap-4">
          <h1 className="text-2xl font-bold text-ink">
            {t("entitySections.adminPanel", "Administration")}
          </h1>
          <Link
            to="/entity/$slug"
            params={{ slug }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:bg-surface hover:text-ink"
          >
            {t("entitySections.viewPublic", "Voir la fiche publique")}
          </Link>
        </div>

        <nav className="mb-8 flex flex-wrap gap-1 rounded-xl border border-border bg-surface/60 p-1">
          {tabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              params={{ slug }}
              activeOptions={tab.exact ? { exact: true } : undefined}
              activeProps={{ className: "bg-stellar/15 text-stellar" }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-ink"
            >
              <tab.icon className="size-4" />
              {tab.label}
            </Link>
          ))}
        </nav>

        <Outlet />
      </div>
    </div>
  );
}
