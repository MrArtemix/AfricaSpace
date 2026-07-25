import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/niche/$entityId")({
  component: NicheEditor,
});

type NicheData = {
  id: string;
  name: string;
  shortBio: string | null;
  description: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  foundedYear: number | null;
  staff: number | null;
  budget: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  sectors: string[];
  languages: string[];
  socialLinks: Record<string, string>;
};

type NicheVersion = {
  id: string;
  snapshot: Record<string, unknown>;
  publishedBy: string;
  publishedAt: string;
};

function NicheEditor() {
  const { entityId } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();

  useSeo({ title: `${t("niche.title")} — ${entityId}` });

  const { data: niche, isLoading } = useQuery({
    queryKey: ["niche"],
    queryFn: async () => {
      const res = await api.niche.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<NicheData>;
    },
  });

  const { data: versions } = useQuery({
    queryKey: ["niche", "versions"],
    queryFn: async () => {
      const res = await api.niche.versions.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<NicheVersion[]>;
    },
  });

  const [form, setForm] = useState<Record<string, unknown>>({});
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [showVersions, setShowVersions] = useState(false);
  const [compareVersion, setCompareVersion] = useState<NicheVersion | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (niche) setForm(niche);
  }, [niche]);

  const saveMutation = useMutation({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mutationFn: async (data: any) => {
      const res = await api.niche.$patch({ json: data });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setDirty(false);
      setSavedAt(new Date());
      qc.invalidateQueries({ queryKey: ["niche"] });
      qc.invalidateQueries({ queryKey: ["niche", "versions"] });
    },
  });

  const autoSave = useCallback(
    (data: Record<string, unknown>) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveMutation.mutate(data);
      }, 1500);
    },
    [saveMutation],
  );

  const handleChange = (key: string, value: unknown) => {
    const updated = { ...form, [key]: value };
    setForm(updated);
    setDirty(true);
    autoSave(updated);
  };

  const handleSave = () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveMutation.mutate(form);
  };

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;
  if (!niche) return <p className="text-muted">{t("directory.notFound")}</p>;

  const diffFields = compareVersion
    ? Object.keys(form).filter((k) => {
        const oldVal = (compareVersion.snapshot as Record<string, unknown>)[k];
        const newVal = form[k];
        return JSON.stringify(oldVal) !== JSON.stringify(newVal);
      })
    : [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t("niche.title")}</h1>
          <p className="text-sm text-muted">{niche.name}</p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && (
            <span className="text-xs text-amber-400">{t("niche.unsaved")}</span>
          )}
          {savedAt && !dirty && (
            <span className="text-xs text-emerald-400">
              {t("niche.saved")} {savedAt.toLocaleTimeString("fr")}
            </span>
          )}
          <button
            onClick={() => setShowVersions(!showVersions)}
            className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted hover:bg-white/5"
          >
            {t("niche.versions")}
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saveMutation.isPending}
            className="rounded-lg bg-stellar px-4 py-1.5 text-sm font-medium text-black disabled:opacity-40"
          >
            {saveMutation.isPending ? "..." : t("niche.save")}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Editor (left) */}
        <div className="flex-1 space-y-4">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.general")}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.shortBio")}</label>
                <input
                  value={String(form.shortBio ?? "")}
                  onChange={(e) => handleChange("shortBio", e.target.value)}
                  maxLength={160}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                  placeholder={t("niche.shortBioPlaceholder")}
                />
                <p className="mt-1 text-xs text-muted">{String(form.shortBio ?? "").length}/160</p>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.description")}</label>
                <textarea
                  value={String(form.description ?? "")}
                  onChange={(e) => handleChange("description", e.target.value)}
                  rows={5}
                  maxLength={2000}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                  placeholder={t("niche.descriptionPlaceholder")}
                />
                <p className="mt-1 text-xs text-muted">{String(form.description ?? "").length}/2000</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.contact")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.website")}</label>
                <input
                  value={String(form.website ?? "")}
                  onChange={(e) => handleChange("website", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.email")}</label>
                <input
                  value={String(form.contactEmail ?? "")}
                  onChange={(e) => handleChange("contactEmail", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                  placeholder="contact@..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.phone")}</label>
                <input
                  value={String(form.contactPhone ?? "")}
                  onChange={(e) => handleChange("contactPhone", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.address")}</label>
                <input
                  value={String(form.address ?? "")}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.details")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.founded")}</label>
                <input
                  type="number"
                  value={String(form.foundedYear ?? "")}
                  onChange={(e) => handleChange("foundedYear", e.target.value ? Number(e.target.value) : null)}
                  min={1900}
                  max={2100}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.staff")}</label>
                <input
                  type="number"
                  value={String(form.staff ?? "")}
                  onChange={(e) => handleChange("staff", e.target.value ? Number(e.target.value) : null)}
                  min={0}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t("niche.budget")}</label>
                <input
                  value={String(form.budget ?? "")}
                  onChange={(e) => handleChange("budget", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white placeholder-muted"
                  placeholder="< 1M €"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Preview (right) */}
        <div className="hidden w-[360px] flex-shrink-0 lg:block">
          <div className="sticky top-6 rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.preview")}
            </h2>

            {typeof form.bannerUrl === "string" && form.bannerUrl && (
              <div className="mb-4 h-32 overflow-hidden rounded-lg bg-bg">
                <img src={form.bannerUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}

            <div className="flex items-center gap-3">
              {typeof form.logoUrl === "string" && form.logoUrl ? (
                <img src={form.logoUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stellar/20 text-sm font-bold text-stellar">
                  {niche.name.charAt(0)}
                </div>
              )}
              <div>
                <h3 className="font-semibold text-white">{niche.name}</h3>
                {typeof form.shortBio === "string" && form.shortBio && (
                  <p className="text-xs text-muted line-clamp-2">{form.shortBio}</p>
                )}
              </div>
            </div>

            {typeof form.description === "string" && form.description && (
              <p className="mt-3 text-xs text-muted line-clamp-4">{form.description}</p>
            )}

            <div className="mt-4 space-y-2 text-xs">
              {typeof form.website === "string" && form.website && (
                <div className="flex items-center gap-2 text-muted">
                  <span>🌐</span>
                  <span className="truncate">{form.website}</span>
                </div>
              )}
              {typeof form.contactEmail === "string" && form.contactEmail && (
                <div className="flex items-center gap-2 text-muted">
                  <span>📧</span>
                  <span className="truncate">{form.contactEmail}</span>
                </div>
              )}
              {typeof form.contactPhone === "string" && form.contactPhone && (
                <div className="flex items-center gap-2 text-muted">
                  <span>📞</span>
                  <span>{form.contactPhone}</span>
                </div>
              )}
              {typeof form.address === "string" && form.address && (
                <div className="flex items-center gap-2 text-muted">
                  <span>📍</span>
                  <span className="truncate">{form.address}</span>
                </div>
              )}
            </div>

            {Array.isArray(form.sectors) && (form.sectors as string[]).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1">
                {(form.sectors as string[]).map((s) => (
                  <span key={s} className="rounded-full bg-stellar/10 px-2 py-0.5 text-[10px] text-stellar">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Version History Panel */}
          {showVersions && (
            <div className="mt-4 rounded-xl border border-border bg-surface p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                {t("niche.versionHistory")}
              </h2>
              {(!versions || versions.length === 0) ? (
                <p className="text-xs text-muted">{t("niche.noVersions")}</p>
              ) : (
                <div className="space-y-2">
                  {versions.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setCompareVersion(compareVersion?.id === v.id ? null : v)}
                      className={`w-full rounded-lg p-2 text-left text-xs transition-colors ${
                        compareVersion?.id === v.id
                          ? "bg-stellar/20 text-stellar"
                          : "hover:bg-white/5 text-muted"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{new Date(v.publishedAt).toLocaleString("fr")}</span>
                        <span className="text-[10px]">v{versions.indexOf(v) + 1}</span>
                      </div>
                      <span className="text-[10px]">{v.publishedBy}</span>
                    </button>
                  ))}
                </div>
              )}

              {compareVersion && diffFields.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                  <h3 className="mb-2 text-xs font-medium text-amber-400">
                    {t("niche.changes")} ({diffFields.length})
                  </h3>
                  <div className="space-y-1">
                    {diffFields.map((f) => (
                      <div key={f} className="text-[11px]">
                        <span className="text-muted">{f}:</span>
                        <div className="ml-2 text-red-400/70 line-through">
                          {JSON.stringify((compareVersion.snapshot as Record<string, unknown>)[f])?.slice(0, 60)}
                        </div>
                        <div className="ml-2 text-emerald-400">
                          {JSON.stringify(form[f])?.slice(0, 60)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
