import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";

const FILTER_OPTIONS = [
  { value: null, key: "all" },
  { value: "article", key: "article" },
  { value: "press_release", key: "press_release" },
  { value: "announcement", key: "announcement" },
  { value: "report", key: "report" },
  { value: "opinion", key: "opinion" },
] as const;

export function PublicationFilters({
  active,
  onChange,
}: {
  active: string | null;
  onChange: (type: string | null) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
      {FILTER_OPTIONS.map((opt) => (
        <button
          key={opt.value ?? "all"}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "chip-interactive shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
            active === opt.value
              ? "bg-solar/15 text-solar border border-solar/30"
              : "border border-border text-muted hover:text-ink",
          )}
        >
          {opt.value === null
            ? t("publications.filter_all", "Tous")
            : t(`publicationType.${opt.value}`)}
        </button>
      ))}
    </div>
  );
}
