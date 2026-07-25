import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  Edit,
  FileText,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { nicheQueryOptions } from "~/lib/niche";
import {
  type Publication,
  publicationsQueryOptions,
} from "~/lib/publications";

export const Route = createFileRoute("/_authed/posts")({
  component: PostsPage,
});

type PostForm = {
  title: string;
  type: "article" | "press_release" | "announcement" | "report" | "opinion";
  summary: string;
  content: string;
  lang: string;
};

const POST_TYPES = [
  { value: "article", label: "Article" },
  { value: "press_release", label: "Communiqué" },
  { value: "announcement", label: "Annonce" },
  { value: "report", label: "Rapport" },
  { value: "opinion", label: "Tribune" },
] as const;

function PostsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const { data, isLoading } = useQuery({
    ...publicationsQueryOptions({ entityId: entityId ?? "" }),
    enabled: !!entityId,
  });

  const posts = data?.data ?? [];

  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState<Publication | null>(null);
  const [form, setForm] = useState<PostForm>({
    title: "",
    type: "article",
    summary: "",
    content: "",
    lang: "fr",
  });

  const resetForm = useCallback(() => {
    setForm({ title: "", type: "article", summary: "", content: "", lang: "fr" });
    setEditingPost(null);
    setShowModal(false);
  }, []);

  const createMutation = useMutation({
    mutationFn: async (data: PostForm) => {
      const res = await api.publications.$post({
        json: { entityId: entityId!, ...data },
      });
      if (!res.ok) throw new Error("Failed to create post");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["publications"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<PostForm>) => {
      if (!editingPost) return;
      const res = await api.publications[":id"].$patch({
        param: { id: editingPost.id },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update post");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["publications"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.publications[":id"].$delete({
        param: { id },
      });
      if (!res.ok) throw new Error("Failed to delete post");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["publications"] });
    },
  });

  const handleSubmit = () => {
    if (editingPost) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = async (post: Publication) => {
    try {
      const res = await api.publications[":id"].$get({ param: { id: post.id } });
      const detail = res.ok ? await res.json() : null;
      setForm({
        title: post.title,
        type: post.type,
        summary: post.summary ?? "",
        content: detail?.content ?? "",
        lang: post.lang,
      });
    } catch {
      setForm({
        title: post.title,
        type: post.type,
        summary: post.summary ?? "",
        content: "",
        lang: post.lang,
      });
    }
    setEditingPost(post);
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm(t("posts.delete_confirm"))) {
      deleteMutation.mutate(id);
    }
  };

  if (!entityId) {
    return (
      <div className="py-24 text-center text-muted">{t("posts.no_entity")}</div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("posts.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("posts.subtitle", { count: posts.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-solar px-4 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
        >
          <Plus className="size-4" />
          {t("posts.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-muted">
          <Loader2 className="mx-auto size-6 animate-spin" />
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-12 rounded-xl border border-border bg-surface p-12 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-surface-2">
            <FileText className="size-8 text-muted" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {t("posts.empty_title")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("posts.empty_desc")}</p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="mt-6 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
          >
            {t("posts.create_first")}
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="group flex items-start justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-stellar/30"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-stellar/10 px-2.5 py-0.5 text-xs font-medium text-stellar">
                    {POST_TYPES.find((t) => t.value === post.type)?.label ?? post.type}
                  </span>
                  {post.lang && (
                    <span className="text-xs text-muted uppercase">{post.lang}</span>
                  )}
                </div>
                <h3 className="mt-2 font-semibold text-ink">{post.title}</h3>
                {post.summary && (
                  <p className="mt-1 text-sm text-muted line-clamp-2">
                    {post.summary}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted">
                  {post.publishedAt
                    ? new Date(post.publishedAt).toLocaleDateString("fr")
                    : t("posts.draft")}
                </p>
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                <button
                  type="button"
                  onClick={() => handleEdit(post)}
                  className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
                >
                  <Edit className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="rounded-lg p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <PostModal
          form={form}
          setForm={setForm}
          isEditing={!!editingPost}
          isLoading={createMutation.isPending || updateMutation.isPending}
          onSubmit={handleSubmit}
          onClose={resetForm}
        />
      )}
    </div>
  );
}

function PostModal({
  form,
  setForm,
  isEditing,
  isLoading,
  onSubmit,
  onClose,
}: {
  form: PostForm;
  setForm: React.Dispatch<React.SetStateAction<PostForm>>;
  isEditing: boolean;
  isLoading: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-void/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-night p-6 shadow-elevated max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">
            {isEditing ? t("posts.edit") : t("posts.new")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-ink">{t("posts.title_label")} *</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input mt-1.5"
              placeholder={t("posts.title_placeholder")}
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("posts.type")} *</span>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type: e.target.value as PostForm["type"] }))
                }
                className="input mt-1.5"
              >
                {POST_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">{t("posts.language")}</span>
              <select
                value={form.lang}
                onChange={(e) => setForm((f) => ({ ...f, lang: e.target.value }))}
                className="input mt-1.5"
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("posts.summary")}</span>
            <textarea
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={2}
              maxLength={500}
              placeholder={t("posts.summary_placeholder")}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("posts.content")}</span>
            <textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={8}
              placeholder={t("posts.content_placeholder")}
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            {t("posts.cancel")}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!form.title || isLoading}
            className="flex items-center gap-2 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {isEditing ? t("posts.save") : t("posts.publish")}
          </button>
        </div>
      </div>
    </div>
  );
}
