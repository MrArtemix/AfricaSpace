import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/privacy")({ component: PrivacyPage });

function PrivacyPage() {
  const { t } = useTranslation();

  useSeo({
    title: `${t("pages.privacy_title")} — Africa Space`,
    description: t("pages.privacy_intro"),
  });

  const sections = [
    "collect",
    "use",
    "share",
    "cookies",
    "security",
    "rights",
    "dpo",
    "update",
  ] as const;

  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold text-ink">{t("pages.privacy_title")}</h1>
      <p className="mt-4 text-muted">{t("pages.privacy_intro")}</p>

      <div className="mt-8 space-y-8">
        {sections.map((key) => (
          <section key={key}>
            <h2 className="mb-2 text-lg font-semibold text-ink">{t(`pages.privacy_${key}`)}</h2>
            <p className="leading-relaxed text-muted">{t(`pages.privacy_${key}_body`)}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
