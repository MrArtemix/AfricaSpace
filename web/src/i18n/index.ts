/**
 * Internationalisation front (react-i18next). FR par défaut, EN disponible à la
 * démo. Les langues africaines (swahili, haoussa...) viendront en V2.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

export const SUPPORTED_LOCALES = ["fr", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
  },
  lng: localStorage.getItem("locale") ?? "fr",
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

export default i18n;
