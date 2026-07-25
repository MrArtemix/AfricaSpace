import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy, Download, Eye, EyeOff } from "lucide-react";
import { authClient } from "~/lib/auth";
import { env } from "~/lib/env";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/auth/mfa/setup")({
  component: MfaSetup,
});

type Step = "scan" | "verify" | "codes";

function MfaSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  useSeo({ title: t("auth.mfa_setup") });
  const [step, setStep] = useState<Step>("scan");
  const [secret, setSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [showManual, setShowManual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const startSetup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authClient.twoFactor.enable({});
      if (res.error) {
        setError(t("auth.mfa_setup_error"));
        setLoading(false);
        return;
      }
      const data = res.data as {
        totpURI?: string;
        backupCodes?: string[];
      };
      if (data?.totpURI) {
        setSecret(data.totpURI);
        setRecoveryCodes(data.backupCodes ?? []);
        setStep("verify");
      }
    } catch {
      setError(t("auth.mfa_setup_error"));
    }
    setLoading(false);
  };

  const verifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await authClient.twoFactor.verifyTotp({ code });
    setLoading(false);
    if (res.error) {
      setError(t("auth.mfa_setup_error"));
      return;
    }
    setStep("codes");
  };

  const copyAllCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadCodes = () => {
    const blob = new Blob([recoveryCodes.join("\n")], {
      type: "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "africaspace-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const finish = async () => {
    const { data } = await authClient.getSession();
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (["admin", "asa"].includes(role ?? "")) {
      window.location.href = `${env.APP_URL}/admin`;
    } else {
      window.location.href = `${env.APP_URL}/directory`;
    }
  };

  const STEPS: { key: Step; num: number; label: string }[] = [
    { key: "scan", num: 1, label: "QR Code" },
    { key: "verify", num: 2, label: t("auth.mfa_verify") },
    { key: "codes", num: 3, label: t("auth.mfa_setup_backup_codes") },
  ];

  return (
    <div className="bg-cosmos">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
        <div className="w-full rounded-2xl border border-border bg-surface/60 p-8">
          {/* Stepper */}
          <div className="mb-8 flex items-center justify-between">
            {STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center">
                <div
                  className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${
                    step === s.key
                      ? "bg-solar text-night"
                      : STEPS.findIndex((x) => x.key === step) > i
                        ? "bg-emerald-500 text-white"
                        : "bg-surface-2 text-muted"
                  }`}
                >
                  {STEPS.findIndex((x) => x.key === step) > i ? (
                    <Check className="size-4" />
                  ) : (
                    s.num
                  )}
                </div>
                {i < STEPS.length - 1 && (
                  <div className="mx-2 h-px w-8 bg-border" />
                )}
              </div>
            ))}
          </div>

          <h1 className="text-xl font-semibold text-ink">
            {t("auth.mfa_setup_title")}
          </h1>

          {error && (
            <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          {step === "scan" && (
            <div className="mt-6">
              <p className="mb-6 text-sm text-muted">
                {t("auth.mfa_setup_desc")}
              </p>
              <button
                type="button"
                onClick={startSetup}
                disabled={loading}
                className="h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
              >
                {loading ? "..." : t("auth.mfa_setup_verify")}
              </button>
            </div>
          )}

          {step === "verify" && (
            <div className="mt-6">
              <p className="mb-4 text-sm text-muted">
                {t("auth.mfa_setup_desc")}
              </p>

              {/* QR placeholder — in production, render actual QR SVG */}
              {secret && (
                <div className="mb-4 flex flex-col items-center gap-3">
                  <div className="rounded-xl border border-border bg-white p-4">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(secret)}`}
                      alt="TOTP QR Code"
                      className="size-[200px]"
                      width={200}
                      height={200}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowManual(!showManual)}
                    className="flex items-center gap-1 text-xs text-muted hover:text-ink"
                  >
                    {showManual ? (
                      <EyeOff className="size-3" />
                    ) : (
                      <Eye className="size-3" />
                    )}
                    {t("auth.mfa_setup_manual")}
                  </button>
                  {showManual && (
                    <code className="break-all rounded-lg bg-surface-2 px-3 py-2 text-xs text-stellar-dim">
                      {secret.replace("otpauth://totp/", "").replace(/[?&].*$/, "")}
                    </code>
                  )}
                </div>
              )}

              <form onSubmit={verifyCode}>
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="h-14 w-full rounded-xl border border-border bg-surface text-center text-2xl tracking-[0.5em] text-ink focus:border-stellar/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || code.length < 6}
                  className="mt-4 h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
                >
                  {loading ? "..." : t("auth.mfa_setup_verify")}
                </button>
              </form>
            </div>
          )}

          {step === "codes" && (
            <div className="mt-6">
              <p className="mb-4 text-sm text-muted">
                {t("auth.mfa_setup_backup_desc")}
              </p>

              <div className="mb-4 grid grid-cols-2 gap-2">
                {recoveryCodes.map((c) => (
                  <kbd
                    key={c}
                    className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-center font-mono text-sm text-ink"
                  >
                    {c}
                  </kbd>
                ))}
              </div>

              <div className="mb-6 flex gap-2">
                <button
                  type="button"
                  onClick={copyAllCodes}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-2"
                >
                  {copied ? (
                    <Check className="size-4 text-emerald-400" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  {copied ? "Copied!" : t("auth.mfa_setup_backup_codes")}
                </button>
                <button
                  type="button"
                  onClick={downloadCodes}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-2"
                >
                  <Download className="size-4" />
                  .txt
                </button>
              </div>

              <p className="mb-4 text-center text-sm font-medium text-emerald-400">
                {t("auth.mfa_setup_success")}
              </p>

              <button
                type="button"
                onClick={finish}
                className="h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim"
              >
                {t("auth.finish")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
