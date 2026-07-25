import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const STORAGE_KEY = "africaspace_cookie_consent";

export function CookieConsent() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEY);
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem(STORAGE_KEY, "accepted");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 md:p-6">
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-4 shadow-elevated md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted">
            {t("cookies.message")}
          </p>
          <button
            type="button"
            onClick={accept}
            className="shrink-0 rounded-xl bg-stellar px-4 py-2 text-sm font-semibold text-void transition-colors hover:bg-stellar-dim"
          >
            {t("cookies.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
