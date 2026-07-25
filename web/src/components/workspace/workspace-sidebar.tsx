import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { nicheQueryOptions } from "~/lib/niche";
import {
  canAccessModeration,
  canAccessStatsCompare,
  isPlatformAdminRole,
} from "~/lib/platform-admins";
import { cn } from "~/lib/utils";
import {
  ADMIN_NAV,
  OCTAL_NAV,
  PLATFORM_MODERATION_NAV,
  PLATFORM_STATS_NAV,
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_WIDTH_EXPANDED,
  WORKSPACE_NAV,
  type WorkspaceNavItem,
} from "./workspace-nav";

type WorkspaceSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function WorkspaceSidebar({ collapsed, onToggle }: WorkspaceSidebarProps) {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: session } = useSession();
  const { data: niche } = useQuery(nicheQueryOptions());
  const role = (session?.user as { role?: string })?.role ?? "member";
  const isAdmin = isPlatformAdminRole(role);
  const showStats = canAccessStatsCompare(role, niche?.slug);
  const showModeration = canAccessModeration(role, niche?.slug);
  const showOctal = showStats && niche?.slug === "octal360";
  const isPrivileged = showStats || showModeration;
  const mainNav = isAdmin
    ? [...ADMIN_NAV, ...WORKSPACE_NAV.filter((item) => item.to !== "/dashboard")]
    : WORKSPACE_NAV;
  const userName = (session?.user?.name as string | undefined) ?? "";
  const userEmail = (session?.user?.email as string | undefined) ?? "";

  const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;

  return (
    <aside
      className="pointer-events-none fixed inset-y-0 left-0 z-50 hidden lg:block"
      style={{ width }}
      aria-label={t("workspace.nav_label")}
    >
      <div
        className="pointer-events-auto flex h-full flex-col border-r border-border bg-night transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ width }}
      >
        {/* Header : logo + toggle */}
        <div
          className={cn(
            "relative flex h-16 shrink-0 items-center border-b border-border",
            collapsed ? "justify-center px-1.5" : "justify-between gap-2 px-3",
          )}
        >
          <Link
            to="/"
            className={cn(
              "flex min-w-0 items-center overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-stellar/50",
              collapsed ? "justify-center" : "gap-2.5",
            )}
            title="Africa Space"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-solar/10">
              <span className="text-lg font-bold text-solar">A</span>
            </div>
            <span
              className={cn(
                "truncate text-lg font-bold text-ink font-[family-name:var(--font-display)] transition-[opacity,max-width] duration-200 ease-out",
                collapsed
                  ? "pointer-events-none max-w-0 opacity-0"
                  : "max-w-[10rem] opacity-100",
              )}
              aria-hidden={collapsed}
            >
              Africa Space
            </span>
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggle}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
              aria-label={t("workspace.collapse")}
              aria-expanded
              title={t("workspace.collapse")}
            >
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            </button>
          )}

          {/* Expand control — rail button when collapsed (Notion-style) */}
          {collapsed && (
            <button
              type="button"
              onClick={onToggle}
              className="absolute -right-3 top-1/2 z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-night text-muted shadow-sm transition-colors hover:bg-surface hover:text-ink"
              aria-label={t("workspace.expand")}
              aria-expanded={false}
              title={t("workspace.expand")}
            >
              <PanelLeftOpen className="size-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden px-2 py-3">
          {mainNav.map((item) => (
            <NavLink
              key={item.to}
              item={item}
              active={pathname === item.to || pathname.startsWith(`${item.to}/`)}
              collapsed={collapsed}
              label={t(item.key)}
            />
          ))}

          {isPrivileged && (
            <>
              <div
                className={cn(
                  "my-2 border-t border-border",
                  collapsed ? "mx-1" : "mx-2",
                )}
              />
              <p
                className={cn(
                  "overflow-hidden px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted transition-[opacity,max-height,padding] duration-200 ease-out",
                  collapsed
                    ? "max-h-0 py-0 opacity-0"
                    : "max-h-8 opacity-100",
                )}
              >
                {t("workspace.platform")}
              </p>
              {showStats &&
                PLATFORM_STATS_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    item={item}
                    active={
                      pathname === item.to || pathname.startsWith(`${item.to}/`)
                    }
                    collapsed={collapsed}
                    label={t(item.key)}
                  />
                ))}
              {showModeration &&
                PLATFORM_MODERATION_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    item={item}
                    active={
                      pathname === item.to || pathname.startsWith(`${item.to}/`)
                    }
                    collapsed={collapsed}
                    label={t(item.key)}
                  />
                ))}
              {showOctal &&
                OCTAL_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    item={item}
                    active={
                      pathname === item.to || pathname.startsWith(`${item.to}/`)
                    }
                    collapsed={collapsed}
                    label={t(item.key)}
                  />
                ))}
            </>
          )}
        </nav>

        {/* Footer : workspace info */}
        <div className="shrink-0 border-t border-border p-2">
          {collapsed ? (
            <div className="flex justify-center py-1" title={userName || userEmail}>
              {session?.user?.image ? (
                <img
                  src={session.user.image as string}
                  alt=""
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">
                  {userName.charAt(0).toUpperCase() || "U"}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg px-2 py-2">
              {session?.user?.image ? (
                <img
                  src={session.user.image as string}
                  alt=""
                  className="size-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">
                  {userName.charAt(0).toUpperCase() || "U"}
                </div>
              )}
              <div className="min-w-0 flex-1 overflow-hidden">
                <p className="truncate text-sm font-medium text-ink">
                  {userName || "—"}
                </p>
                <p className="truncate text-xs text-muted">{userEmail}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  label,
}: {
  item: WorkspaceNavItem;
  active: boolean;
  collapsed: boolean;
  label: string;
}) {
  const Icon = item.icon;

  return (
    <Link
      to={item.to}
      title={collapsed ? label : undefined}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center rounded-lg text-sm font-medium transition-colors",
        collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5",
        active
          ? "bg-stellar/10 text-stellar"
          : "text-muted hover:bg-surface hover:text-ink",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.75} />
      <span
        className={cn(
          "truncate transition-[opacity,transform] duration-200 ease-out",
          collapsed
            ? "pointer-events-none absolute translate-x-1 opacity-0"
            : "translate-x-0 opacity-100",
        )}
      >
        {label}
      </span>

      {/* Tooltip collapsed */}
      {collapsed && (
        <span
          role="tooltip"
          className={cn(
            "pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-md border border-border bg-night px-2.5 py-1.5 text-xs font-medium text-ink shadow-elevated",
            "opacity-0 transition-opacity duration-150",
            "group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        >
          {label}
        </span>
      )}
    </Link>
  );
}
