import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Calendar,
  CloudUpload,
  FileText,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { env } from "~/lib/env";

const API = env.API_URL;

async function octalFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) throw new Error(`Octal API ${path}: ${res.status}`);
  return res.json();
}

export const Route = createFileRoute("/_authed/octal")({
  component: OctalDashboard,
});

function OctalDashboard() {
  const [{ data: stats }, { data: health, isError: healthError, isLoading: healthLoading }] = [
    useQuery({
      queryKey: ["octal", "stats"],
      queryFn: () => octalFetch("/octal/stats"),
    }),
    useQuery({
      queryKey: ["octal", "health"],
      queryFn: () => octalFetch("/octal/health"),
    }),
  ];

  const cards: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: LucideIcon;
    accent: string;
  }[] = [
    {
      title: "Entités totales",
      value: stats?.totals?.entities ?? "—",
      subtitle: `${stats?.entitiesByType?.find((t: { type: string }) => t.type === "verified")?.count ?? 0} vérifiées`,
      icon: Building2,
      accent: "bg-blue-500/10 text-blue-400",
    },
    {
      title: "Organisations",
      value: stats?.totals?.organizations ?? "—",
      subtitle: `${stats?.totals?.members ?? 0} membres`,
      icon: Users,
      accent: "bg-emerald-500/10 text-emerald-400",
    },
    {
      title: "Événements",
      value: stats?.totals?.events ?? "—",
      subtitle: `${stats?.totals?.pending ?? 0} en attente`,
      icon: Calendar,
      accent: "bg-amber-500/10 text-amber-400",
    },
    {
      title: "Publications",
      value: stats?.totals?.publications ?? "—",
      subtitle: `${stats?.totals?.discoveries ?? 0} découvertes`,
      icon: FileText,
      accent: "bg-violet-500/10 text-violet-400",
    },
  ];

  return (
    <div className="space-y-8">
      <section aria-label="Santé système">
        <h2 className="mb-4 text-lg font-semibold text-white">Santé système</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "API", status: health?.api, detail: health?.apiLatency },
            { label: "Base de données", status: health?.database, detail: health?.dbLatency },
            { label: "Stockage (S3)", status: health?.storage, detail: health?.storageLatency },
            { label: "Queue (pg-boss)", status: health?.queue, detail: health?.queueLatency },
          ].map((svc) => {
            const status = healthLoading
              ? "loading"
              : healthError
                ? "error"
                : (svc.status ?? "unknown");
            return (
            <div
              key={svc.label}
              className={`rounded-xl border p-4 ${
                status === "healthy"
                  ? "border-green-500/30 bg-green-500/5"
                  : status === "degraded"
                  ? "border-yellow-500/30 bg-yellow-500/5"
                  : status === "loading"
                  ? "border-border bg-surface"
                  : "border-red-500/30 bg-red-500/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">{svc.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    status === "healthy"
                      ? "bg-green-500/20 text-green-400"
                      : status === "degraded"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : status === "loading"
                      ? "bg-white/10 text-muted"
                      : "bg-red-500/20 text-red-400"
                  }`}
                >
                  {status === "healthy"
                    ? "OK"
                    : status === "degraded"
                    ? "Dégradé"
                    : status === "loading"
                    ? "…"
                    : status === "error"
                    ? "Erreur"
                    : "Down"}
                </span>
              </div>
              {typeof svc.detail === "number" && (
                <p className="mt-2 text-sm text-muted">{svc.detail}ms</p>
              )}
            </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Statistiques rapides">
        <h2 className="mb-4 text-lg font-semibold text-white">Statistiques rapides</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-muted">{card.title}</p>
                    <p className="mt-1 text-3xl font-bold text-white">{card.value}</p>
                    <p className="mt-1 text-sm text-muted">{card.subtitle}</p>
                  </div>
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${card.accent}`}
                    aria-hidden="true"
                  >
                    <Icon className="size-5" strokeWidth={1.75} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Actions rapides">
        <h2 className="mb-4 text-lg font-semibold text-white">Actions rapides</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction
            label="Reindexer recherche"
            description="Reconstruit l'index full-text des entités"
            action="reindex-search"
            icon={Search}
          />
          <QuickAction
            label="Purger cache"
            description="Vide le cache Redis / TanStack Query"
            action="clear-cache"
            icon={Trash2}
          />
          <QuickAction
            label="Relancer jobs échoués"
            description="Retry les jobs pg-boss en erreur"
            action="retry-jobs"
            icon={RotateCcw}
          />
          <QuickAction
            label="Sync S3 → DB"
            description="Synchronise les assets stockés"
            action="sync-storage"
            icon={CloudUpload}
          />
        </div>
      </section>

      <section aria-label="Derniers logs">
        <h2 className="mb-4 text-lg font-semibold text-white">Activité récente</h2>
        <RecentActivity />
      </section>
    </div>
  );
}

function QuickAction({
  label,
  description,
  action,
  icon: Icon,
}: {
  label: string;
  description: string;
  action: string;
  icon: LucideIcon;
}) {
  const { t } = useTranslation();
  const run = async () => {
    try {
      await octalFetch("/octal/actions", {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      alert(`${t("common.success")}: ${label}`);
    } catch (e) {
      console.error(e);
      alert(`${t("common.error")}: ${label}`);
    }
  };

  return (
    <button
      onClick={run}
      className="group rounded-xl border border-border bg-surface p-4 text-left transition hover:border-stellar/50 hover:bg-white/5"
    >
      <span
        className="flex size-9 items-center justify-center rounded-lg bg-white/5 text-stellar"
        aria-hidden="true"
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <h3 className="mt-3 font-medium text-white">{label}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>
      <span className="mt-3 inline-block text-xs font-medium text-stellar transition group-hover:translate-x-0.5">
        Exécuter →
      </span>
    </button>
  );
}

function RecentActivity() {
  const { data } = useQuery({
    queryKey: ["octal", "activity"],
    queryFn: () => octalFetch("/octal/activity"),
  });

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border bg-white/5">
            <th className="px-4 py-3 text-left text-sm font-medium text-muted">Heure</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted">Type</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted">Action</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted">Utilisateur</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted">Statut</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {(data?.activities ?? []).slice(0, 10).map((a: {
            id: string;
            createdAt: string;
            type: string;
            action: string;
            status: string;
            user?: { name?: string };
          }) => (
            <tr key={a.id} className="hover:bg-white/5">
              <td className="px-4 py-3 text-sm text-muted">
                {new Date(a.createdAt).toLocaleString("fr-FR")}
              </td>
              <td className="px-4 py-3 text-sm text-white">{a.type}</td>
              <td className="px-4 py-3 text-sm text-white">{a.action}</td>
              <td className="px-4 py-3 text-sm text-muted">{a.user?.name ?? "Système"}</td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    a.status === "success"
                      ? "bg-green-500/20 text-green-400"
                      : a.status === "error"
                      ? "bg-red-500/20 text-red-400"
                      : "bg-yellow-500/20 text-yellow-400"
                  }`}
                >
                  {a.status}
                </span>
              </td>
            </tr>
          ))}
          {(data?.activities?.length ?? 0) === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-muted">
                Aucune activité récente
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
