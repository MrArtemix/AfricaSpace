import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "~/lib/auth";
import { env } from "~/lib/env";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/auth/signin")({ component: SignIn });

function SignIn() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  useSeo({ title: t("auth.signin_title"), description: t("auth.signin_subtitle") });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usePassword, setUsePassword] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callbackURL = `${env.APP_URL}/onboarding`;

  async function onMagicLink(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await authClient.signIn.magicLink({ email, callbackURL });
    setLoading(false);
    if (error) setError(error.message ?? t("auth.error_no_account"));
    else setSent(true);
  }

  async function onPassword(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await authClient.signIn.email({ email, password });
    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? t("auth.error_generic"));
      return;
    }
    if ((res.data as { twoFactorRedirect?: boolean })?.twoFactorRedirect) {
      navigate({ to: "/auth/mfa" });
      return;
    }
    window.location.href = callbackURL;
  }

  if (sent) {
    return (
      <Shell>
        <div className="text-center">
          <MailCheck className="mx-auto mb-4 size-10 text-solar" />
          <h1 className="text-xl font-semibold text-ink">
            {t("auth.check_email")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {t("auth.check_email_desc", { email })}
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-xl font-semibold text-ink">{t("auth.signin_title")}</h1>
      <p className="mt-1 text-sm text-muted">{t("auth.signin_subtitle")}</p>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {!usePassword ? (
        <form onSubmit={onMagicLink} className="mt-6 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.email_placeholder")}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {loading ? t("auth.sending") : t("auth.send_link")}
          </button>
        </form>
      ) : (
        <form onSubmit={onPassword} className="mt-6 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.email_placeholder")}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.password")}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {t("auth.sign_in")}
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={() => setUsePassword((v) => !v)}
        className="mt-4 w-full text-center text-xs text-muted hover:text-ink"
      >
        {usePassword ? t("auth.use_magic") : t("auth.use_password")}
      </button>

      <p className="mt-6 text-center text-sm text-muted">
        {t("auth.no_account_org")}{" "}
        <Link
          to="/register/entity"
          className="font-medium text-stellar-dim hover:text-stellar"
        >
          {t("auth.request_entity")}
        </Link>
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-cosmos">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
        <div className="w-full rounded-2xl border border-border bg-surface/60 p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
