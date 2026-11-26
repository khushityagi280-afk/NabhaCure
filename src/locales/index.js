import en from "./en";
import hi from "./hi";
import pa from "./pa";

export const locales = { en, hi, pa };
export const languageNames = { en: "English", hi: "हिन्दी", pa: "ਪੰਜਾਬੀ" };
export const languageCodes = ["en", "hi", "pa"];

// Get a nested value from a dotted path
export function getTranslation(lang, path) {
  const dict = locales[lang] || locales.en;
  return path.split(".").reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : undefined), dict);
}
