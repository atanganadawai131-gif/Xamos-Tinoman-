import React from "react";
import { X, Shield, Lock, FileText, CheckCircle2, ShieldCheck, Database, Key } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PrivacyPolicyModal({ isOpen, onClose }: PrivacyPolicyModalProps) {
  const { t, language } = useTranslation();
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto" id="privacy_modal_overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden my-auto"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-950 border-b border-slate-800 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/20 border border-rose-500/30 rounded-2xl text-rose-400">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-widest bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                  Document Officiel De Sécurité
                </span>
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                  Politique de Confidentialité & Protection des Données
                </h2>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700 leading-relaxed font-sans bg-slate-50/50">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-bold text-emerald-900">Protection SSL 256 bits & Données Chiffrées</h4>
                <p className="text-[11px] text-emerald-800">
                  Xamos Tinoman s'engage solennellement à préserver la sécurité de vos capitaux, de vos identifiants biométriques et de vos historiques financiers.
                </p>
              </div>
            </div>

            <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600" />
                1. Collecte et Utilisation des Données
              </h3>
              <p>
                Les informations collectées (numéro de téléphone, nom, données de cadrage facial KYC, historiques de dépôts et de retraits) sont utilisées uniquement pour exécuter vos contrats de placements, vérifier votre identité et effectuer vos virements Mobile Money.
              </p>
            </div>

            <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Key className="w-4 h-4 text-indigo-600" />
                2. Non-Divulgation & Accès Restreint
              </h3>
              <p>
                Aucune donnée personnelle n'est transmise, vendue ou louée à des tiers. La console d'administration master est protégée par signature cryptographique et biométrique, et réservée exclusivement aux administrateurs habilités.
              </p>
            </div>

            <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-600" />
                3. Passerelle de Paiement Flutterwave & Mobile Money
              </h3>
              <p>
                Vos recharges et retraits sont acheminés à travers des canaux chiffrés côté serveur. Les clés de signature sont masquées et protégées par des jetons SSL dynamiques.
              </p>
            </div>

            <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                4. Droits de l'Utilisateur & Suppression de Compte
              </h3>
              <p>
                Conformément aux réglementations sur la protection des données, vous pouvez à tout moment demander l'exportation ou la suppression intégrale de vos informations de nos bases de données via le support d'assistance.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              J'ai compris
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
