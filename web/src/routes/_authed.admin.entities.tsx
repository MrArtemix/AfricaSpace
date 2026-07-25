import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/entities")({
  component: AdminEntities,
});

type EntityStatus = "" | "verified" | "unverified" | "suspended" | "archived";

function AdminEntities() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EntityStatus>("");

  useSeo({ title: t("admin.entities") });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "entities", page, search, statusFilter],
    queryFn: async () => {
      const res = await api.admin.entities.$get({
        query: {
          page: String(page),
          search: search || undefined,
          status: statusFilter || undefined,
        },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const toggleVerify = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.admin.entities[":id"].verify.$put({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "entities"] }),
  });

  const toggleCertify = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.admin.entities[":id"].certify.$put({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "entities"] }),
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: "active" | "suspended" | "archived"; reason?: string }) => {
      const res = await api.admin.entities[":id"].status.$put({
        param: { id },
        json: { status, reason },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "entities"] }),
  });

  const statusFilters: { value: EntityStatus; label: string }[] = [
    { value: "", label: t("admin.all") },
    { value: "verified", label: t("admin.verified") },
    { value: "unverified", label: t("admin.unverified") },
    { value: "suspended", label: t("admin.suspended") },
    { value: "archived", label: t("admin.archived") },
  ];

  return (
    <div>
      {/* Search + filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={t("admin.searchEntities")}
          className="w-full max-w-sm rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
        />
        <div className="flex gap-1">
          {statusFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => { setStatusFilter(f.value); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? "bg-stellar/20 text-stellar"
                  : "text-muted hover:bg-white/5 hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="pb-2 font-medium">{t("admin.entityName")}</th>
                <th className="pb-2 font-medium">{t("admin.entityCountry")}</th>
                <th className="pb-2 font-medium">{t("admin.entityType")}</th>
                <th className="pb-2 font-medium">{t("admin.status")}</th>
                <th className="pb-2 font-medium">AfSA</th>
                <th className="pb-2 font-medium">{t("admin.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((ent) => {
                const isSuspended = ent.suspendedAt != null;
                const isArchived = ent.archivedAt != null;
                return (
                  <tr key={ent.id} className="border-b border-border/50 hover:bg-white/[0.02]">
                    <td className="py-2">
                      <Link
                        to="/admin/entities/$id"
                        params={{ id: ent.id }}
                        className="font-medium text-ink hover:text-stellar"
                      >
                        {ent.name}
                      </Link>
                      <p className="text-[10px] text-muted">{ent.slug}</p>
                    </td>
                    <td className="py-2 text-muted">{ent.country}</td>
                    <td className="py-2 text-muted">{t(`entityType.${ent.type}`)}</td>
                    <td className="py-2">
                      <div className="flex gap-1">
                        {isArchived ? (
                          <span className="rounded-full bg-gray-500/20 px-2 py-0.5 text-xs text-gray-400">
                            {t("admin.archived")}
                          </span>
                        ) : isSuspended ? (
                          <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-xs text-red-400">
                            {t("admin.suspended")}
                          </span>
                        ) : ent.verified ? (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-400">
                            {t("admin.verified")}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-400">
                            {t("admin.unverified")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2">
                      <span className={ent.asaCertified ? "text-solar" : "text-muted"}>
                        {ent.asaCertified ? "★" : "—"}
                      </span>
                    </td>
                    <td className="py-2">
                      <div className="flex gap-1">
                        <Link
                          to="/admin/entities/$id"
                          params={{ id: ent.id }}
                          className="rounded bg-stellar/15 px-2 py-1 text-xs font-medium text-stellar hover:bg-stellar/25"
                        >
                          {t("admin.detail")}
                        </Link>
                        {!isArchived && (
                          <button
                            onClick={() => toggleVerify.mutate(ent.id)}
                            disabled={toggleVerify.isPending}
                            className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                              ent.verified
                                ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                                : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                            }`}
                          >
                            {ent.verified ? t("admin.unverify") : t("admin.verify")}
                          </button>
                        )}
                        {!isArchived && !isSuspended && (
                          <button
                            onClick={() => changeStatus.mutate({ id: ent.id, status: "suspended" })}
                            disabled={changeStatus.isPending}
                            className="rounded bg-red-500/15 px-2 py-1 text-xs font-medium text-red-300 hover:bg-red-500/25"
                          >
                            {t("admin.suspend")}
                          </button>
                        )}
                        {isSuspended && (
                          <button
                            onClick={() => changeStatus.mutate({ id: ent.id, status: "active" })}
                            disabled={changeStatus.isPending}
                            className="rounded bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                          >
                            {t("admin.unsuspend")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30"
        >
          ←
        </button>
        <span className="px-3 py-1 text-sm text-muted">
          {page} / {data?.meta.totalPages ?? 1}
        </span>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={page >= (data?.meta.totalPages ?? 1)}
          className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30"
        >
          →
        </button>
      </div>

      {data?.meta && (
        <p className="mt-2 text-center text-xs text-muted">
          {data.meta.total} {t("admin.totalResults")}
        </p>
      )}
    </div>
  );
}
