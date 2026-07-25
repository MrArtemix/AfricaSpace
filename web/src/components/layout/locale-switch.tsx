import { useTranslation } from "react-i18next";
import { SUPPORTED_LOCALES } from "~/i18n";
import { cn } from "~/lib/utils";

const LOCALE_FLAGS: Record<string, string> = {
  fr: "🇫🇷",
  en: "🇬🇧",
};

/** Bascule FR / EN avec pastille orbitale. */
export function LocaleSwitch() {
  const { i18n } = useTranslation();
  const current = i18n.resolvedLanguage ?? "fr";
  const index = Math.max(0, SUPPORTED_LOCALES.indexOf(current as "fr" | "en"));

  const set = (loc: string) => {
    i18n.changeLanguage(loc);
    localStorage.setItem("locale", loc);
  };

  return (
    <div className="locale-switch relative flex items-center rounded-lg border border-border/70 bg-surface/40 p-0.5 text-xs">
      <span
        aria-hidden
        className="locale-switch-pill pointer-events-none absolute top-0.5 bottom-0.5 rounded-md"
        style={{
          width: `calc((100% - 4px) / ${SUPPORTED_LOCALES.length})`,
          transform: `translateX(calc(${index} * 100%))`,
        }}
      />
      {SUPPORTED_LOCALES.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => set(loc)}
          className={cn(
            "relative z-10 min-w-[2rem] rounded-md px-2 py-1 uppercase transition-colors",
            current === loc ? "text-ink" : "text-muted hover:text-ink",
          )}
          aria-label={loc === "fr" ? "Français" : "English"}
          title={loc === "fr" ? "Français" : "English"}
        >
          <span className="text-lg leading-none">{LOCALE_FLAGS[loc] ?? loc}</span>
        </button>
      ))}
    </div>
  );
}
