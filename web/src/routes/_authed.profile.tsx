import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "~/lib/auth";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/profile")({
  component: ProfilePage,
});

type Tab = "profile" | "security" | "danger";

const INTERESTS = [
  "earth_observation",
  "telecom",
  "navigation",
  "exploration",
  "launch_services",
  "education",
  "media",
  "defense",
];

function ProfilePage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: session } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await authClient.getSession();
      return data;
    },
  });

  const [tab, setTab] = useState<Tab>("profile");
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [locale, setLocale] = useState<"fr" | "en">("fr");
  const [interests, setInterests] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useSeo({ title: `${t("pages.profile_title")} — Africa Space` });

  useEffect(() => {
    if (session?.user) {
      const u = session.user as Record<string, unknown>;
      setName((u.name as string) ?? "");
      setCountry((u.country as string) ?? "");
      setLocale(((u.locale as string) === "en" ? "en" : "fr") as "fr" | "en");
      try {
        setInterests(u.interests ? JSON.parse(u.interests as string) : []);
      } catch {
        setInterests([]);
      }
    }
  }, [session]);

  const toggleInterest = (i: string) => {
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  };

  async function saveProfile() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 500));
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const user = session?.user as Record<string, unknown> | undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-ink">{t("pages.profile_title")}</h1>

      {user && (
        <div className="mt-6 flex items-center gap-4">
          {user.image ? (
            <img src={user.image as string} alt="" className="size-14 rounded-full object-cover" />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-lg font-bold text-muted">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-ink">{name}</p>
            <p className="text-sm text-muted">{user.email as string}</p>
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-1 border-b border-border">
        {(["profile", "security", "danger"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === key
                ? "border-solar text-solar"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t(`pages.profile_tab_${key}`)}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-ink">{t("pages.profile_name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input mt-1.5" />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink">{t("pages.profile_email")}</span>
            <input value={user?.email as string ?? ""} disabled className="input mt-1.5 opacity-60" />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("pages.profile_country")}</span>
              <input value={country} onChange={(e) => setCountry(e.target.value)} className="input mt-1.5" />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("pages.profile_language")}</span>
              <select value={locale} onChange={(e) => setLocale(e.target.value as "fr" | "en")} className="input mt-1.5">
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          <div>
            <span className="text-sm font-medium text-ink">{t("pages.profile_interests")}</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTERESTS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleInterest(i)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                    interests.includes(i)
                      ? "border-solar/50 bg-solar/15 text-solar"
                      : "border-border bg-surface text-muted hover:text-ink"
                  }`}
                >
                  {t(`sector.${i}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={saveProfile}
              disabled={loading}
              className="h-11 rounded-xl bg-solar px-6 font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : t("pages.profile_save")}
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-sm text-emerald-400">
                <Check className="size-4" /> {t("pages.profile_saved")}
              </span>
            )}
          </div>
        </div>
      )}

      {tab === "security" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold text-ink">{t("pages.profile_change_password")}</h2>
            <label className="block">
              <span className="text-sm text-muted">{t("pages.profile_current_password")}</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input mt-1.5" />
            </label>
            <label className="mt-3 block">
              <span className="text-sm text-muted">{t("pages.profile_new_password")}</span>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input mt-1.5" />
            </label>
            <button type="button" disabled className="mt-4 h-10 rounded-lg border border-border bg-surface-2 px-4 text-sm text-muted">
              {t("pages.profile_change_password")}
            </button>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-2 text-sm font-semibold text-ink">{t("pages.profile_enable_2fa")}</h2>
            <a href="/auth/mfa/setup" className="text-sm text-stellar hover:underline">
              {t("pages.profile_enable_2fa")} →
            </a>
          </div>
        </div>
      )}

      {tab === "danger" && (
        <div className="mt-6">
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-5">
            <h2 className="text-sm font-semibold text-red-300">{t("pages.profile_delete_title")}</h2>
            <p className="mt-1 text-sm text-muted">{t("pages.profile_delete_desc")}</p>
            <button
              type="button"
              disabled
              className="mt-4 h-10 rounded-lg border border-red-500/40 px-4 text-sm text-red-300 hover:bg-red-500/10"
            >
              {t("pages.profile_delete_button")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
