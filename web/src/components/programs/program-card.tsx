import { Link } from "@tanstack/react-router";
import { Building2, CalendarDays, Rocket } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import type { Program } from "~/lib/programs";

interface ProgramCardProps {
  program: Program;
  showEntity?: boolean;
}

export function ProgramCard({ program, showEntity = true }: ProgramCardProps) {
  const { t } = useTranslation();

  const statusColor =
    program.status === "active"
      ? "bg-emerald-500/15 text-emerald-300"
      : program.status === "completed"
        ? "bg-surface-2 text-muted"
        : "bg-stellar/15 text-stellar-dim";

  return (
    <Link
      to="/programs/$slug"
      params={{ slug: program.slug }}
      className="block rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:bg-surface-2"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2">
          <Rocket className="size-5 text-stellar-dim" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
              {t(`programDomain.${program.domain}`)}
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", statusColor)}>
              {t(`programStatus.${program.status}`)}
            </span>
          </div>
          <h2 className="mt-2 font-semibold text-ink">{program.title}</h2>
          {program.summary && (
            <p className="mt-1 text-sm text-muted line-clamp-2">{program.summary}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
            {program.startDate && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" />
                {new Date(program.startDate).toLocaleDateString()}
              </span>
            )}
            {program.budget && <span>{program.budget}</span>}
            {showEntity && program.entityName && (
              <span
                className="inline-flex items-center gap-1"
                title={program.entityName}
              >
                <Building2 className="size-3" />
                {program.entityName}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
