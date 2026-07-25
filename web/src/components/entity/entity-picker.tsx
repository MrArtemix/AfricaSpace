/**
 * Autocomplete d'entité réutilisant GET /entities?search= (même recherche
 * plein-texte que l'annuaire).
 */
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { entitiesQueryOptions, type EntityListItem } from "~/lib/entities";
import { isoToFlag } from "~/lib/flag";

type EntityPickerProps = {
  excludeSlugs?: string[];
  onSelect: (entity: EntityListItem) => void;
  placeholder?: string;
  disabled?: boolean;
};

export function EntityPicker({
  excludeSlugs = [],
  onSelect,
  placeholder,
  disabled,
}: EntityPickerProps) {
  const { t } = useTranslation();
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 250);
    return () => clearTimeout(id);
  }, [term]);

  const { data, isFetching } = useQuery({
    ...entitiesQueryOptions({ search: debounced || undefined, sort: "relevance" }),
    enabled: debounced.length >= 2,
  });

  const results = (data?.data ?? []).filter(
    (e) => !excludeSlugs.includes(e.slug),
  );

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">
        <Search className="size-4 shrink-0 text-muted" />
        <input
          type="search"
          value={term}
          disabled={disabled}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder ?? t("compare.search_placeholder")}
          className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none disabled:opacity-50"
        />
        {term && (
          <button
            type="button"
            onClick={() => setTerm("")}
            className="text-muted hover:text-ink"
            aria-label={t("compare.clear_search")}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && debounced.length >= 2 && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-auto rounded-xl border border-border bg-night shadow-elevated">
          {isFetching && !results.length && (
            <p className="px-3 py-3 text-sm text-muted">{t("directory.loading")}</p>
          )}
          {!isFetching && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-muted">{t("compare.no_results")}</p>
          )}
          {results.map((e) => (
            <button
              key={e.slug}
              type="button"
              onClick={() => {
                onSelect(e);
                setTerm("");
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-2/70"
            >
              {e.logoUrl ? (
                <img src={e.logoUrl} alt="" className="size-8 rounded-lg object-cover" />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-lg bg-surface-2 text-xs font-bold text-stellar-dim">
                  {(e.acronym || e.name).slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  {e.acronym || e.name}
                </span>
                <span className="block truncate text-xs text-muted">
                  {isoToFlag(e.country)} {t(`entityType.${e.type}`)}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
