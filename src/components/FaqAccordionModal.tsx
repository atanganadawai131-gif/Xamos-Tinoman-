import React, { useState } from "react";
import { X, Search, ChevronDown, ChevronUp, HelpCircle, Shield, Wallet, TrendingUp, Gift, Lock, Calculator, CheckCircle2, ArrowUpRight, PhoneCall, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: "retrait" | "investissement" | "confidentialite" | "bonus";
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq_1",
    question: "Comment effectuer un retrait vers Orange Money ou MTN Mobile Money ?",
    answer: "Rendez-vous dans la rubrique 'Portefeuille', sélectionnez l'option 'Demander un Retrait', choisissez votre opérateur (MTN Mobile Money, Orange Money ou Express Union), saisissez votre numéro et le montant souhaité. Les retraits sont traités automatiquement sous 5 à 30 minutes via la passerelle chiffrée Xamos.",
    category: "retrait"
  },
  {
    id: "faq_2",
    question: "Quel est le délai de traitement et le montant minimum de retrait ?",
    answer: "Le montant minimum de retrait est de 1 000 FCFA. Les demandes sont validées 24h/24 et 7j/7. En cas de vérification de sécurité de votre compte (KYC), le premier retrait peut nécessiter une validation de quelques heures.",
    category: "retrait"
  },
  {
    id: "faq_3",
    question: "Comment fonctionnent les contrats de placement et le versement des dividendes ?",
    answer: "Chaque produit d'investissement génère un pourcentage de gain fixe crédité chaque 24 heures directement dans votre solde. Par exemple, un placement de 100 000 FCFA avec un taux de 10% vous rapporte 10 000 FCFA par jour. Vous pouvez retirer vos gains quotidiens à tout moment.",
    category: "investissement"
  },
  {
    id: "faq_4",
    question: "Mon capital investi est-il garanti à 100% ?",
    answer: "Oui, la totalité des investissements souscrits sur Xamos Tinoman est couverte par le fonds de réserve de garantie Xamos LTD et assurée par nos partenaires agréés de la zone CEMAC/UEMOA.",
    category: "investissement"
  },
  {
    id: "faq_5",
    question: "Comment sont protégées mes données personnelles et mes transactions (Confidentialité) ?",
    answer: "Vos données personnelles et coordonnées bancaires sont chiffrées selon les normes SSL/TLS 256 bits. Xamos applique une politique stricte de confidentialité de niveau bancaire : vos informations ne sont jamais revendues ni partagées avec des tiers. De plus, l'accès à la console d'administration est strictement restreint.",
    category: "confidentialite"
  },
  {
    id: "faq_6",
    question: "À quoi sert la vérification biométrique KYC du visage ?",
    answer: "La vérification biométrique KYC permet de lier votre compte de manière unique à votre identité physique pour prévenir les usurpations d'identité et protéger vos fonds en cas de perte de téléphone.",
    category: "confidentialite"
  },
  {
    id: "faq_7",
    question: "Comment utiliser les codes bonus de réunion et parrainer des amis ?",
    answer: "Allez dans la rubrique 'Bonus & Parrainages QR', saisissez le code bonus annoncé lors des réunions VIP de 20h00 pour créditer immédiatement votre solde. Pour parrainer, partagez votre lien ou votre QR code d'invitation : vous toucherez jusqu'à +15% de commission sur chaque souscription de vos filleuls.",
    category: "bonus"
  },
  {
    id: "faq_8",
    question: "Comment participer à la Roulette de la Fortune VIP ?",
    answer: "Rendez-vous dans la section 'Roulette VIP'. Chaque dépôt ou tranche d'investissement vous accorde des jetons de tirage. Vous pouvez gagner jusqu'à 1 000 000 FCFA en cash, des smartphones iPhone 15 Pro, ou des bonus de placement instantanés.",
    category: "bonus"
  }
];

interface FaqAccordionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTab?: (tabIdx: number) => void;
}

export default function FaqAccordionModal({
  isOpen,
  onClose,
  onNavigateToTab
}: FaqAccordionModalProps) {
  const { language } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [openAccordionIds, setOpenAccordionIds] = useState<Record<string, boolean>>({
    faq_1: true,
    faq_3: true
  });

  // Profit Simulator State inside FAQ
  const [calcAmount, setCalcAmount] = useState<number>(50000);
  const [calcDays, setCalcDays] = useState<number>(30);
  const [calcDailyPercent, setCalcDailyPercent] = useState<number>(10);

  const toggleAccordion = (id: string) => {
    setOpenAccordionIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const matchesSearch =
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeCategory === "all") return true;
    return item.category === activeCategory;
  });

  // Calculate simulated return
  const calculatedDailyReturn = (calcAmount * calcDailyPercent) / 100;
  const calculatedTotalReturn = calculatedDailyReturn * calcDays;
  const calculatedTotalCapitalPlusReturn = calcAmount + calculatedTotalReturn;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto" id="faq_modal_overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white border border-slate-200/90 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/20 border border-indigo-500/30 rounded-2xl text-indigo-400">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                  Centre d'Aide & FAQ Officiel
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                  Questions Fréquentes & Sécurité
                </h2>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content Scrollable Area */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-grow bg-slate-50/50">
            
            {/* SEARCH & CATEGORY FILTER */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une question (ex: retrait, délai, % gain, sécurité...)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* Category buttons */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-medium no-scrollbar">
                {[
                  { id: "all", label: "Toutes les questions", icon: HelpCircle },
                  { id: "retrait", label: "💳 Retraits & Solde", icon: Wallet },
                  { id: "investissement", label: "📈 Investissements", icon: TrendingUp },
                  { id: "confidentialite", label: "🔒 Sécurité & Confidentialité", icon: Lock },
                  { id: "bonus", label: "🎁 Bonus & Roulette", icon: Gift },
                ].map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-xl font-mono text-xs transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                        activeCategory === cat.id
                          ? "bg-slate-900 text-white font-bold shadow-md"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ACCORDION FAQ SECTION */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider px-1">
                {filteredFaqs.length} Question(s) Disponible(s)
              </h3>

              {filteredFaqs.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-xs">
                  Aucun résultat ne correspond à votre recherche.
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isOpen = !!openAccordionIds[faq.id];
                  return (
                    <div
                      key={faq.id}
                      className={`bg-white border rounded-2xl overflow-hidden transition-all duration-200 shadow-sm ${
                        isOpen ? "border-indigo-300 ring-1 ring-indigo-500/20" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <button
                        onClick={() => toggleAccordion(faq.id)}
                        className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer font-bold text-slate-900 text-sm bg-white hover:bg-slate-50/80 transition"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            faq.category === "retrait" ? "bg-emerald-500" :
                            faq.category === "investissement" ? "bg-indigo-500" :
                            faq.category === "confidentialite" ? "bg-rose-500" : "bg-amber-500"
                          }`} />
                          <span>{faq.question}</span>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5 text-indigo-600 shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                        )}
                      </button>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-4 sm:px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3 bg-slate-50/50"
                          >
                            <p>{faq.answer}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </div>

            {/* INTEGRATED PROFIT SIMULATOR / CALCULATOR */}
            <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 text-white space-y-4 shadow-xl">
              <div className="flex items-center gap-3 pb-3 border-b border-indigo-500/20">
                <div className="p-2.5 bg-indigo-500/20 rounded-2xl text-indigo-400 border border-indigo-500/30">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-base text-white">
                    Simulateur de Gains & Rendement Instantané
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    Calculez vos dividendes prévisionnels avant de souscrire.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Input 1: Capital */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Capital Placé (FCFA)
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(Math.max(1000, Number(e.target.value)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Input 2: Daily Rate */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Taux Journalier (%)
                  </label>
                  <select
                    value={calcDailyPercent}
                    onChange={(e) => setCalcDailyPercent(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value={5}>5% / jour (Mini Pack)</option>
                    <option value={8}>8% / jour (Standard)</option>
                    <option value={10}>10% / jour (Pro Pack)</option>
                    <option value={15}>15% / jour (VIP Gold)</option>
                    <option value={25}>25% / jour (Master Ultra)</option>
                  </select>
                </div>

                {/* Input 3: Duration */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Durée du Contrat (Jours)
                  </label>
                  <select
                    value={calcDays}
                    onChange={(e) => setCalcDays(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value={7}>7 Jours</option>
                    <option value={15}>15 Jours</option>
                    <option value={30}>30 Jours</option>
                    <option value={60}>60 Jours</option>
                  </select>
                </div>
              </div>

              {/* Simulation Result Box */}
              <div className="bg-slate-950/80 border border-indigo-500/40 p-4 rounded-2xl grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div>
                  <span className="text-[9px] text-slate-400 uppercase block">Gain Quotidien:</span>
                  <span className="text-emerald-400 font-extrabold text-sm sm:text-base">
                    +{calculatedDailyReturn.toLocaleString()} FCFA/j
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 uppercase block">Total Benefices ({calcDays}j):</span>
                  <span className="text-indigo-300 font-extrabold text-sm sm:text-base">
                    +{calculatedTotalReturn.toLocaleString()} FCFA
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[9px] text-slate-400 uppercase block">Total Capital + Gains:</span>
                  <span className="text-amber-400 font-extrabold text-sm sm:text-base">
                    {calculatedTotalCapitalPlusReturn.toLocaleString()} FCFA
                  </span>
                </div>
              </div>

              {/* CTA button to invest */}
              {onNavigateToTab && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToTab(1); // Investment market
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>Activer ce placement sur le Marché</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* DIRECT WHATSAPP SUPPORT CTA */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Vous avez d'autres questions ?</h4>
                  <p className="text-[11px] text-slate-500">Contactez l'assistance WhatsApp 24h/24.</p>
                </div>
              </div>
              <a
                href="https://wa.me/237655957555"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer shrink-0"
              >
                <span>Chater sur WhatsApp</span>
              </a>
            </div>

          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Fermer la FAQ
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
