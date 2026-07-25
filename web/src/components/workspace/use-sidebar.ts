import { useCallback, useEffect, useState } from "react";
import { useMediaQuery } from "~/hooks/use-media-query";
import {
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_WIDTH_EXPANDED,
} from "./workspace-nav";

const STORAGE_KEY = "africaspace.sidebar-collapsed";

function readStoredCollapsed(): boolean | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    return raw === "1";
  } catch {
    return null;
  }
}

function writeStoredCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    /* private mode / quota — ignore */
  }
}

function initialCollapsed(): boolean {
  const stored = readStoredCollapsed();
  if (stored !== null) return stored;
  // Tablette / petit desktop : démarrer replié (Notion / Linear).
  return window.matchMedia("(max-width: 1279px)").matches;
}

/**
 * État sidebar workspace : collapse desktop + drawer mobile.
 * Préférence persistée en localStorage ; défaut collapsed sur tablette
 * (viewport < 1280px) si aucune préférence enregistrée.
 */
export function useSidebar() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTabletDefault = useMediaQuery(
    "(min-width: 1024px) and (max-width: 1279px)",
  );

  const [collapsed, setCollapsedState] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Si pas de préférence stockée et qu'on passe en mode tablette, rester
  // aligné avec le défaut tablette (sans écraser un choix utilisateur).
  useEffect(() => {
    if (readStoredCollapsed() !== null) return;
    if (isTabletDefault) setCollapsedState(true);
  }, [isTabletDefault]);

  const setCollapsed = useCallback(
    (value: boolean | ((prev: boolean) => boolean)) => {
      setCollapsedState((prev) => {
        const next = typeof value === "function" ? value(prev) : value;
        writeStoredCollapsed(next);
        return next;
      });
    },
    [],
  );

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, [setCollapsed]);

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const toggleMobile = useCallback(() => setMobileOpen((o) => !o), []);

  const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;

  return {
    collapsed,
    setCollapsed,
    toggleCollapsed,
    mobileOpen,
    openMobile,
    closeMobile,
    toggleMobile,
    isDesktop,
    width,
    widthCss: `${width}px`,
  };
}

export type SidebarState = ReturnType<typeof useSidebar>;
