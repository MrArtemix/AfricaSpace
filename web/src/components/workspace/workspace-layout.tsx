import { Outlet } from "@tanstack/react-router";
import { useSidebar } from "./use-sidebar";
import { WorkspaceHeader } from "./workspace-header";
import { WorkspaceMobileNav } from "./workspace-mobile-nav";
import { WorkspaceSidebar } from "./workspace-sidebar";

/**
 * Shell workspace : sidebar fixe (collapsible) + contenu scrollable.
 * Sous lg : drawer off-canvas via hamburger.
 * Le viewport est verrouillé (h-dvh) — seul `<main>` défile.
 */
export function WorkspaceLayout() {
  const {
    collapsed,
    toggleCollapsed,
    mobileOpen,
    openMobile,
    closeMobile,
    widthCss,
  } = useSidebar();

  return (
    <div
      className="relative flex h-dvh overflow-hidden bg-void"
      style={
        {
          "--sidebar-width": widthCss,
        } as React.CSSProperties
      }
    >
      <WorkspaceSidebar collapsed={collapsed} onToggle={toggleCollapsed} />
      <WorkspaceMobileNav open={mobileOpen} onClose={closeMobile} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col transition-[padding] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:pl-[var(--sidebar-width)]">
        <WorkspaceHeader onOpenMobile={openMobile} />

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
