import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/announcements")({
  component: GovernanceAnnouncements,
});

function GovernanceAnnouncements() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useSeo({ title: `${t("admin.governanceAnnouncements")} — ${t("admin.title")}` });

  const { data: announcements, isLoading } = useQuery({
    queryKey: ["admin", "governance", "announcements"],
    queryFn: async () => {
      const res = await api.admin.governance.announcements.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createAnnouncement = useMutation({
    mutationFn: async () => {
      const res = await api.admin.governance.announcement.$post({ json: { title, body } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "governance", "announcements"] });
      setTitle("");
      setBody("");
    },
  });

  const deleteAnnouncement = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.admin.governance.announcement[":id"].$delete({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "governance", "announcements"] }),
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white">{t("admin.governanceAnnouncements")}</h3>

      {/* Create form */}
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("admin.governanceAnnouncementTitle")}
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t("admin.governanceAnnouncementBody")}
          rows={3}
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none resize-none"
        />
        <button
          onClick={() => createAnnouncement.mutate()}
          disabled={!title || !body || createAnnouncement.isPending}
          className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-white hover:bg-stellar/80 disabled:opacity-50"
        >
          {t("admin.governanceAnnouncementCreate")}
        </button>
      </div>

      {/* List */}
      <div className="space-y-3">
        {announcements?.map((a: { id: string; title: string; body: string; createdAt: string }) => (
          <div key={a.id} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-medium text-ink">{a.title}</h4>
                <p className="mt-1 text-sm text-muted">{a.body}</p>
                <p className="mt-2 text-xs text-muted">
                  {new Date(a.createdAt).toLocaleDateString("fr")}
                </p>
              </div>
              <button
                onClick={() => deleteAnnouncement.mutate(a.id)}
                className="text-xs text-red-400 hover:text-red-300"
              >
                {t("admin.remove")}
              </button>
            </div>
          </div>
        ))}
        {announcements?.length === 0 && (
          <p className="text-sm text-muted">{t("admin.noData")}</p>
        )}
      </div>
    </div>
  );
}
