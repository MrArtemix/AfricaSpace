import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect } from "react";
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
  WORKSPACE_NAV,
} from "./workspace-nav";

interface WorkspaceMobileNavProps {
  open: boolean;
  onClose: () => void;
}

export function WorkspaceMobileNav({ open, onClose }: WorkspaceMobileNavProps) {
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

  useEffect(() => {
    onClose();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps -- close on navigate only

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        aria-label={t("workspace.close_menu")}
        className={cn(
          "fixed inset-0 bg-void/70 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
        tabIndex={open ? 0 : -1}
      />

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-full max-w-[280px] flex-col bg-night shadow-elevated transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        role="dialog"
        aria-modal="true"
        aria-label={t("workspace.nav_label")}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link to="/" className="flex items-center gap-2" onClick={onClose}>
            <div className="flex size-8 items-center justify-center rounded-lg bg-solar/10">
              <span className="text-lg font-bold text-solar">A</span>
            </div>
            <span className="text-lg font-bold text-ink font-[family-name:var(--font-display)]">
              Africa Space
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="-m-2.5 p-2.5 text-muted hover:text-ink"
            aria-label={t("workspace.close_menu")}
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
          {mainNav.map((item) => {
            const active =
              pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-stellar/10 text-stellar"
                    : "text-muted hover:bg-surface hover:text-ink",
                )}
              >
                <item.icon className="size-5 shrink-0" strokeWidth={1.75} />
                {t(item.key)}
              </Link>
            );
          })}

          {isPrivileged && (
            <>
              <div className="my-2 border-t border-border" />
              <p className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-widest text-muted">
                {t("workspace.platform")}
              </p>
              {[
                ...(showStats ? PLATFORM_STATS_NAV : []),
                ...(showModeration ? PLATFORM_MODERATION_NAV : []),
                ...(showOctal ? OCTAL_NAV : []),
              ].map((item) => {
                const active =
                  pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-stellar/10 text-stellar"
                        : "text-muted hover:bg-surface hover:text-ink",
                    )}
                  >
                    <item.icon className="size-5 shrink-0" strokeWidth={1.75} />
                    {t(item.key)}
                  </Link>
                );
              })}
            </>
          )}
        </nav>
      </div>
    </div>
  );
}
