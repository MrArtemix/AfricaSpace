import type { QueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackToTop } from "~/components/layout/back-to-top";
import { CookieConsent } from "~/components/layout/cookie-consent";
import { LocaleSwitch } from "~/components/layout/locale-switch";
import { NotificationBell } from "~/components/layout/notification-bell";
import { OfflineIndicator } from "~/components/layout/offline-indicator";
import { RouteProgress } from "~/components/layout/route-progress";
import { DesktopNav, MobileNav } from "~/components/layout/site-nav";
import { AmbientStars } from "~/components/ui/ambient-stars";
import { ErrorBoundary } from "~/components/ui/error-boundary";
import { SkipLink } from "~/components/ui/skip-link";
import { KenteStrip } from "~/components/ui/african-patterns";
import { useHeaderScroll } from "~/hooks/use-header-scroll";
import { cn } from "~/lib/utils";
import { authClient, useSession } from "~/lib/auth";
import { LogOut } from "lucide-react";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  { component: RootLayout },
);

function RootLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const scrolled = useHeaderScroll();
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Routes sous `/_authed` utilisent WorkspaceLayout (app shell) :
  // pas de header/footer marketing pour éviter le double chrome et le scroll partagé.
  const isAppShell = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId === "/_authed"),
  });

  useEffect(() => {
    const unsub = router.subscribe("onBeforeNavigate", () => {
      setIsTransitioning(true);
    });
    return unsub;
  }, [router]);

  useEffect(() => {
    if (!isTransitioning) return;
    const timer = setTimeout(() => setIsTransitioning(false), 220);
    return () => clearTimeout(timer);
  }, [isTransitioning]);

  if (isAppShell) {
    return (
      <div className="relative h-dvh overflow-hidden">
        <RouteProgress />
        <SkipLink />
        <OfflineIndicator />
        <div id="main-content" className="relative z-10 h-full">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
        <CookieConsent />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-full flex-col">
      <AmbientStars />
      <RouteProgress />
      <SkipLink />
      <OfflineIndicator />
      <header className={cn("site-header sticky top-0 z-50", scrolled && "site-header--scrolled")}>
        <div
          className={cn(
            "mx-auto flex max-w-6xl items-center gap-4 px-4 transition-[height] duration-300 sm:gap-6",
            scrolled ? "h-14" : "h-16",
          )}
        >
          <Link
            to="/"
            className="brand-mark group relative shrink-0 font-display text-lg font-bold tracking-tight text-ink"
          >
            Africa
            <span className="text-solar transition-colors group-hover:text-solar-dim">
              Space
            </span>
            <span className="brand-mark-glow" aria-hidden />
          </Link>
          <DesktopNav />
          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <LocaleSwitch />
            <AuthNav />
            <MobileNav />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className={cn(
          "relative z-10 flex-1",
          isTransitioning ? "page-exit" : "page-enter",
        )}
      >
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      <KenteStrip />
      <footer className="relative z-10 border-t border-border/50 bg-night/40 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Africa<span className="text-solar">Space</span>
              </h3>
              <p className="mt-2 text-sm text-muted">{t("footer.tagline")}</p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t("footer_platform")}
              </h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link to="/directory" className="footer-link">
                    {t("nav.directory")}
                  </Link>
                </li>
                <li>
                  <Link to="/map" className="footer-link">
                    {t("nav.map")}
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="footer-link">
                    {t("nav.events")}
                  </Link>
                </li>
                <li>
                  <Link to="/pulse" className="footer-link">
                    {t("nav.pulse")}
                  </Link>
                </li>
                <li>
                  <Link to="/programs" className="footer-link">
                    {t("nav.programs")}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t("footer_resources")}
              </h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link to="/about" className="footer-link">
                    {t("pages.about_title")}
                  </Link>
                </li>
                <li>
                  <Link to="/governance" className="footer-link">
                    {t("governance.title")}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t("footer_legal")}
              </h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link to="/terms" className="footer-link">
                    {t("pages.terms_title")}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="footer-link">
                    {t("pages.privacy_title")}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      <BackToTop />
      <CookieConsent />
    </div>
  );
}

function AuthNav() {
  const { t } = useTranslation();
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <div className="h-9 w-16 animate-pulse rounded-xl bg-surface/60" />;
  }

  if (!session) {
    return (
      <Link
        to="/auth/signin"
        className="btn-primary hidden rounded-xl bg-solar px-4 py-2 text-sm font-semibold text-night sm:inline-flex"
      >
        {t("nav.signin")}
      </Link>
    );
  }

  const role = (session.user as { role?: string }).role ?? "member";
  const isAdmin = ["admin", "asa"].includes(role);
  const signOut = async () => {
    await authClient.signOut();
    window.location.href = "/";
  };

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <NotificationBell />
      {isAdmin ? (
        <Link
          to="/admin"
          className="rounded-xl border border-border/80 bg-surface/70 px-3 py-2 text-sm font-semibold text-ink transition-all hover:border-stellar/40 hover:bg-surface-2 sm:px-4"
        >
          {t("admin.title")}
        </Link>
      ) : (
        <Link
          to="/dashboard"
          className="rounded-xl border border-border/80 bg-surface/70 px-3 py-2 text-sm font-semibold text-ink transition-all hover:border-stellar/40 hover:bg-surface-2 sm:px-4"
        >
          {t("dashboard.title")}
        </Link>
      )}
      <div className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
      <button
        type="button"
        onClick={signOut}
        className="-m-2.5 p-2.5 text-muted transition-colors hover:text-ink sm:p-0 sm:hover:bg-transparent"
        aria-label={t("dashboard.signout")}
        title={t("dashboard.signout")}
      >
        <LogOut className="size-5" />
      </button>
    </div>
  );
}
