import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileUpload } from "~/components/ui/file-upload";
import { api } from "~/lib/api";
import { useSession } from "~/lib/auth";
import { entityDetailQueryOptions } from "~/lib/entities";

export const Route = createFileRoute("/_authed/claim/$slug")({
  component: ClaimForm,
});

function ClaimForm() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const { data: session } = useSession();
  const { data: entity } = useQuery(entityDetailQueryOptions(slug));

  const [fullName, setFullName] = useState(session?.user.name ?? "");
  const [contactRole, setContactRole] = useState("");
  const [justification, setJustification] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await api.claims.$post({
      json: {
        slug,
        fullName,
        contactRole: contactRole || undefined,
        justification,
        documentUrl: documentUrl || undefined,
      },
    });
    setLoading(false);
    if (res.status === 201) setDone(true);
    else if (res.status === 409) setError(t("claimPage.error_dup"));
    else setError(t("auth.error_generic"));
  }

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <CheckCircle2 className="mx-auto mb-4 size-10 text-emerald-400" />
        <p className="text-ink">{t("claimPage.success")}</p>
      </div>
    );
  }

  const len = justification.length;
  const valid = len >= 100 && len <= 1000 && fullName.length >= 2;

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-2xl font-bold text-ink">
        {t("claimPage.title", { name: entity?.name ?? slug })}
      </h1>
      <p className="mt-2 text-sm text-muted">{t("claimPage.desc")}</p>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label={t("claimPage.your_name")}>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input"
          />
        </Field>
        <Field label={t("claimPage.your_role")}>
          <input
            value={contactRole}
            onChange={(e) => setContactRole(e.target.value)}
            className="input"
          />
        </Field>
        <Field label={t("claimPage.justification")} hint={t("claimPage.justification_hint")}>
          <textarea
            required
            rows={5}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            className="input resize-none"
          />
          <span
            className={`mt-1 block text-right text-xs ${
              len > 1000 ? "text-red-400" : "text-muted"
            }`}
          >
            {len} / 1000
          </span>
        </Field>
        <FileUpload
          label={t("claimPage.document")}
          hint={t("claimPage.document_hint", "Justificatif de votre lien avec l'organisation (PDF, DOC)")}
          onUpload={setDocumentUrl}
          kind="claim-doc"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          maxSize={10}
        />
        <button
          type="submit"
          disabled={!valid || loading}
          className="h-11 w-full rounded-xl bg-solar font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
        >
          {t("claimPage.submit")}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
