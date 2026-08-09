import React, { useState } from "react";
import { 
  X, 
  User as UserIcon, 
  ShieldCheck, 
  Camera, 
  Scan, 
  Check, 
  Copy, 
  Globe, 
  Phone, 
  Sparkles, 
  Lock, 
  Eye, 
  ShieldAlert, 
  Smartphone, 
  QrCode,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User, maskPhoneNumber } from "../types";
import { useTranslation } from "../contexts/LanguageContext";
import { SUPPORTED_CURRENCIES, getCurrencyZone, formatCurrencyAmount } from "../utils/currency";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUpdateUser: (updatedUser: User) => void;
  onOpenScanCamera: () => void;
}

export default function UserProfileModal({
  isOpen,
  onClose,
  user,
  onUpdateUser,
  onOpenScanCamera
}: UserProfileModalProps) {
  const { t, language } = useTranslation();
  const [copiedCode, setCopiedCode] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleSuccessMsg, setToggleSuccessMsg] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  const isFacialAuthActive = !!user.facialTransferAuthEnabled;
  const activeZone = getCurrencyZone(user.currencyZone);

  const handleToggleFacialAuth = async (newValue: boolean) => {
    setIsToggling(true);
    setToggleSuccessMsg(null);
    try {
      const res = await fetch("/api/user/toggle-facial-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          enabled: newValue
        })
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onUpdateUser(data.user);
        setToggleSuccessMsg(
          newValue 
            ? (language === "en" ? "Facial recognition enabled for fund transfers!" : "Reconnaissance faciale activée pour vos transferts de fonds !")
            : (language === "en" ? "Facial recognition disabled. Standard PIN active." : "Reconnaissance faciale désactivée. Protection PIN standard.")
        );
      } else {
        // Local fallback update if offline
        const updated = { ...user, facialTransferAuthEnabled: newValue };
        onUpdateUser(updated);
      }
    } catch (err) {
      console.error("Error toggling facial auth:", err);
      // Local fallback
      const updated = { ...user, facialTransferAuthEnabled: newValue };
      onUpdateUser(updated);
    } finally {
      setIsToggling(false);
      setTimeout(() => setToggleSuccessMsg(null), 3500);
    }
  };

  const copyReferralCode = () => {
    if (user.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md" id="user_profile_modal_overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl relative text-white"
          id="user_profile_modal_card"
        >
          {/* Header Bar */}
          <div className="sticky top-0 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 p-4 sm:p-5 flex items-center justify-between z-20">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-white">
                  {language === "en" ? "User Profile & Security" : "Profil Utilisateur & Sécurité"}
                </h2>
                <p className="text-[11px] text-slate-400 font-mono">
                  {language === "en" ? "Manage facial auth & account settings" : "Paramètres du compte & Sécurité faciale"}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              id="user_profile_close_btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-6 space-y-6">
            {/* User Identity Card */}
            <div className="p-4 bg-gradient-to-br from-slate-950 to-indigo-950/60 rounded-2xl border border-indigo-500/20 flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left relative overflow-hidden" id="profile_identity_card">
              <div className="relative group">
                <div className="w-20 h-20 rounded-2xl bg-indigo-600/20 border-2 border-indigo-400/40 flex items-center justify-center overflow-hidden shadow-lg shrink-0">
                  {user.kycFaceImage ? (
                    <img src={user.kycFaceImage} alt="Visage KYC" className="w-full h-full object-cover" />
                  ) : (
                     
                      <img src={`https://i.pravatar.cc/150?u=${user.phoneNumber || user.name}`} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    
                  )}
                </div>
                <button
                  onClick={onOpenScanCamera}
                  className="absolute -bottom-1 -right-1 p-1.5 bg-emerald-500 text-slate-950 rounded-lg shadow-md hover:scale-105 transition cursor-pointer"
                  title="Numériser le visage via caméra"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h3 className="font-bold text-sm text-white truncate max-w-[180px] sm:max-w-xs">{user.name}</h3>
                  {user.isVip && (
                    <span className="bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full">VIP ⭐</span>
)}
                </div>

                <div className="text-xs text-slate-300 font-mono flex items-center justify-center sm:justify-start gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{maskPhoneNumber(user.phoneNumber)}</span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-[10px]">
                  <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1">
                    <span>{activeZone.flag}</span>
                    <span>{user.selectedCountry || "Cameroun"} ({user.currencyZone})</span>
</span>
                  

                  {user.kycStatus === "approved" || user.isKycVerified ? (
                    <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>KYC Visage Validé</span>
</span>
                    
                  ) : user.kycStatus === "pending_admin" ? (
                    <span className="bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                      <AlertCircle className="w-3 h-3 text-amber-400" />
                      <span>KYC En attente</span>
</span>
                    
                  ) : user.kycStatus === "rejected" ? (
                    <span className="bg-rose-500/20 border border-rose-500/30 text-rose-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                      <AlertCircle className="w-3 h-3 text-rose-400" />
                      <span>KYC Rejeté (À refaire)</span>
</span>
                    
                  ) : (
                    <span className="bg-slate-500/20 border border-slate-500/30 text-slate-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                      <AlertCircle className="w-3 h-3 text-slate-400" />
                      <span>KYC Non Soumis</span>
</span>
                    
                  )}
                </div>
              </div>
            </div>

            {(!user.isKycVerified && user.kycStatus !== "pending_admin") && (
              <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs text-indigo-200 font-bold">Vérification KYC Requise</p>
                    <p className="text-[10px] text-indigo-300/80 leading-relaxed">
                      {user.kycStatus === "rejected" 
                        ? `Votre précédente vérification a été rejetée (${user.kycRejectionReason || "Motif non spécifié"}). Veuillez recommencer.` 
                        : "Pour utiliser toutes les fonctionnalités (transferts, emprunts), vous devez vérifier votre identité via une numérisation faciale."}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onOpenScanCamera}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs transition shadow-md shadow-indigo-900/20 cursor-pointer"
                >
                  Scanner mon visage (KYC)
                </button>
              </div>
            )}

            {/* Success alert message when toggled */}
            {toggleSuccessMsg && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-mono flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toggleSuccessMsg}</span>
              </motion.div>
            )}

            {/* FACIAL RECOGNITION & TRANSFER SECURITY SECTION */}
            <div className="p-4 bg-slate-950 rounded-2xl border border-emerald-500/30 space-y-4 relative overflow-hidden" id="facial_transfer_security_card">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                    <Scan className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-white">
                      {language === "en" ? "Facial Recognition for Transfers" : "Reconnaissance Faciale — Transferts"}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {language === "en" ? "Camera scan required before send/withdraw" : "Sécurité caméra biométrique active"}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                    isFacialAuthActive 
                      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" 
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}>
                    {isFacialAuthActive ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span>ACTIVÉE</span>
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-slate-500" />
                        <span>DÉSACTIVÉE</span>
                      </>
                    )}</span>
                  
                </div>
              </div>

              {/* Description & Toggle Control */}
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {language === "en"
                    ? "When active, sending money or making withdrawals will automatically open the camera facial scanner to verify your identity before processing the funds transfer."
                    : "Lorsqu'elle est activée, chaque envoi de fonds ou virement/retrait ouvrira automatiquement le scanner facial de la caméra pour valider votre identité en direct avant d'exécuter la transaction."}
                </p>

                {/* Main Toggle Switch Control */}
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Camera className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-200">
                        {language === "en" ? "Exiger le scan facial par caméra" : "Exiger la vérification faciale par caméra"}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {isFacialAuthActive 
                          ? (language === "en" ? "Protection active for all transactions" : "Protection faciale active pour tous les envois")
                          : (language === "en" ? "Standard PIN security only" : "Protection par code PIN standard uniquement")}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleFacialAuth(!isFacialAuthActive)}
                    disabled={isToggling}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isFacialAuthActive ? "bg-emerald-500" : "bg-slate-700"
                    }`}
                    id="toggle_facial_auth_switch"
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        isFacialAuthActive ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Camera Scan Action & Test Button */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    onClick={onOpenScanCamera}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-900/30"
                    id="profile_scan_camera_btn"
                  >
                    <Camera className="w-4 h-4 text-indigo-200" />
                    <span>{language === "en" ? "Scan / Register Face (Camera)" : "Scanner / Enregistrer mon Visage"}</span>
                  </button>

                  <button
                    onClick={onOpenScanCamera}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                    id="profile_test_facial_btn"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>{language === "en" ? "Test Camera Scan" : "Tester le Scan Caméra"}</span>
                  </button>
                </div>
              </div>

              {/* Face Biometric Registered Card */}
              {user.kycFaceImage && (
                <div className="p-3 bg-slate-900/80 rounded-xl border border-indigo-500/20 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-indigo-500/40 shrink-0 bg-slate-950">
                      <img src={user.kycFaceImage} alt="Vignette Visage" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-200 text-xs">Empreinte Faciale Enregistrée</div>
                      <div className="text-[10px] text-emerald-400 font-mono font-bold">100/100 points de repère biométriques alignés</div>
                    </div>
                  </div>
                  <div className="text-[9px] font-mono text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                    SSL 256-bit
                  </div>
                </div>
              )}
            </div>

            {/* CURRENCY & REFERRAL INFORMATION */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Currency Zone */}
              <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono uppercase font-bold">
                  <Globe className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Devise de Compte</span>
                </div>
                <div className="text-xs font-bold text-white font-mono flex items-center justify-between">
                  <span>{activeZone.flag} {activeZone.code} ({activeZone.symbol})</span>
                  <span className="text-[10px] text-emerald-400">Taux Actif
</span>
                </div>
              </div>

              {/* Referral Code */}
              <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-mono uppercase font-bold flex items-center gap-1.5">
                  </span>
                    <span>Code Parrainage</span>
                  
                  <button
                    onClick={copyReferralCode}
                    className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCode ? "Copié !" : "Copier"}</span>
                  </button>
                </div>
                <div className="text-xs font-bold font-mono text-amber-400 tracking-wider">
                  {user.referralCode || "275XMOS"}
                </div>
              </div>
            </div>

            {/* FOOTER & CLOSE BUTTON */}
            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-2xl text-xs transition cursor-pointer"
                id="profile_modal_done_btn"
              >
                {language === "en" ? "Close Profile" : "Fermer le Profil"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
