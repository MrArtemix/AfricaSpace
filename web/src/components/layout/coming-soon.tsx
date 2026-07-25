import { useTranslation } from "react-i18next";

/** Placeholder de section en cours de construction (remplacé sprint par sprint). */
export function ComingSoon({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-32 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
      <p className="mt-3 text-muted">{t("soon")}</p>
    </div>
  );
}
