import { useTranslation } from "react-i18next";
import { Skeleton } from "~/components/ui/skeleton";

export function EventsSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label={t("directory.loading")}
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex gap-4 rounded-2xl border border-border/60 bg-surface/40 p-5"
        >
          <Skeleton className="h-16 w-14 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-5 w-3/4 max-w-md rounded-md" />
            <Skeleton className="h-4 w-1/2 max-w-xs rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SpotlightSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-surface/50">
      <Skeleton className="h-44 w-full rounded-none sm:h-52" />
      <div className="space-y-3 p-5 sm:p-6">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-7 w-2/3 max-w-lg rounded-md" />
        <div className="flex gap-3 pt-2">
          <Skeleton className="h-14 w-16 rounded-xl" />
          <Skeleton className="h-14 w-16 rounded-xl" />
          <Skeleton className="h-14 w-16 rounded-xl" />
          <Skeleton className="h-14 w-16 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
