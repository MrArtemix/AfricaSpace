import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Pencil, Trash2, Plus, FileText, X } from "lucide-react";

export const Route = createFileRoute(
  "/_authed/entity-admin/$slug/publications",
)({
  component: EntityAdminPublications,
});

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

type Publication = {
  id: string;
  entityId: string;
  title: string;
  slug: string;
  type: string;
  summary: string | null;
  imageUrl: string | null;
  lang: string;
  publishedAt: string;
  status: string;
};

type PubForm = {
  title: string;
  type: string;
  summary: string;
  content: string;
  lang: string;
};

const PUB_TYPES = [
  "article",
  "press_release",
  "announcement",
  "report",
  "opinion",
] as const;

const EMPTY_FORM: PubForm = {
  title: "",
  type: "article",
  summary: "",
  content: "",
  lang: "fr",
};

function EntityAdminPublications() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<PubForm>(EMPTY_FORM);

  const getEntityId = async (): Promise<string> => {
    const res = await fetch(`${API}/entities/${slug}`);
    if (!res.ok) throw new Error("Not found");
    const ent = await res.json();
    return ent.id;
  };

  const { data, isLoading } = useQuery<{ data: Publication[]; meta: { total: number } }>({
    queryKey: ["entity-admin", slug, "publications"],
    queryFn: async () => {
      const eid = await getEntityId();
      const res = await fetch(`${API}/publications?entityId=${eid}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const eid = await getEntityId();
      const res = await fetch(`${API}/publications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityId: eid,
          title: form.title,
          type: form.type,
          summary: form.summary || undefined,
          content: form.content || undefined,
          lang: form.lang,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "publications"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/publications/${editing}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          type: form.type,
          summary: form.summary || null,
          content: form.content || null,
          lang: form.lang,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "publications"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/publications/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "publications"] });
    },
  });

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(false);
    setEditing(null);
  };

  const startEdit = async (p: Publication) => {
    setEditing(p.id);
    try {
      const res = await fetch(`${API}/publications/${p.id}`);
      const detail = res.ok ? await res.json() : null;
      setForm({
        title: p.title,
        type: p.type,
        summary: p.summary ?? "",
        content: detail?.content ?? "",
        lang: p.lang,
      });
    } catch {
      setForm({
        title: p.title,
        type: p.type,
        summary: p.summary ?? "",
        content: "",
        lang: p.lang,
      });
    }
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateMutation.mutate();
    else createMutation.mutate();
  };

  const set = (key: keyof PubForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const pubs = data?.data ?? [];

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">
          {t("entitySections.publications", "Publications")}
          {data?.meta?.total != null && (
            <span className="ml-2 text-sm font-normal text-muted">
              ({data.meta.total})
            </span>
          )}
        </h2>
        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setEditing(null);
              setForm(EMPTY_FORM);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-stellar px-3 py-1.5 text-sm font-medium text-black hover:bg-stellar/80"
          >
            <Plus className="size-4" />
            {t("entitySections.addPub", "Nouvelle publication")}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-ink">
              {editing
                ? t("entitySections.editPub", "Modifier la publication")
                : t("entitySections.newPub", "Nouvelle publication")}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="rounded p-1 text-muted hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.title}
              onChange={set("title")}
              placeholder={`${t("pub.title", "Titre")} *`}
              required
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
            />
            <select
              value={form.type}
              onChange={set("type")}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink focus:border-stellar/60 focus:outline-none"
            >
              {PUB_TYPES.map((ty) => (
                <option key={ty} value={ty}>
                  {t(`pubType.${ty}`, ty.replace(/_/g, " "))}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={form.summary}
            onChange={set("summary")}
            placeholder={t("pub.summary", "Résumé")}
            rows={2}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
          />
          <textarea
            value={form.content}
            onChange={set("content")}
            placeholder={t("pub.content", "Contenu")}
            rows={6}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-stellar px-4 py-1.5 text-sm font-medium text-black disabled:opacity-50"
            >
              {(createMutation.isPending || updateMutation.isPending)
                ? "..."
                : editing
                  ? t("entitySections.save", "Enregistrer")
                  : t("entitySections.create", "Créer")}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg px-3 py-1.5 text-sm text-muted hover:text-ink"
            >
              {t("entitySections.cancel", "Annuler")}
            </button>
          </div>
        </form>
      )}

      {pubs.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <FileText className="mx-auto mb-3 size-10 text-muted" />
          <p className="text-sm text-muted">
            {t("entitySections.noPubs", "Aucune publication")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pubs.map((p) => (
            <div
              key={p.id}
              className="flex items-start gap-4 rounded-xl border border-border bg-surface p-4"
            >
              {p.imageUrl ? (
                <img
                  src={p.imageUrl}
                  alt=""
                  className="size-12 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-purple-500/15">
                  <FileText className="size-5 text-purple-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-ink">{p.title}</p>
                  <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] text-purple-400">
                    {t(`pubType.${p.type}`, p.type.replace(/_/g, " "))}
                  </span>
                </div>
                {p.summary && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {p.summary}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-muted">
                  {new Date(p.publishedAt).toLocaleDateString("fr")}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="rounded p-1.5 text-muted hover:bg-white/5 hover:text-ink"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t("entitySections.confirmDeletePub", "Supprimer cette publication ?")))
                      deleteMutation.mutate(p.id);
                  }}
                  className="rounded p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
