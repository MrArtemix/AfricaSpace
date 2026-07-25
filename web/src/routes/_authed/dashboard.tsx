import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Circle,
  Facebook,
  Instagram,
  Linkedin,
  Loader2,
  MapPin,
  Phone,
  Upload,
  Youtube,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "~/lib/auth";
import {
  type NichePatch,
  nicheQueryOptions,
  saveNiche,
  uploadNicheAsset,
} from "~/lib/niche";
import { isPlatformAdminRole } from "~/lib/platform-admins";

export const Route = createFileRoute("/_authed/dashboard")({
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (isPlatformAdminRole(role)) {
      throw redirect({ to: "/admin" });
    }
  },
  component: Dashboard,
});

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

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
  { code: "pt", label: "Português" },
  { code: "sw", label: "Kiswahili" },
  { code: "am", label: "አማርኛ" },
  { code: "zu", label: "isiZulu" },
  { code: "ha", label: "Hausa" },
  { code: "yo", label: "Yorùbá" },
  { code: "ig", label: "Igbo" },
] as const;

const SOCIAL_PLATFORMS = [
  { key: "linkedin", icon: Linkedin, placeholder: "https://linkedin.com/company/..." },
  { key: "twitter", icon: null, placeholder: "https://x.com/..." },
  { key: "facebook", icon: Facebook, placeholder: "https://facebook.com/..." },
  { key: "youtube", icon: Youtube, placeholder: "https://youtube.com/..." },
  { key: "instagram", icon: Instagram, placeholder: "https://instagram.com/..." },
] as const;

type AutosaveStatus = "idle" | "saving" | "saved" | "error";

function Dashboard() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche, isLoading } = useQuery(nicheQueryOptions());
  const [form, setForm] = useState<NichePatch>({});
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>("idle");
  const [showLanguages, setShowLanguages] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    if (niche) {
      setForm({
        shortBio: niche.shortBio ?? "",
        description: niche.description ?? "",
        website: niche.website ?? "",
        contactEmail: niche.contactEmail ?? "",
        contactPhone: niche.contactPhone ?? "",
        address: niche.address ?? "",
        foundedYear: niche.foundedYear ?? undefined,
        staff: niche.staff ?? undefined,
        budget: niche.budget ?? "",
        sectors: (niche.sectors ?? []) as NichePatch["sectors"],
        languages: (niche.languages ?? []) as string[],
        socialLinks: (niche.socialLinks ?? {}) as Record<string, string>,
        showCoordinates: niche.showCoordinates ?? false,
      });
      setLogoUrl(niche.logoUrl ?? null);
      setBannerUrl(niche.bannerUrl ?? null);
      isInitialLoad.current = false;
    }
  }, [niche]);

  const doSave = useCallback(async () => {
    if (isInitialLoad.current) return;
    setAutosaveStatus("saving");
    try {
      await saveNiche({ ...form, logoUrl: logoUrl ?? undefined, bannerUrl: bannerUrl ?? undefined });
      setAutosaveStatus("saved");
      qc.invalidateQueries({ queryKey: ["niche"] });
      if (niche) qc.invalidateQueries({ queryKey: ["entity", niche.slug] });
    } catch {
      setAutosaveStatus("error");
    }
  }, [form, logoUrl, bannerUrl, qc, niche]);

  useEffect(() => {
    if (isInitialLoad.current) return;
    if (autosaveStatus === "idle" || autosaveStatus === "error") {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        doSave();
      }, 30_000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [autosaveStatus, doSave]);

  const mutation = useMutation({
    mutationFn: () =>
      saveNiche({ ...form, logoUrl: logoUrl ?? undefined, bannerUrl: bannerUrl ?? undefined }),
    onSuccess: () => {
      setAutosaveStatus("saved");
      qc.invalidateQueries({ queryKey: ["niche"] });
      if (niche) qc.invalidateQueries({ queryKey: ["entity", niche.slug] });
    },
    onError: () => setAutosaveStatus("error"),
  });

  if (isLoading) {
    return <div className="py-24 text-center text-muted">{t("directory.loading")}</div>;
  }

  if (!niche) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold text-ink">{t("niche.no_niche")}</h1>
        <p className="mt-2 text-sm text-muted">{t("niche.no_niche_desc")}</p>
        <Link
          to="/directory"
          className="mt-6 inline-block rounded-xl bg-solar px-5 py-2.5 font-semibold text-night hover:bg-solar-dim"
        >
          {t("niche.browse")}
        </Link>
      </div>
    );
  }

  const set = (patch: Partial<NichePatch>) => {
    setAutosaveStatus("idle");
    setForm((f) => ({ ...f, ...patch }));
  };
  const toggleSector = (s: string) => {
    const cur = new Set(form.sectors ?? []);
    cur.has(s as never) ? cur.delete(s as never) : cur.add(s as never);
    set({ sectors: [...cur] as NichePatch["sectors"] });
  };
  const toggleLanguage = (code: string) => {
    const cur = new Set(form.languages ?? []);
    cur.has(code) ? cur.delete(code) : cur.add(code);
    set({ languages: [...cur] });
  };
  const setSocialLink = (key: string, value: string) => {
    set({ socialLinks: { ...(form.socialLinks ?? {}), [key]: value } });
  };

  async function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadNicheAsset("logo", file);
      setLogoUrl(url);
      setAutosaveStatus("idle");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function onBanner(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const url = await uploadNicheAsset("banner", file);
      setBannerUrl(url);
      setAutosaveStatus("idle");
    } finally {
      setUploadingBanner(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">{niche.name}</h1>
        <Link
          to="/entity/$slug"
          params={{ slug: niche.slug }}
          className="text-sm text-stellar-dim hover:text-stellar"
        >
          {t("niche.view_public")} →
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={t("niche.logo")}>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="size-16 rounded-xl object-cover" />
              ) : (
                <div className="size-16 rounded-xl bg-surface-2" />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink hover:bg-surface-2">
                <Upload className="size-4" />
                {uploadingLogo ? t("niche.saving") : t("niche.upload")}
                <input type="file" accept="image/*" onChange={onLogo} className="hidden" />
              </label>
            </div>
          </Section>

          <Section title={t("niche.banner")}>
            <div className="overflow-hidden rounded-xl border border-border">
              {bannerUrl ? (
                <img src={bannerUrl} alt="" className="h-32 w-full object-cover" />
              ) : (
                <div className="flex h-32 items-center justify-center bg-surface-2 text-sm text-muted">
                  {t("niche.banner_hint")}
                </div>
              )}
            </div>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink hover:bg-surface-2">
              <Upload className="size-4" />
              {uploadingBanner ? t("niche.saving") : t("niche.upload_banner")}
              <input type="file" accept="image/*" onChange={onBanner} className="hidden" />
            </label>
            <p className="mt-1 text-xs text-muted">{t("niche.banner_hint")}</p>
          </Section>

          <Section title={t("niche.description")}>
            <TextField label={t("niche.short_bio")} value={form.shortBio ?? ""} onChange={(v) => set({ shortBio: v })} max={160} />
            <textarea
              rows={6}
              value={form.description ?? ""}
              onChange={(e) => set({ description: e.target.value })}
              className="input mt-1.5 resize-none"
            />
          </Section>

          <Section title={t("niche.website")}>
            <div className="grid grid-cols-2 gap-4">
              <TextField label={t("niche.website")} value={form.website ?? ""} onChange={(v) => set({ website: v })} />
              <TextField label={t("niche.email")} value={form.contactEmail ?? ""} onChange={(v) => set({ contactEmail: v })} />
              <NumField label={t("niche.founded")} value={form.foundedYear} onChange={(v) => set({ foundedYear: v })} />
              <NumField label={t("niche.staff")} value={form.staff} onChange={(v) => set({ staff: v })} />
              <TextField label={t("niche.budget")} value={form.budget ?? ""} onChange={(v) => set({ budget: v })} />
              <TextField label={t("niche.contact_phone_label")} value={form.contactPhone ?? ""} onChange={(v) => set({ contactPhone: v })} />
            </div>
            <TextField label={t("niche.address_label")} value={form.address ?? ""} onChange={(v) => set({ address: v })} />
          </Section>

          <Section title={t("niche.sectors")}>
            <div className="flex flex-wrap gap-2">
              {SECTORS.map((s) => {
                const active = (form.sectors ?? []).includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSector(s)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                      active
                        ? "border-solar/50 bg-solar/15 text-solar"
                        : "border-border bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {t(`sector.${s}`)}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title={t("niche.languages_label")}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLanguages(!showLanguages)}
                className="input flex w-full items-center justify-between text-left"
              >
                <span className={form.languages?.length ? "text-ink" : "text-muted"}>
                  {form.languages?.length
                    ? form.languages.map((l) => LANGUAGES.find((x) => x.code === l)?.label ?? l).join(", ")
                    : t("niche.languages_placeholder")}
                </span>
                <svg aria-hidden="true" className={`size-4 text-muted transition-transform ${showLanguages ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </button>
              {showLanguages && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-border bg-surface-2 p-2 shadow-lg">
                  <div className="flex flex-wrap gap-1.5">
                    {LANGUAGES.map((lang) => {
                      const active = (form.languages ?? []).includes(lang.code);
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => toggleLanguage(lang.code)}
                          className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? "border-stellar/50 bg-stellar/15 text-stellar"
                              : "border-border bg-surface text-muted hover:text-ink"
                          }`}
                        >
                          {lang.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Section>

          <Section title={t("niche.social_links")}>
            <div className="space-y-3">
              {SOCIAL_PLATFORMS.map(({ key, icon: Icon, placeholder }) => (
                <div key={key} className="flex items-center gap-2">
                  {Icon ? (
                    <Icon className="size-4 shrink-0 text-muted" />
                  ) : (
                    <span className="inline-block size-4 shrink-0 text-center text-xs font-bold text-muted">𝕏</span>
                  )}
                  <input
                    value={(form.socialLinks as Record<string, string>)?.[key] ?? ""}
                    onChange={(e) => setSocialLink(key, e.target.value)}
                    placeholder={placeholder}
                    className="input flex-1"
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section title={t("niche.coordinates")}>
            <p className="mb-2 text-xs text-muted">{t("niche.coordinates_hint")}</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.showCoordinates ?? false}
                onChange={(e) => set({ showCoordinates: e.target.checked })}
                className="size-4 rounded border-border accent-stellar"
              />
              <span className="text-sm text-ink">{t("niche.show_coordinates")}</span>
            </label>
          </Section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="size-12 rounded-lg object-cover" />
                ) : (
                  <div className="size-12 rounded-lg bg-surface-2" />
                )}
                <div>
                  <p className="font-semibold text-ink">{niche.name}</p>
                  <p className="text-xs text-muted">{niche.country}</p>
                </div>
              </div>
              {form.shortBio && (
                <p className="mt-3 border-t border-border pt-3 text-sm text-muted line-clamp-3">
                  {form.shortBio}
                </p>
              )}
            </div>

            <AutosaveIndicator status={autosaveStatus} />

            <button
              type="button"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="h-11 w-full rounded-xl bg-solar px-6 font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
            >
              {mutation.isPending ? t("niche.saving") : t("niche.save")}
            </button>
            {mutation.isSuccess && !mutation.isPending && (
              <span className="flex items-center justify-center gap-1 text-sm text-emerald-400">
                <Check className="size-4" /> {t("niche.saved")}
              </span>
            )}
            {mutation.isError && !mutation.isPending && (
              <span className="flex items-center justify-center gap-1 text-sm text-red-400">
                {t("niche.autosave_error")}
              </span>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-6 flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="h-11 flex-1 rounded-xl bg-solar px-6 font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
        >
          {mutation.isPending ? t("niche.saving") : t("niche.save")}
        </button>
        <AutosaveIndicator status={autosaveStatus} />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h2 className="mb-3 text-sm font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}

function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  const { t } = useTranslation();
  if (status === "idle") return null;
  return (
    <div className="flex items-center gap-2 text-sm">
      {status === "saved" && (
        <>
          <CheckCircle2 className="size-4 text-emerald-400" />
          <span className="text-emerald-400">{t("niche.autosave_saved")}</span>
        </>
      )}
      {status === "saving" && (
        <>
          <Loader2 className="size-4 animate-spin text-muted" />
          <span className="text-muted">{t("niche.autosave_saving")}</span>
        </>
      )}
      {status === "error" && (
        <>
          <Circle className="size-4 text-amber-400" />
          <span className="text-amber-400">{t("niche.autosave_error")}</span>
        </>
      )}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
        className="input mt-1.5"
      />
    </label>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        type="number"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
        className="input mt-1.5"
      />
    </label>
  );
}
