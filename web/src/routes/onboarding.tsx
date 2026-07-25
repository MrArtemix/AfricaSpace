import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient, useSession } from "~/lib/auth";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/onboarding")({ component: Onboarding });

const COUNTRIES = [
  "NG", "KE", "ZA", "EG", "DZ", "GH", "RW", "ET", "ZW", "MA",
  "SN", "AO", "CI", "TN", "UG", "TZ", "CM", "NA", "ZM", "MZ",
];

function Onboarding() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  useSeo({ title: t("auth.onboarding_title") });
  const { data: session, isPending } = useSession();
  const [country, setCountry] = useState("");
  const [locale, setLocale] = useState("fr");
  const [interests, setInterests] = useState("");
  const [saving, setSaving] = useState(false);

  // Non authentifié → connexion. Profil déjà complété → annuaire.
  useEffect(() => {
    if (isPending) return;
    if (!session) navigate({ to: "/auth/signin" });
    else if ((session.user as { country?: string }).country)
      navigate({ to: "/directory" });
  }, [session, isPending, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    await authClient.updateUser({ country, locale, interests });
    localStorage.setItem("locale", locale);
    setSaving(false);
    navigate({ to: "/directory" });
  }

  return (
    <div className="bg-cosmos">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
        <form
          onSubmit={onSubmit}
          className="w-full rounded-2xl border border-border bg-surface/60 p-8"
        >
          <h1 className="text-xl font-semibold text-ink">
            {t("auth.onboarding_title")}
          </h1>
          <p className="mt-1 text-sm text-muted">{t("auth.onboarding_desc")}</p>

          <label className="mt-6 block text-sm text-muted">
            {t("auth.country")}
            <select
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3 text-ink focus:outline-none"
            >
              <option value="" disabled>
                —
              </option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-4 block text-sm text-muted">
            {t("auth.language")}
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3 text-ink focus:outline-none"
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>

          <label className="mt-4 block text-sm text-muted">
            {t("auth.interests")}
            <input
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3 text-ink focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {t("auth.finish")}
          </button>
        </form>
      </div>
    </div>
  );
}
