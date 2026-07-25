import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { api } from "~/lib/api";

export const Route = createFileRoute("/_authed/entity-admin/$slug/missions")({
  component: EntityAdminMissions,
});

function EntityAdminMissions() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["entity", slug, "missions"],
    queryFn: async () => {
      const entRes = await api.entities[":slug"].$get({ param: { slug } });
      if (!entRes.ok) throw new Error("Not found");
      const ent = await entRes.json();
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/entities/${ent.id}/missions`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const entRes = await api.entities[":slug"].$get({ param: { slug } });
      if (!entRes.ok) throw new Error("Not found");
      const ent = await entRes.json();
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/entities/${ent.id}/missions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity", slug, "missions"] });
      setShowForm(false);
      setTitle("");
      setDescription("");
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">{t("entitySections.missions")}</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-stellar px-3 py-1.5 text-sm font-medium text-black hover:bg-stellar/80"
        >
          + {t("entitySections.newMission")}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => { e.preventDefault(); createMutation.mutate(); }}
          className="mb-6 space-y-3 rounded-xl border border-border bg-surface p-4"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("entitySections.missionTitle")}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
            required
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("entitySections.missionDescription")}
            rows={3}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-lg bg-stellar px-3 py-1.5 text-sm font-medium text-black"
            >
              {createMutation.isPending ? "..." : t("entitySections.save")}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg px-3 py-1.5 text-sm text-muted hover:text-ink"
            >
              {t("entitySections.cancel")}
            </button>
          </div>
        </form>
      )}

      {data?.length === 0 ? (
        <p className="text-muted">{t("entitySections.noMissions")}</p>
      ) : (
        <div className="space-y-3">
          {data?.map((m: { id: string; title: string; description?: string; status: string }) => (
            <div key={m.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-white">{m.title}</h3>
                <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs text-blue-400">{m.status}</span>
              </div>
              {m.description && <p className="mt-1 text-sm text-muted">{m.description}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
