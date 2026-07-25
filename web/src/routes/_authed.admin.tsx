import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { authClient } from "~/lib/auth";
import { nicheQueryOptions } from "~/lib/niche";
import { canAccessModeration } from "~/lib/platform-admins";
import { useSeo } from "~/lib/seo";

const PRIVILEGED = ["reviewer", "moderator", "admin", "asa"];

export const Route = createFileRoute("/_authed/admin")({
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    const role = (data?.user as { role?: string } | undefined)?.role ?? "member";
    if (!PRIVILEGED.includes(role)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const { data: niche } = useQuery(nicheQueryOptions());
  const role = (session?.user as { role?: string })?.role ?? "member";
  const showModeration = canAccessModeration(role, niche?.slug);

  useSeo({
    title: t("admin.title"),
    description: "Africa Space administration",
  });

  const links = [
    { to: "/admin", label: t("admin.overview"), end: true },
    { to: "/admin/users", label: t("adminDashboard.users"), show: ["admin", "asa"].includes(role) },
    { to: "/admin/entities", label: t("admin.entities"), show: ["moderator", "admin", "asa"].includes(role) },
    { to: "/admin/governance", label: t("admin.governance"), show: ["admin", "asa"].includes(role) },
    { to: "/admin/moderation", label: t("admin.moderation"), show: showModeration },
    { to: "/admin/registrations", label: t("admin.registrations"), show: ["reviewer", "moderator", "admin", "asa"].includes(role) },
    { to: "/admin/claims", label: t("admin.claims"), show: ["reviewer", "moderator", "admin", "asa"].includes(role) },
    { to: "/admin/events", label: t("admin.events"), show: ["moderator", "admin", "asa"].includes(role) },
    { to: "/admin/contact-requests", label: t("admin.contactRequests"), show: ["moderator", "admin", "asa"].includes(role) },
    { to: "/admin/logs", label: t("admin.auditLogs"), show: ["admin", "asa"].includes(role) },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">{t("admin.title")}</h1>

      <nav className="mb-8 flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
        {links.filter((l) => l.show !== false).map((link) => (
          <Link
            key={link.to}
            to={link.to}
            activeOptions={link.end ? { exact: true } : undefined}
            activeProps={{ className: "bg-stellar/20 text-stellar" }}
            className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-white/5 hover:text-ink"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
