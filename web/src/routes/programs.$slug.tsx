import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Building2, CalendarDays, Rocket } from "lucide-react";
import { useTranslation } from "react-i18next";
import { programBySlugQueryOptions, type ProgramDetailResponse } from "~/lib/programs";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

export const Route = createFileRoute("/programs/$slug")({
  component: ProgramDetailPage,
});

function ProgramDetailPage() {
  const { t } = useTranslation();
  const { slug } = Route.useParams();

  useSeo({
    title: t("programs.title"),
    description: t("programs.subtitle"),
  });

  const { data, isLoading, error } = useQuery(programBySlugQueryOptions(slug));
  const program = data as ProgramDetailResponse | undefined;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="space-y-4">
          <div className="skeleton h-8 w-48 rounded" />
          <div className="skeleton h-5 w-72 rounded" />
          <div className="skeleton h-64 w-full rounded-2xl mt-8" />
        </div>
      </div>
    );
  }

  if (error || !program) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Link
          to="/programs"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-solar transition-colors"
        >
          <ArrowLeft className="size-4" />
          {t("directory.prev")}
        </Link>
        <div className="mt-16 rounded-2xl border border-border bg-surface/60 p-12 text-center">
          <p className="text-muted">{t("programs.not_found", "Programme introuvable.")}</p>
        </div>
      </div>
    );
  }

  const domainLabel = t(`programDomain.${program.domain}`);
  const statusLabel = t(`programStatus.${program.status}`);

  const statusColor =
    program.status === "active"
      ? "bg-emerald-500/15 text-emerald-300"
      : program.status === "completed"
        ? "bg-surface-2 text-muted"
        : "bg-stellar/15 text-stellar-dim";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        to="/programs"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-solar transition-colors"
      >
        <ArrowLeft className="size-4" />
        {t("directory.prev")}
      </Link>

      <div className="mt-6 rounded-2xl border border-border bg-surface/60 overflow-hidden">
        {program.imageUrl && (
          <div className="aspect-[21/9] w-full overflow-hidden">
            <img
              src={program.imageUrl}
              alt={program.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
              {domainLabel}
            </span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", statusColor)}>
              {statusLabel}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">{program.title}</h1>

          {program.summary && (
            <p className="mt-3 text-base text-muted leading-relaxed">{program.summary}</p>
          )}

          {program.content && (
            <div className="mt-6 text-[15px] text-ink/80 leading-relaxed whitespace-pre-wrap">
              {program.content}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted">
            {program.startDate && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                {new Date(program.startDate).toLocaleDateString()}
                {program.endDate && (
                  <>
                    {" → "}
                    {new Date(program.endDate).toLocaleDateString()}
                  </>
                )}
              </span>
            )}
            {program.budget && <span className="text-muted">{program.budget}</span>}
          </div>

          {program.entityName && (
            <div className="mt-6 pt-6 border-t border-border">
              <Link
                to={`/entity/${program.entitySlug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface/60 px-4 py-3 transition-colors hover:bg-surface-2"
              >
                {program.entityLogoUrl ? (
                  <img
                    src={program.entityLogoUrl}
                    alt={program.entityName}
                    className="size-8 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex size-8 items-center justify-center rounded-lg bg-surface-2">
                    <Building2 className="size-4 text-muted" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{program.entityName}</p>
                  {program.entityCountry && (
                    <p className="text-xs text-muted uppercase">{program.entityCountry}</p>
                  )}
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
