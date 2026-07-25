import { Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { EntityGeoJSONCollection, EntityGeoJSONFeature } from "./types";

type MapSearchProps = {
  data: EntityGeoJSONCollection;
  onSelect: (feature: EntityGeoJSONFeature) => void;
};

export function MapSearch({ data, onSelect }: MapSearchProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const results =
    query.trim().length >= 2
      ? data.features
          .filter((f) => {
            const q = query.toLowerCase();
            const p = f.properties;
            return (
              p.name.toLowerCase().includes(q) ||
              (p.acronym && p.acronym.toLowerCase().includes(q)) ||
              p.country.toLowerCase().includes(q)
            );
          })
          .slice(0, 8)
      : [];

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={wrapperRef} className="pointer-events-auto relative w-[min(20rem,calc(100vw-2rem))]">
      <div className="glass-panel flex items-center gap-2 rounded-full px-4 py-2">
        <Search className="size-4 shrink-0 text-muted" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t("map.search_placeholder")}
          className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="shrink-0 text-muted hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && results.length > 0 && (
        <div className="glass-panel absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl py-1 shadow-elevated">
          {results.map((f) => {
            const p = f.properties;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  onSelect(f);
                  setQuery(p.acronym || p.name);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2/60"
              >
                <span className="text-base">{isoToFlag(p.country)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {p.acronym || p.name}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {t(`entityType.${p.type}`)}
                  </p>
                </div>
                <Link
                  to="/entity/$slug"
                  params={{ slug: p.slug }}
                  className="shrink-0 text-xs text-stellar-dim hover:text-stellar"
                  onClick={(e) => e.stopPropagation()}
                >
                  {t("map.view_entity")}
                </Link>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
