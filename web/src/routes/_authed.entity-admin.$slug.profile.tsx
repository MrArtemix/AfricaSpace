import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useCallback, useRef } from "react";
import { Save, History, Check } from "lucide-react";
import { api } from "~/lib/api";

export const Route = createFileRoute(
  "/_authed/entity-admin/$slug/profile",
)({
  component: EntityAdminProfile,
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

const SECTORS = [
  "earth_observation",
  "telecom",
  "navigation",
  "exploration",
  "launch_services",
  "education",
  "media",
  "defense",
] as const;

function EntityAdminProfile() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data: niche, isLoading } = useQuery<NicheData>({
    queryKey: ["niche"],
    queryFn: async () => {
      const res = await api.niche.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: versions } = useQuery<NicheVersion[]>({
    queryKey: ["niche", "versions"],
    queryFn: async () => {
      const res = await api.niche.versions.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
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
    mutationFn: async (data: Record<string, unknown>) => {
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

  const toggleSector = (s: string) => {
    const current = (form.sectors as string[]) ?? [];
    const next = current.includes(s)
      ? current.filter((x) => x !== s)
      : [...current, s].slice(0, 8);
    handleChange("sectors", next);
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            {t("entitySections.profile", "Profil")}
          </h2>
          <p className="text-sm text-muted">{niche.name}</p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && (
            <span className="text-xs text-amber-400">{t("niche.unsaved", "Non sauvegardé")}</span>
          )}
          {savedAt && !dirty && (
            <span className="flex items-center gap-1 text-xs text-emerald-400">
              <Check className="size-3" />
              {t("niche.saved", "Sauvegardé")} {savedAt.toLocaleTimeString("fr")}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowVersions(!showVersions)}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-muted hover:bg-white/5"
          >
            <History className="size-4" />
            {t("niche.versions", "Versions")}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saveMutation.isPending}
            className="flex items-center gap-1.5 rounded-lg bg-stellar px-4 py-1.5 text-sm font-medium text-black disabled:opacity-40"
          >
            <Save className="size-4" />
            {saveMutation.isPending ? "..." : t("niche.save", "Enregistrer")}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        <div className="flex-1 space-y-4">
          {/* General */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.general", "Général")}
            </h3>
            <div className="space-y-3">
              <div>
                <label htmlFor="niche-shortBio" className="mb-1 block text-xs text-muted">
                  {t("niche.shortBio", "Bio courte")}
                </label>
                <input
                  id="niche-shortBio"
                  value={String(form.shortBio ?? "")}
                  onChange={(e) => handleChange("shortBio", e.target.value)}
                  maxLength={160}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                  placeholder={t("niche.shortBioPlaceholder", "Description en 1 ligne...")}
                />
                <p className="mt-1 text-xs text-muted">
                  {String(form.shortBio ?? "").length}/160
                </p>
              </div>
              <div>
                <label htmlFor="niche-description" className="mb-1 block text-xs text-muted">
                  {t("niche.description", "Description")}
                </label>
                <textarea
                  id="niche-description"
                  value={String(form.description ?? "")}
                  onChange={(e) => handleChange("description", e.target.value)}
                  rows={5}
                  maxLength={2000}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                  placeholder={t("niche.descriptionPlaceholder", "Décrivez votre organisation...")}
                />
                <p className="mt-1 text-xs text-muted">
                  {String(form.description ?? "").length}/2000
                </p>
              </div>
            </div>
          </div>

          {/* Sectors */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.sectors", "Secteurs")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {SECTORS.map((s) => {
                const on = ((form.sectors as string[]) ?? []).includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSector(s)}
                    className={
                      on
                        ? "rounded-lg bg-stellar/20 px-2.5 py-1 text-xs text-stellar"
                        : "rounded-lg border border-border px-2.5 py-1 text-xs text-muted hover:text-ink"
                    }
                  >
                    {t(`sector.${s}`, s.replace(/_/g, " "))}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contact */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.contact", "Contact")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="niche-website" className="mb-1 block text-xs text-muted">
                  {t("niche.website", "Site web")}
                </label>
                <input
                  id="niche-website"
                  value={String(form.website ?? "")}
                  onChange={(e) => handleChange("website", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label htmlFor="niche-email" className="mb-1 block text-xs text-muted">
                  {t("niche.email", "Email")}
                </label>
                <input
                  id="niche-email"
                  value={String(form.contactEmail ?? "")}
                  onChange={(e) => handleChange("contactEmail", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                  placeholder="contact@..."
                />
              </div>
              <div>
                <label htmlFor="niche-phone" className="mb-1 block text-xs text-muted">
                  {t("niche.phone", "Téléphone")}
                </label>
                <input
                  id="niche-phone"
                  value={String(form.contactPhone ?? "")}
                  onChange={(e) => handleChange("contactPhone", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="niche-address" className="mb-1 block text-xs text-muted">
                  {t("niche.address", "Adresse")}
                </label>
                <input
                  id="niche-address"
                  value={String(form.address ?? "")}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.details", "Détails")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="niche-founded" className="mb-1 block text-xs text-muted">
                  {t("niche.founded", "Fondée en")}
                </label>
                <input
                  id="niche-founded"
                  type="number"
                  value={String(form.foundedYear ?? "")}
                  onChange={(e) =>
                    handleChange("foundedYear", e.target.value ? Number(e.target.value) : null)
                  }
                  min={1900}
                  max={2100}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="niche-staff" className="mb-1 block text-xs text-muted">
                  {t("niche.staff", "Effectifs")}
                </label>
                <input
                  id="niche-staff"
                  type="number"
                  value={String(form.staff ?? "")}
                  onChange={(e) =>
                    handleChange("staff", e.target.value ? Number(e.target.value) : null)
                  }
                  min={0}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="niche-budget" className="mb-1 block text-xs text-muted">
                  {t("niche.budget", "Budget")}
                </label>
                <input
                  id="niche-budget"
                  value={String(form.budget ?? "")}
                  onChange={(e) => handleChange("budget", e.target.value)}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
                  placeholder="< 1M EUR"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Preview (right sidebar) */}
        <div className="hidden w-[340px] flex-shrink-0 lg:block">
          <div className="sticky top-6 rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              {t("niche.preview", "Aperçu")}
            </h3>

            {typeof form.bannerUrl === "string" && form.bannerUrl && (
              <div className="mb-4 h-28 overflow-hidden rounded-lg bg-bg">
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
                <h4 className="font-semibold text-ink">{niche.name}</h4>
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
                <p className="truncate text-muted">{form.website}</p>
              )}
              {typeof form.contactEmail === "string" && form.contactEmail && (
                <p className="truncate text-muted">{form.contactEmail}</p>
              )}
              {typeof form.contactPhone === "string" && form.contactPhone && (
                <p className="text-muted">{form.contactPhone}</p>
              )}
            </div>

            {Array.isArray(form.sectors) && (form.sectors as string[]).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1">
                {(form.sectors as string[]).map((s) => (
                  <span key={s} className="rounded-full bg-stellar/10 px-2 py-0.5 text-[10px] text-stellar">
                    {s.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Version History */}
          {showVersions && (
            <div className="mt-4 rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                {t("niche.versionHistory", "Historique")}
              </h3>
              {!versions || versions.length === 0 ? (
                <p className="text-xs text-muted">{t("niche.noVersions", "Aucune version")}</p>
              ) : (
                <div className="space-y-2">
                  {versions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setCompareVersion(compareVersion?.id === v.id ? null : v)
                      }
                      className={`w-full rounded-lg p-2 text-left text-xs transition-colors ${
                        compareVersion?.id === v.id
                          ? "bg-stellar/20 text-stellar"
                          : "text-muted hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{new Date(v.publishedAt).toLocaleString("fr")}</span>
                        <span className="text-[10px]">
                          v{versions.indexOf(v) + 1}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {compareVersion && diffFields.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                  <h4 className="mb-2 text-xs font-medium text-amber-400">
                    {t("niche.changes", "Modifications")} ({diffFields.length})
                  </h4>
                  <div className="space-y-1">
                    {diffFields.map((f) => (
                      <div key={f} className="text-[11px]">
                        <span className="text-muted">{f}:</span>
                        <div className="ml-2 text-red-400/70 line-through">
                          {JSON.stringify(
                            (compareVersion.snapshot as Record<string, unknown>)[f],
                          )?.slice(0, 60)}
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
