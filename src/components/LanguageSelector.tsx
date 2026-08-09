import React from "react";
import { useTranslation, Language } from "../contexts/LanguageContext";
import { Globe, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function LanguageSelector() {
  const { language, setLanguage, t } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const selectLanguage = (lang: Language) => {
    setLanguage(lang);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left z-40" id="language_selector_container">
      <button
        onClick={toggleDropdown}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/60 text-slate-700 hover:text-slate-900 text-xs font-bold transition cursor-pointer"
        id="language_selector_trigger"
      >
        <Globe className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
        <span className="uppercase font-mono">{language}</span>
        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay to close the dropdown when clicking outside */}
            <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-1.5 w-36 rounded-2xl bg-white border border-slate-200/80 shadow-lg py-1.5 z-50 overflow-hidden"
              id="language_selector_dropdown"
            >
              <div className="px-2.5 py-1 text-[9px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100">
                {t("select_lang")}
              </div>
              <button
                onClick={() => selectLanguage("fr")}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-left hover:bg-indigo-50/50 cursor-pointer ${
                  language === "fr" ? "text-indigo-600 bg-indigo-50/30" : "text-slate-700"
                }`}
              >
                <span>🇫🇷 Français</span>
                {language === "fr" && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
              </button>
              <button
                onClick={() => selectLanguage("en")}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-left hover:bg-indigo-50/50 cursor-pointer ${
                  language === "en" ? "text-indigo-600 bg-indigo-50/30" : "text-slate-700"
                }`}
              >
                <span>🇬🇧 English</span>
                {language === "en" && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
              </button>
              <button
                onClick={() => selectLanguage("es")}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-left hover:bg-indigo-50/50 cursor-pointer ${
                  language === "es" ? "text-indigo-600 bg-indigo-50/30" : "text-slate-700"
                }`}
              >
                <span>🇪🇸 Español</span>
                {language === "es" && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
