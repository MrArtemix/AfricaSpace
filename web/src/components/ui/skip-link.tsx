import { useTranslation } from "react-i18next";

export function SkipLink() {
  const { t } = useTranslation();

  return (
    <a
      href="#main-content"
      className="fixed top-0 left-0 z-[100] -translate-y-full bg-solar px-4 py-2 text-sm font-semibold text-night transition-transform focus:translate-y-0"
    >
      Skip to main content
    </a>
  );
}
