import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";

export interface EntityData {
  id: string;
  slug: string;
  name: string;
  acronym: string | null;
  country: string;
  type: string;
  sectors: string[];
  languages: string[];
  shortBio: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  foundedYear: number | null;
  staff: number | null;
  budget: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  socialLinks: Record<string, string>;
  showCoordinates: boolean;
  verified: boolean;
  asaCertified: boolean;
  plan: string;
  createdAt: string;
  updatedAt: string;
}

export interface EntityFormProps {
  entity: EntityData | null;
  onClose: () => void;
  onSubmit: (data: Partial<EntityData>) => void;
  isLoading?: boolean;
}

const ALL_SECTORS = [
  "earth_observation",
  "telecommunications",
  "navigation",
  "launch_services",
  "space_science",
  "human_spaceflight",
  "robotics",
  "space_weather",
  "debris_monitoring",
  "planetary_exploration",
  "astrophysics",
  "heliophysics",
];

const ALL_TYPES = [
  "gov_agency",
  "private_company",
  "startup",
  "university",
  "research_lab",
  "media",
  "ngo",
  "international_org",
];

const ALL_COUNTRIES = [
  { code: "DZ", name: "Algérie" },
  { code: "AO", name: "Angola" },
  { code: "BJ", name: "Bénin" },
  { code: "BW", name: "Botswana" },
  { code: "BF", name: "Burkina Faso" },
  { code: "BI", name: "Burundi" },
  { code: "CM", name: "Cameroun" },
  { code: "CV", name: "Cap-Vert" },
  { code: "CF", name: "Centrafrique" },
  { code: "TD", name: "Tchad" },
  { code: "KM", name: "Comores" },
  { code: "CG", name: "Congo" },
  { code: "CD", name: "RDC" },
  { code: "CI", name: "Côte d'Ivoire" },
  { code: "DJ", name: "Djibouti" },
  { code: "EG", name: "Égypte" },
  { code: "GQ", name: "Guinée équatoriale" },
  { code: "ER", name: "Érythrée" },
  { code: "SZ", name: "Eswatini" },
  { code: "ET", name: "Éthiopie" },
  { code: "GA", name: "Gabon" },
  { code: "GM", name: "Gambie" },
  { code: "GH", name: "Ghana" },
  { code: "GN", name: "Guinée" },
  { code: "GW", name: "Guinée-Bissau" },
  { code: "KE", name: "Kenya" },
  { code: "LS", name: "Lesotho" },
  { code: "LR", name: "Libéria" },
  { code: "LY", name: "Libye" },
  { code: "MG", name: "Madagascar" },
  { code: "MW", name: "Malawi" },
  { code: "ML", name: "Mali" },
  { code: "MR", name: "Mauritanie" },
  { code: "MU", name: "Maurice" },
  { code: "MA", name: "Maroc" },
  { code: "MZ", name: "Mozambique" },
  { code: "NA", name: "Namibie" },
  { code: "NE", name: "Niger" },
  { code: "NG", name: "Nigéria" },
  { code: "RW", name: "Rwanda" },
  { code: "ST", name: "São Tomé" },
  { code: "SN", name: "Sénégal" },
  { code: "SC", name: "Seychelles" },
  { code: "SL", name: "Sierra Leone" },
  { code: "SO", name: "Somalie" },
  { code: "ZA", name: "Afrique du Sud" },
  { code: "SS", name: "Soudan du Sud" },
  { code: "SD", name: "Soudan" },
  { code: "TZ", name: "Tanzanie" },
  { code: "TG", name: "Togo" },
  { code: "TN", name: "Tunisie" },
  { code: "UG", name: "Ouganda" },
  { code: "ZM", name: "Zambie" },
  { code: "ZW", name: "Zimbabwe" },
  { code: "FR", name: "France" },
  { code: "US", name: "États-Unis" },
  { code: "CN", name: "Chine" },
  { code: "RU", name: "Russie" },
  { code: "IN", name: "Inde" },
  { code: "JP", name: "Japon" },
  { code: "DE", name: "Allemagne" },
  { code: "GB", name: "Royaume-Uni" },
  { code: "IT", name: "Italie" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australie" },
  { code: "BR", name: "Brésil" },
  { code: "AE", name: "EAU" },
  { code: "XX", name: "International" },
];

export function EntityForm({
  entity,
  onClose,
  onSubmit,
  isLoading = false,
}: EntityFormProps) {
  const { t } = useTranslation();
  const isCreate = entity == null;
  const [formData, setFormData] = useState<Partial<EntityData>>({});
  const [activeTab, setActiveTab] = useState<"info" | "media" | "contacts" | "social" | "advanced">("info");

  useEffect(() => {
    if (!entity) {
      setFormData({
        name: "",
        acronym: "",
        country: "DZ",
        type: "gov_agency",
        sectors: [],
        languages: [],
        shortBio: "",
        description: "",
        logoUrl: "",
        bannerUrl: "",
        foundedYear: null,
        staff: null,
        budget: "",
        website: "",
        contactEmail: "",
        contactPhone: "",
        address: "",
        socialLinks: {},
        showCoordinates: false,
        verified: false,
        asaCertified: false,
        plan: "free",
      });
      return;
    }
    setFormData({
      name: entity.name,
      acronym: entity.acronym ?? "",
      country: entity.country,
      type: entity.type,
      sectors: entity.sectors ?? [],
      languages: entity.languages ?? [],
      shortBio: entity.shortBio ?? "",
      description: entity.description ?? "",
      logoUrl: entity.logoUrl ?? "",
      bannerUrl: entity.bannerUrl ?? "",
      foundedYear: entity.foundedYear ?? null,
      staff: entity.staff ?? null,
      budget: entity.budget ?? "",
      website: entity.website ?? "",
      contactEmail: entity.contactEmail ?? "",
      contactPhone: entity.contactPhone ?? "",
      address: entity.address ?? "",
      socialLinks: entity.socialLinks ?? {},
      showCoordinates: entity.showCoordinates,
      verified: entity.verified,
      asaCertified: entity.asaCertified,
      plan: entity.plan,
    });
  }, [entity]);

  const handleChange = (field: keyof EntityData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMultiSelect = (field: "sectors" | "languages", value: string, checked: boolean) => {
    setFormData((prev) => {
      const current = (prev[field] as string[]) || [];
      return {
        ...prev,
        [field]: checked ? [...current, value] : current.filter((v) => v !== value),
      };
    });
  };

  const handleSocialChange = (platform: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      socialLinks: { ...(prev.socialLinks as Record<string, string>), [platform]: value },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const tabs = [
    { id: "info", label: "Infos", icon: "📋" },
    { id: "media", label: "Médias", icon: "🖼️" },
    { id: "contacts", label: "Contacts", icon: "📞" },
    { id: "social", label: "Réseaux", icon: "🔗" },
    ...(isCreate ? [] : [{ id: "advanced", label: "Avancé", icon: "⚙️" }]),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-surface border border-border">
        <form onSubmit={handleSubmit} className="flex flex-col">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface/95 backdrop-blur p-4">
            <h2 className="text-xl font-bold text-white">
              {isCreate ? "Nouvelle entité" : `Éditer : ${entity?.name}`}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-white transition"
            >
              ✕
            </button>
          </header>

          <nav className="sticky top-14 z-10 flex gap-1 border-b border-border bg-surface/95 backdrop-blur px-4 pb-2" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`rounded-t-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-stellar/20 text-stellar border-b-2 border-stellar"
                    : "text-muted hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-1">{tab.icon} {tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="p-4">
            {activeTab === "info" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Nom *</label>
                    <input
                      type="text"
                      value={formData.name ?? ""}
                      onChange={(e) => handleChange("name", e.target.value)}
                      required
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Acronyme</label>
                    <input
                      type="text"
                      value={formData.acronym ?? ""}
                      onChange={(e) => handleChange("acronym", e.target.value)}
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Pays *</label>
                    <select
                      value={formData.country ?? ""}
                      onChange={(e) => handleChange("country", e.target.value)}
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    >
                      {ALL_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Type *</label>
                    <select
                      value={formData.type ?? ""}
                      onChange={(e) => handleChange("type", e.target.value)}
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    >
                      {ALL_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Plan</label>
                    <select
                      value={formData.plan ?? "free"}
                      onChange={(e) => handleChange("plan", e.target.value)}
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    >
                      <option value="free">Free</option>
                      <option value="premium">Premium</option>
                      <option value="institutional">Institutionnel</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Secteurs</label>
                    <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto border border-border rounded-lg bg-white/5 p-2">
                      {ALL_SECTORS.map((sector) => (
                        <label key={sector} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(formData.sectors as string[])?.includes(sector) ?? false}
                            onChange={(e) => handleMultiSelect("sectors", sector, e.target.checked)}
                            className="rounded border-border text-stellar focus:ring-stellar"
                          />
                          <span className="text-sm text-white capitalize">{sector.replace(/_/g, " ")}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Langues</label>
                    <div className="flex flex-wrap gap-2">
                      {["fr", "en", "ar", "pt", "es", "sw", "am", "ha", "yo", "ig"].map((lang) => (
                        <label key={lang} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(formData.languages as string[])?.includes(lang) ?? false}
                            onChange={(e) => handleMultiSelect("languages", lang, e.target.checked)}
                            className="rounded border-border text-stellar focus:ring-stellar"
                          />
                          <span className="text-sm text-white uppercase">{lang}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted mb-1">Bio courte (≤160 car.)</label>
                  <textarea
                    value={formData.shortBio ?? ""}
                    onChange={(e) => handleChange("shortBio", e.target.value)}
                    maxLength={160}
                    rows={2}
                    className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-muted text-right">
                    {((formData.shortBio ?? "").length)}/160
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted mb-1">Description complète</label>
                  <textarea
                    value={formData.description ?? ""}
                    onChange={(e) => handleChange("description", e.target.value)}
                    rows={6}
                    className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Année de fondation</label>
                    <input
                      type="number"
                      value={formData.foundedYear ?? ""}
                      onChange={(e) => handleChange("foundedYear", e.target.value ? parseInt(e.target.value) : null)}
                      min="1900"
                      max={new Date().getFullYear()}
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Effectifs</label>
                    <input
                      type="number"
                      value={formData.staff ?? ""}
                      onChange={(e) => handleChange("staff", e.target.value ? parseInt(e.target.value) : null)}
                      min="0"
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Budget (format libre)</label>
                    <input
                      type="text"
                      value={formData.budget ?? ""}
                      onChange={(e) => handleChange("budget", e.target.value)}
                      placeholder="ex: 426 MUSD"
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.verified ?? false}
                      onChange={(e) => handleChange("verified", e.target.checked)}
                      className="rounded border-border text-stellar focus:ring-stellar"
                    />
                    <span className="text-sm text-white">Vérifiée</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.asaCertified ?? false}
                      onChange={(e) => handleChange("asaCertified", e.target.checked)}
                      className="rounded border-border text-stellar focus:ring-stellar"
                    />
                    <span className="text-sm text-white">Certifiée AfSA</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.showCoordinates ?? false}
                      onChange={(e) => handleChange("showCoordinates", e.target.checked)}
                      className="rounded border-border text-stellar focus:ring-stellar"
                    />
                    <span className="text-sm text-white">Afficher coordonnées</span>
                  </label>
                </div>
              </div>
            )}

            {activeTab === "media" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Logo (URL)</label>
                    <input
                      type="url"
                      value={formData.logoUrl ?? ""}
                      onChange={(e) => handleChange("logoUrl", e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Bannière (URL)</label>
                    <input
                      type="url"
                      value={formData.bannerUrl ?? ""}
                      onChange={(e) => handleChange("bannerUrl", e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="text-sm text-muted">
                    Pour uploader des fichiers, utilisez l'interface d'upload S3 (URLs signées).
                    Les URLs doivent être accessibles publiquement.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "contacts" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Site web</label>
                    <input
                      type="url"
                      value={formData.website ?? ""}
                      onChange={(e) => handleChange("website", e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Email contact</label>
                    <input
                      type="email"
                      value={formData.contactEmail ?? ""}
                      onChange={(e) => handleChange("contactEmail", e.target.value)}
                      placeholder="contact@exemple.org"
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Téléphone</label>
                    <input
                      type="tel"
                      value={formData.contactPhone ?? ""}
                      onChange={(e) => handleChange("contactPhone", e.target.value)}
                      placeholder="+33 1 23 45 67 89"
                      className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted mb-1">Adresse</label>
                  <textarea
                    value={formData.address ?? ""}
                    onChange={(e) => handleChange("address", e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "social" && (
              <div className="space-y-4">
                <p className="text-sm text-muted">Laissez vide pour ne pas afficher le lien.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { key: "linkedin", label: "LinkedIn", icon: "💼" },
                    { key: "twitter", label: "Twitter/X", icon: "🐦" },
                    { key: "facebook", label: "Facebook", icon: "📘" },
                    { key: "youtube", label: "YouTube", icon: "📺" },
                    { key: "instagram", label: "Instagram", icon: "📷" },
                    { key: "github", label: "GitHub", icon: "🐙" },
                    { key: "website", label: "Autre site", icon: "🌐" },
                  ].map((s) => (
                    <div key={s.key}>
                      <label className="block text-sm font-medium text-muted mb-1 flex items-center gap-1">
                        {s.icon} {s.label}
                      </label>
                      <input
                        type="url"
                        value={(formData.socialLinks as Record<string, string>)[s.key] ?? ""}
                        onChange={(e) => handleSocialChange(s.key, e.target.value)}
                        placeholder={`https://.../${s.key}`}
                        className="w-full rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "advanced" && (
              <div className="space-y-4 border-t border-border pt-4">
                <h3 className="text-lg font-semibold text-white">Options avancées</h3>
                <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
                  <p className="text-sm text-red-400 mb-2">Actions destructives</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Supprimer cette entité ? Action irréversible.")) {
                          onSubmit({ ...formData, _delete: true } as any);
                        }
                      }}
                      className="rounded-lg bg-red-500/20 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/30 transition"
                    >
                      Supprimer l'entité
                    </button>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 text-sm text-muted">
                  <div>
                    <p className="font-medium">ID</p>
                    <code>{entity?.id}</code>
                  </div>
                  <div>
                    <p className="font-medium">Slug</p>
                    <code>{entity?.slug}</code>
                  </div>
                  <div>
                    <p className="font-medium">Créée le</p>
                    <code>{entity ? new Date(entity.createdAt).toLocaleString("fr-FR") : ""}</code>
                  </div>
                  <div>
                    <p className="font-medium">MAJ le</p>
                    <code>{entity ? new Date(entity.updatedAt).toLocaleString("fr-FR") : ""}</code>
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-border bg-surface/95 backdrop-blur p-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted hover:bg-white/5 hover:text-white transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-ink hover:bg-stellar/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading
                ? isCreate
                  ? "Création..."
                  : "Enregistrement..."
                : isCreate
                  ? "Créer"
                  : "Enregistrer"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}