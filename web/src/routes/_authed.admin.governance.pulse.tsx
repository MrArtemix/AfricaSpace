import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/pulse")({
  component: GovernancePulse,
});

function defaultPinnedUntil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setMinutes(0, 0, 0);
  // datetime-local expects local without Z
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoFromLocal(local: string): string {
  const date = new Date(local);
  return date.toISOString();
}

function toLocalFromIso(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function GovernancePulse() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [link, setLink] = useState("/entity/afsa");
  const [pinnedUntil, setPinnedUntil] = useState(defaultPinnedUntil);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: `${t("admin.governancePulse")} — ${t("admin.title")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["pulse", "spotlight"],
    queryFn: async () => {
      const res = await api.pulse.spotlight.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  useEffect(() => {
    const s = data?.spotlight;
    if (!s) return;
    setTitle(s.title);
    setSummary(s.summary ?? "");
    setLink(s.link);
    setPinnedUntil(toLocalFromIso(s.pinnedUntil));
  }, [data?.spotlight]);

  const save = useMutation({
    mutationFn: async () => {
      const res = await api.pulse.spotlight.$put({
        json: {
          title: title.trim(),
          summary: summary.trim() || null,
          link: link.trim(),
          pinnedUntil: toIsoFromLocal(pinnedUntil),
        },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          (body as { error?: { message?: string } } | null)?.error?.message ??
            "Failed",
        );
      }
      return res.json();
    },
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ["pulse", "spotlight"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const clear = useMutation({
    mutationFn: async () => {
      const res = await api.pulse.spotlight.$delete();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setTitle("");
      setSummary("");
      setLink("/entity/afsa");
      setPinnedUntil(defaultPinnedUntil());
      setError(null);
      qc.invalidateQueries({ queryKey: ["pulse", "spotlight"] });
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  const active = data?.spotlight;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white">
          {t("admin.governancePulse")}
        </h3>
        <p className="mt-1 text-sm text-muted">{t("admin.governancePulseDesc")}</p>
        <Link
          to="/pulse"
          className="mt-2 inline-block text-xs font-medium text-stellar hover:underline"
        >
          {t("admin.governancePulseOpen")}
        </Link>
      </div>

      {active ? (
        <div className="rounded-xl border border-solar/30 bg-solar/5 px-4 py-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-solar-dim">
            {t("admin.governancePulseActive")}
          </p>
          <p className="mt-1 font-medium text-ink">{active.title}</p>
          <p className="text-muted">
            {t("admin.governancePulseUntil")}:{" "}
            {new Date(active.pinnedUntil).toLocaleString()}
          </p>
        </div>
      ) : (
        <p className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
          {t("admin.governancePulseEmpty")}
        </p>
      )}

      <form
        className="space-y-4 rounded-xl border border-border bg-surface p-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("admin.governancePulseTitle")}
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
            maxLength={200}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("admin.governancePulseSummary")}
          </label>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="input min-h-[80px]"
            maxLength={500}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("admin.governancePulseLink")}
          </label>
          <input
            required
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className="input"
            placeholder="/entity/afsa"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("admin.governancePulseUntil")}
          </label>
          <input
            required
            type="datetime-local"
            value={pinnedUntil}
            onChange={(e) => setPinnedUntil(e.target.value)}
            className="input"
          />
        </div>

        {error && <p className="text-sm text-rose-400">{error}</p>}
        {save.isSuccess && !error && (
          <p className="text-sm text-emerald-400">{t("admin.governancePulseSaved")}</p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={save.isPending || !title.trim() || !link.trim()}
            className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-white hover:bg-stellar/80 disabled:opacity-50"
          >
            {save.isPending
              ? t("admin.governancePulseSaving")
              : t("admin.governancePulseSave")}
          </button>
          <button
            type="button"
            onClick={() => clear.mutate()}
            disabled={clear.isPending || !active}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted hover:bg-white/5 disabled:opacity-50"
          >
            {t("admin.governancePulseClear")}
          </button>
        </div>
      </form>
    </div>
  );
}
