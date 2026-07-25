import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Building2,
  FileStack,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";

export type WorkspaceNavItem = {
  to: string;
  icon: LucideIcon;
  key: string;
};

export const WORKSPACE_NAV: readonly WorkspaceNavItem[] = [
  { to: "/dashboard", icon: LayoutDashboard, key: "workspace.dashboard" },
  { to: "/profile", icon: Building2, key: "workspace.profile" },
  { to: "/team", icon: Users, key: "workspace.team" },
  { to: "/posts", icon: FileText, key: "workspace.posts" },
  { to: "/projects", icon: FolderKanban, key: "workspace.projects" },
  { to: "/_authed/workspace-opportunities", icon: Briefcase, key: "workspace.opportunities" },
  { to: "/documents", icon: FileStack, key: "workspace.documents" },
  { to: "/analytics", icon: BarChart3, key: "workspace.analytics" },
  { to: "/settings", icon: Settings, key: "workspace.settings" },
] as const;

/** Remplace « Tableau de bord » pour les admins plateforme. */
export const ADMIN_NAV: readonly WorkspaceNavItem[] = [
  { to: "/admin", icon: ShieldCheck, key: "admin.title" },
] as const;

/** Statistiques + Comparer — 4 admins plateforme (octal, fes, aspex, afsa). */
export const PLATFORM_STATS_NAV: readonly WorkspaceNavItem[] = [
  { to: "/statistiques", icon: BarChart3, key: "nav.stats" },
  { to: "/comparer", icon: ArrowLeftRight, key: "nav.compare" },
] as const;

/** Modération — fes, aspex, afsa uniquement. */
export const PLATFORM_MODERATION_NAV: readonly WorkspaceNavItem[] = [
  { to: "/moderation", icon: Shield, key: "dashboard.moderation" },
] as const;

export const OCTAL_NAV: readonly WorkspaceNavItem[] = [
  { to: "/octal", icon: Server, key: "workspace.octal" },
] as const;

/** Largeurs sidebar (px) — utilisées aussi pour le padding du contenu. */
export const SIDEBAR_WIDTH_EXPANDED = 268;
export const SIDEBAR_WIDTH_COLLAPSED = 68;
