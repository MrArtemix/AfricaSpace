import { Link, createFileRoute } from "@tanstack/react-router";
import { Building2, CheckCircle2, Edit2 } from "lucide-react";
import { type FormEvent, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileUpload } from "~/components/ui/file-upload";
import { Wizard } from "~/components/ui/wizard";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/register/entity")({
  component: RegisterEntity,
});

const ENTITY_TYPES = [
  "gov_agency",
  "private_company",
  "startup",
  "university",
  "research_lab",
  "media",
  "ngo",
  "international_org",
] as const;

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

const COUNTRIES = [
  "NG",
  "KE",
  "ZA",
  "EG",
  "DZ",
  "GH",
  "RW",
  "ET",
  "MA",
  "SN",
  "AO",
  "CI",
  "TN",
  "UG",
  "TZ",
  "CM",
  "NA",
  "ZM",
  "MZ",
  "ZW",
];

type EntityType = (typeof ENTITY_TYPES)[number];
type Sector = (typeof SECTORS)[number];

function RegisterEntity() {
  const { t } = useTranslation();

  useSeo({
    title: t("registerEntity.title"),
    description: t("registerEntity.subtitle"),
  });

  // Form data
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [entityType, setEntityType] = useState<EntityType>("startup");
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [fullName, setFullName] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [justification, setJustification] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");

  // Wizard state
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Validation
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const toggleSector = useCallback((s: Sector) => {
    setSectors((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s].slice(0, 8),
    );
  }, []);

  // Step validation
  const validateStep = useCallback(
    (step: number): boolean => {
      switch (step) {
        case 0: // Step 1: Organization
          return name.length >= 2 && email.includes("@") && !!entityType;
        case 1: // Step 2: Contact
          return fullName.length >= 2 && justification.length >= 100;
        case 2: // Step 3: Verification
          return !!documentUrl && !!logoUrl && !!bannerUrl;
        default:
          return false;
      }
    },
    [name, email, entityType, fullName, justification, documentUrl, logoUrl, bannerUrl],
  );

  // Navigation handlers
  const handleNext = useCallback(() => {
    if (validateStep(currentStep)) {
      setCompletedSteps((prev) => [...prev, currentStep]);
      setCurrentStep((prev) => prev + 1);
      setError(null);
    } else {
      setError(t("registerEntity.validation_error"));
    }
  }, [currentStep, validateStep, t]);

  const handleBack = useCallback(() => {
    setCurrentStep((prev) => prev - 1);
    setError(null);
  }, []);

  const handleStepChange = useCallback((step: number) => {
    setCurrentStep(step);
    setError(null);
  }, []);

  // Form submission
  const onSubmit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api["entity-requests"].$post({
        json: {
          name,
          email,
          country: country || undefined,
          entityType,
          sectors,
          fullName,
          contactRole: contactRole || undefined,
          justification,
          documentUrl,
          logoUrl,
          bannerUrl,
        },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? t("registerEntity.error"));
        return;
      }
      const data = await res.json();
      setSubmittedId(data.id);
    } catch {
      setError(t("registerEntity.error"));
    } finally {
      setLoading(false);
    }
  }, [
    name,
    email,
    country,
    entityType,
    sectors,
    fullName,
    contactRole,
    justification,
    documentUrl,
    logoUrl,
    bannerUrl,
    t,
  ]);

  // Step content components
  const Step1Organization = useMemo(
    () => (
      <div className="space-y-4">
        <div>
          <label
            className="mb-1.5 block text-xs font-medium text-muted"
            htmlFor="org-name"
          >
            {t("registerEntity.org_name")} *
          </label>
          <input
            id="org-name"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
            placeholder={t("registerEntity.org_name_placeholder")}
          />
          {touched.name && name.length < 2 && (
            <p className="mt-1 text-xs text-red-400">
              {t("registerEntity.name_error")}
            </p>
          )}
        </div>

        <div>
          <label
            className="mb-1.5 block text-xs font-medium text-muted"
            htmlFor="org-email"
          >
            {t("registerEntity.org_email")} *
          </label>
          <input
            id="org-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
            placeholder={t("registerEntity.org_email_placeholder")}
          />
          {touched.email && !email.includes("@") && (
            <p className="mt-1 text-xs text-red-400">
              {t("registerEntity.email_error")}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-muted"
              htmlFor="org-country"
            >
              {t("registerEntity.country")}
            </label>
            <select
              id="org-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
            >
              <option value="">
                {t("registerEntity.country_placeholder")}
              </option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-muted"
              htmlFor="org-type"
            >
              {t("registerEntity.type")} *
            </label>
            <select
              id="org-type"
              required
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as EntityType)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
            >
              {ENTITY_TYPES.map((ty) => (
                <option key={ty} value={ty}>
                  {t(`entityType.${ty}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-xs font-medium text-muted">
            {t("registerEntity.sectors")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {SECTORS.map((s) => {
              const on = sectors.includes(s);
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
                  {t(`sector.${s}`)}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-[11px] text-muted">
            {sectors.length}/8 {t("registerEntity.sectors_selected")}
          </p>
        </fieldset>
      </div>
    ),
    [name, email, country, entityType, sectors, touched, t, toggleSector],
  );

  const Step2Contact = useMemo(
    () => (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-muted"
              htmlFor="contact-name"
            >
              {t("registerEntity.full_name")} *
            </label>
            <input
              id="contact-name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
              placeholder={t("registerEntity.full_name_placeholder")}
            />
            {touched.fullName && fullName.length < 2 && (
              <p className="mt-1 text-xs text-red-400">
                {t("registerEntity.name_error")}
              </p>
            )}
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-muted"
              htmlFor="contact-role"
            >
              {t("registerEntity.contact_role")}
            </label>
            <input
              id="contact-role"
              value={contactRole}
              onChange={(e) => setContactRole(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
              placeholder={t("registerEntity.contact_role_placeholder")}
            />
          </div>
        </div>

        <div>
          <label
            className="mb-1.5 block text-xs font-medium text-muted"
            htmlFor="justification"
          >
            {t("registerEntity.justification")} *
          </label>
          <textarea
            id="justification"
            required
            minLength={100}
            maxLength={2000}
            rows={5}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            onBlur={() =>
              setTouched((prev) => ({ ...prev, justification: true }))
            }
            placeholder={t("registerEntity.justification_hint")}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-muted">
            {justification.length}/2000 — {t("registerEntity.min_chars")}
          </p>
          {touched.justification && justification.length < 100 && (
            <p className="mt-1 text-xs text-red-400">
              {t("registerEntity.justification_error")}
            </p>
          )}
        </div>
      </div>
    ),
    [fullName, contactRole, justification, touched, t],
  );

  const Step3Verification = useMemo(
    () => (
      <div className="space-y-6">
        <FileUpload
          label={t("registerEntity.document")}
          hint={t("registerEntity.document_hint")}
          onUpload={setDocumentUrl}
          kind="claim-doc"
          accept=".pdf,.doc,.docx"
          maxSize={10}
          anonymous
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FileUpload
            label={t("registerEntity.logo")}
            hint={t("registerEntity.logo_hint")}
            onUpload={setLogoUrl}
            kind="logo"
            accept=".png,.jpg,.jpeg,.webp"
            maxSize={5}
            anonymous
            required
          />
          <FileUpload
            label={t("registerEntity.cover")}
            hint={t("registerEntity.cover_hint")}
            onUpload={setBannerUrl}
            kind="banner"
            accept=".png,.jpg,.jpeg,.webp"
            maxSize={8}
            anonymous
            required
          />
        </div>

        {/* Summary */}
        <div className="rounded-xl border border-border bg-surface/50 p-4">
          <h3 className="mb-3 text-sm font-medium text-ink">
            {t("registerEntity.summary")}
          </h3>

          <div className="space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">{t("registerEntity.org_name")}</p>
                <p className="break-words font-medium text-ink">{name}</p>
              </div>
              <button
                type="button"
                onClick={() => handleStepChange(0)}
                className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
              >
                <Edit2 className="size-3" />
                {t("registerEntity.edit")}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">{t("registerEntity.org_email")}</p>
                <p className="break-all font-medium text-ink">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => handleStepChange(0)}
                className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
              >
                <Edit2 className="size-3" />
                {t("registerEntity.edit")}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">{t("registerEntity.type")}</p>
                <p className="font-medium text-ink">
                  {t(`entityType.${entityType}`)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleStepChange(0)}
                className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
              >
                <Edit2 className="size-3" />
                {t("registerEntity.edit")}
              </button>
            </div>

            {country && (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-muted">{t("registerEntity.country")}</p>
                  <p className="font-medium text-ink">{country}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleStepChange(0)}
                  className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
                >
                  <Edit2 className="size-3" />
                  {t("registerEntity.edit")}
                </button>
              </div>
            )}

            {sectors.length > 0 && (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-muted">{t("registerEntity.sectors")}</p>
                  <div className="flex flex-wrap gap-1">
                    {sectors.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-stellar/20 px-1.5 py-0.5 text-xs text-stellar"
                      >
                        {t(`sector.${s}`)}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStepChange(0)}
                  className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
                >
                  <Edit2 className="size-3" />
                  {t("registerEntity.edit")}
                </button>
              </div>
            )}

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">{t("registerEntity.full_name")}</p>
                <p className="break-words font-medium text-ink">{fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => handleStepChange(1)}
                className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
              >
                <Edit2 className="size-3" />
                {t("registerEntity.edit")}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">
                  {t("registerEntity.justification")}
                </p>
                <p className="line-clamp-2 break-all text-ink">
                  {justification}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleStepChange(1)}
                className="flex shrink-0 items-center gap-1 text-xs text-stellar hover:text-stellar-dim"
              >
                <Edit2 className="size-3" />
                {t("registerEntity.edit")}
              </button>
            </div>
          </div>
        </div>
      </div>
    ),
    [
      name,
      email,
      country,
      entityType,
      sectors,
      fullName,
      justification,
      t,
      handleStepChange,
    ],
  );

  // Wizard steps configuration
  const steps = useMemo(
    () => [
      {
        id: "organization",
        label: t("registerEntity.step_organization"),
        content: Step1Organization,
      },
      {
        id: "contact",
        label: t("registerEntity.step_contact"),
        content: Step2Contact,
      },
      {
        id: "verification",
        label: t("registerEntity.step_verification"),
        content: Step3Verification,
      },
    ],
    [t, Step1Organization, Step2Contact, Step3Verification],
  );

  // Success screen
  if (submittedId) {
    return (
      <Shell>
        <CheckCircle2 className="mb-4 size-10 text-emerald-400" aria-hidden />
        <h1 className="text-xl font-semibold text-ink">
          {t("registerEntity.success_title")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {t("registerEntity.success_desc", { id: submittedId })}
        </p>
        <Link
          to="/directory"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-solar px-6 font-semibold text-night hover:bg-solar-dim"
        >
          {t("registerEntity.browse")}
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <Building2 className="mb-4 size-10 text-solar" aria-hidden />
      <h1 className="text-xl font-semibold text-ink">
        {t("registerEntity.title")}
      </h1>
      <p className="mt-2 text-sm text-muted">{t("registerEntity.subtitle")}</p>

      <div className="mt-6">
        <Wizard
          steps={steps}
          currentStep={currentStep}
          completedSteps={completedSteps}
          onStepChange={handleStepChange}
          onNext={handleNext}
          onBack={handleBack}
          onSubmit={onSubmit}
          canProceed={validateStep(currentStep)}
          isSubmitting={loading}
          error={error}
        />
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        {t("registerEntity.already")}{" "}
        <Link to="/auth/signin" className="text-stellar-dim hover:text-stellar">
          {t("auth.sign_in")}
        </Link>
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-cosmos">
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-2xl items-start px-4 py-8">
        <div className="w-full rounded-2xl border border-border bg-surface/60 p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
