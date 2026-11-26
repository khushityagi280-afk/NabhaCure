import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { locales, languageCodes, languageNames } from "../locales";

const LanguageContext = createContext(null);

const STORAGE_KEY = "nabhacure_lang";

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && languageCodes.includes(saved)) return saved;
      const browser = navigator.language?.slice(0, 2);
      if (languageCodes.includes(browser)) return browser;
    }
    return "en";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // t(path, fallback) - returns translation at dotted path
  const t = useCallback(
    (path, fallback) => {
      const dict = locales[lang] || locales.en;
      const value = path.split(".").reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : undefined), dict);
      if (value !== undefined) return value;
      // fallback to english
      const enValue = path.split(".").reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : undefined), locales.en);
      return enValue !== undefined ? enValue : fallback ?? path;
    },
    [lang]
  );

  const changeLanguage = useCallback((code) => {
    if (languageCodes.includes(code)) setLang(code);
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang: changeLanguage, t, languageCodes, languageNames }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
