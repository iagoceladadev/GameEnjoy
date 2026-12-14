import es from "../../messages/es.json";
import en from "../../messages/en.json";

export const SUPPORTED_LOCALES = ["es", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

export type Dictionary = typeof es;

const dictionaries: Record<Locale, Dictionary> = {
  es,
  en,
};

export function isValidLocale(value: string): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function getDictionary(locale: string): Dictionary {
  return isValidLocale(locale) ? dictionaries[locale] : dictionaries[DEFAULT_LOCALE];
}
