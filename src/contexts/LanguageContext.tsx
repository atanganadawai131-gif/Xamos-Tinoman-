import React, { createContext, useContext, useState } from "react";
import fr from "../locales/fr.json";
import en from "../locales/en.json";

export type Language = "fr" | "en" | "es";

const dictionaries: Record<Language, Record<string, string>> = {
  fr: fr as Record<string, string>,
  en: en as Record<string, string>,
  es: {} as Record<string, string>, // Initially empty, will be filled by dynamic translation
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, variables?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dynamicCache, setDynamicCache] = useState<Record<string, string>>({});
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("xamos_lang");
    return (saved === "fr" || saved === "en" || saved === "es") ? (saved as Language) : "fr";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("xamos_lang", lang);
  };

  const translateDynamically = async (text: string, lang: string, key: string) => {
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, targetLang: lang }),
      });
      const data = await response.json();
      if (data.translatedText) {
        setDynamicCache(prev => ({ ...prev, [`${lang}_${key}`]: data.translatedText }));
      }
    } catch (e) {
      console.error("Dynamic Translation Error:", e);
    }
  };

  const t = (key: string, variables?: Record<string, string | number>): string => {
    const cacheKey = `${language}_${key}`;
    if (dynamicCache[cacheKey]) {
      let text = dynamicCache[cacheKey];
      if (variables) {
        Object.entries(variables).forEach(([k, v]) => {
          text = text.replace(new RegExp(`{${k}}`, "g"), String(v));
        });
      }
      return text;
    }

    const dict = dictionaries[language] || dictionaries["fr"];
    let text = dict[key] || dictionaries["en"][key] || dictionaries["fr"][key];

    if (!text) {
      text = key.replace(/_/g, " ");
      // If language is not the default (fr) and we have no translation, try to translate it
      if (language !== "fr") {
        translateDynamically(text, language, key);
      }
    }

    if (variables) {
      Object.entries(variables).forEach(([k, v]) => {
        text = text.replace(new RegExp(`{${k}}`, "g"), String(v));
      });
    }

    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return context;
};
