import React, { useState } from "react";
import { Coins, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SUPPORTED_CURRENCIES, getCurrencyZone } from "../utils/currency";

interface CurrencySelectorProps {
  currentCurrencyCode: string;
  onSelectCurrency: (code: string) => void;
  className?: string;
}

export default function CurrencySelector({
  currentCurrencyCode,
  onSelectCurrency,
  className = ""
}: CurrencySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activeZone = getCurrencyZone(currentCurrencyCode);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleSelect = (code: string) => {
    onSelectCurrency(code);
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left z-40 ${className}`} id="currency_selector_container">
      <button
        type="button"
        onClick={toggleDropdown}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/60 text-slate-700 hover:text-slate-900 text-xs font-bold transition cursor-pointer"
        id="currency_selector_trigger"
        title="Changer de devise pour paiements Flutterwave"
      >
        <span className="text-sm shrink-0">{activeZone.flag}</span>
        <span className="font-mono text-[11px] uppercase">{activeZone.code}</span>
        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white border border-slate-200/80 shadow-xl py-1.5 z-50 overflow-hidden max-h-72 overflow-y-auto"
              id="currency_selector_dropdown"
            >
              <div className="px-3 py-1.5 text-[9px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 flex items-center justify-between">
                <span>Devise Flutterwave</span>
                <Coins className="w-3 h-3 text-amber-500" />
              </div>

              {SUPPORTED_CURRENCIES.map((zone) => {
                const isSelected = zone.code === activeZone.code;
                return (
                  <button
                    key={zone.code}
                    type="button"
                    onClick={() => handleSelect(zone.code)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-indigo-50/50 cursor-pointer transition ${
                      isSelected ? "text-indigo-600 bg-indigo-50/40 font-bold" : "text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{zone.flag}</span>
                      <div>
                        <div className="font-mono font-bold leading-tight flex items-center gap-1">
                          <span>{zone.code}</span>
                          <span className="text-[10px] text-slate-400">({zone.symbol})</span>
                        </div>
                        <div className="text-[9px] text-slate-400 truncate max-w-[130px]">{zone.name}</div>
                      </div>
                    </div>
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
