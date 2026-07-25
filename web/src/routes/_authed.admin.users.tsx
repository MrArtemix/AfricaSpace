import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/users")({
  component: AdminUsers,
});

const STATUS_TABS = ["", "active", "banned"] as const;

function AdminUsers() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useSeo({ title: `${t("adminDashboard.users")} — ${t("admin.title")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", page, search, roleFilter, statusFilter],
    queryFn: async () => {
      const res = await api.admin.users.$get({
        query: {
          page: String(page),
          search: search || undefined,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await api.admin.users[":id"].role.$put({
        param: { id: userId },
        json: { role: role as "member" | "moderator" | "admin" | "asa" },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });

  return (
    <div>
      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={t("admin.searchUsers")}
          className="w-full max-w-sm rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
        />
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-stellar focus:outline-none"
        >
          <option value="">{t("admin.allRoles")}</option>
          <option value="member">{t("admin.roleMember")}</option>
          <option value="moderator">{t("admin.roleModerator")}</option>
          <option value="admin">{t("admin.roleAdmin")}</option>
          <option value="asa">ASA</option>
        </select>
      </div>

      {/* Status tabs */}
      <div className="mb-4 flex gap-1 rounded-lg bg-surface-2 p-1">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              statusFilter === s
                ? "bg-stellar text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            {s === "" ? t("admin.all") : s === "active" ? t("admin.active") : t("admin.banned")}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="pb-2 font-medium">{t("admin.name")}</th>
                <th className="pb-2 font-medium">Email</th>
                <th className="pb-2 font-medium">{t("admin.role")}</th>
                <th className="pb-2 font-medium">{t("admin.entity")}</th>
                <th className="pb-2 font-medium">{t("admin.registered")}</th>
                <th className="pb-2 font-medium">{t("admin.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((u) => (
                <tr key={u.id} className="border-b border-border/50 hover:bg-white/[0.02]">
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <Link
                        to="/admin/users/$id"
                        params={{ id: u.id }}
                        className="font-medium text-ink hover:text-stellar"
                      >
                        {u.name ?? "—"}
                      </Link>
                      {u.banned === true && (
                        <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-medium text-red-400">
                          {t("admin.banned")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 text-muted">{u.email}</td>
                  <td className="py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.role === "asa" ? "bg-solar/15 text-solar" :
                      u.role === "admin" ? "bg-purple-500/15 text-purple-300" :
                      u.role === "moderator" ? "bg-blue-500/15 text-blue-300" :
                      u.role === "reviewer" ? "bg-cyan-500/15 text-cyan-300" :
                      "bg-surface-2 text-muted"
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2 text-muted">{u.organization?.orgName ?? "—"}</td>
                  <td className="py-2 text-muted text-xs">
                    {new Date(u.createdAt).toLocaleDateString("fr")}
                  </td>
                  <td className="py-2">
                    <select
                      value={u.role ?? "member"}
                      onChange={(e) => changeRole.mutate({ userId: u.id, role: e.target.value })}
                      disabled={changeRole.isPending}
                      className="rounded border border-border bg-surface px-2 py-1 text-xs text-ink focus:outline-none"
                    >
                      <option value="member">member</option>
                      <option value="reviewer">reviewer</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                      <option value="asa">asa</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="mt-4 flex justify-center gap-2">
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
    </div>
  );
}
