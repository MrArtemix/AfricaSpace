import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";

export const MAIN_NAV = [
  { to: "/directory", key: "nav.directory" },
  { to: "/map", key: "nav.map" },
  { to: "/pulse", key: "nav.pulse" },
  { to: "/programs", key: "nav.programs" },
  { to: "/events", key: "nav.events" },
] as const;

export function DesktopNav() {
  const { t, i18n } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const active = nav.querySelector<HTMLElement>("[data-active='true']");
    if (!active) {
      setIndicator((prev) => ({ ...prev, width: 0, ready: true }));
      return;
    }

    const navBox = nav.getBoundingClientRect();
    const linkBox = active.getBoundingClientRect();
    setIndicator({
      left: linkBox.left - navBox.left,
      width: linkBox.width,
      ready: true,
    });
  }, [pathname, locale]);

  return (
    <nav
      ref={navRef}
      className="relative hidden items-center gap-0.5 md:flex"
      aria-label="Menu principal"
    >
      <span
        aria-hidden
        className={cn(
          "nav-orbit-pill pointer-events-none absolute top-1 bottom-1 rounded-lg",
          indicator.ready && "nav-orbit-pill--ready",
        )}
        style={{
          transform: `translateX(${indicator.left}px)`,
          width: indicator.width,
          opacity: indicator.width ? 1 : 0,
        }}
      />
      {MAIN_NAV.map((item) => {
        const active =
          pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            data-active={active}
            className={cn(
              "nav-link relative z-10 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  const { t, i18n } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [open, setOpen] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setOpen(false);
  }, [pathname, locale]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex size-10 items-center justify-center rounded-xl border border-border/80 bg-surface/50 text-ink transition-colors hover:border-stellar/40 hover:bg-surface"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Fermer"
            className="mobile-nav-scrim fixed inset-0 z-40 bg-void/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="mobile-nav-panel fixed inset-x-3 top-[4.5rem] z-50 overflow-hidden rounded-2xl border border-border/80 bg-night/95 p-2 shadow-elevated backdrop-blur-xl">
            {MAIN_NAV.map((item, i) => {
              const active =
                pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "stagger-item flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-medium",
                    active
                      ? "bg-stellar/10 text-ink"
                      : "text-muted hover:bg-surface hover:text-ink",
                  )}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  {t(item.key)}
                  {active && (
                    <span className="size-1.5 rounded-full bg-solar shadow-[0_0_8px_rgba(232,201,122,0.6)]" />
                  )}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
