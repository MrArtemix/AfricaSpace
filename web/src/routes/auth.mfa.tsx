import { createFileRoute } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "~/lib/auth";
import { env } from "~/lib/env";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/auth/mfa")({ component: MfaVerify });

function MfaVerify() {
  const { t } = useTranslation();
  useSeo({ title: t("auth.mfa_title") });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setLoading(false);
    if (error) setError(t("auth.error_generic"));
    else window.location.href = `${env.APP_URL}/dashboard`;
  }

  return (
    <div className="bg-cosmos">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
        <form
          onSubmit={onSubmit}
          className="w-full rounded-2xl border border-border bg-surface/60 p-8"
        >
          <h1 className="text-xl font-semibold text-ink">
            {t("auth.mfa_title")}
          </h1>
          <p className="mt-1 text-sm text-muted">{t("auth.mfa_desc")}</p>
          {error && (
            <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="mt-6 h-14 w-full rounded-xl border border-border bg-surface text-center text-2xl tracking-[0.5em] text-ink focus:border-stellar/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || code.length < 6}
            className="mt-4 h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {t("auth.mfa_verify")}
          </button>
        </form>
      </div>
    </div>
  );
}
