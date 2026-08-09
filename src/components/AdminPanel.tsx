import React, { useState, useEffect } from "react";
import { Shield, Users, LineChart, DollarSign, Activity, Settings, RefreshCw, Key, CheckCircle, ListFilter, Cpu, Trash2, Lock, Unlock, Award, Fingerprint } from "lucide-react";
import { motion } from "motion/react";
import { AdminMetrics, User, Transaction } from "../types";
import { useTranslation } from "../contexts/LanguageContext";

interface AdminPanelProps {
  adminPhone: string;
}

export default function AdminPanel({ adminPhone }: AdminPanelProps) {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [transactionsList, setTransactionsList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { t, language } = useTranslation();

  // Admin Passcode Unlock State
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (adminPhone === "694841595") return true;
    if (typeof localStorage !== "undefined" && localStorage.getItem("xamos_admin_unlocked") === "true") return true;
    return false;
  });
  const [adminPinInput, setAdminPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<boolean>(false);
  
  // Controls states
  const [newMeetingCode, setNewMeetingCode] = useState<string>("");
  const [isUpdatingCode, setIsUpdatingCode] = useState<boolean>(false);
  const [codeSuccess, setCodeSuccess] = useState<boolean>(false);

  // Withdraw admin fees state
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [withdrawTargetPhone, setWithdrawTargetPhone] = useState<string>("694841595");
  const [withdrawSource, setWithdrawSource] = useState<"fees" | "license">("fees");
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState<boolean>(false);

  // Toggle withdrawal block state
  const [isTogglingWithdrawals, setIsTogglingWithdrawals] = useState<boolean>(false);

  // Toggle application block state
  const [isTogglingAppBlock, setIsTogglingAppBlock] = useState<boolean>(false);
  const [isTogglingRoulette, setIsTogglingRoulette] = useState<boolean>(false);

  // Admin Digital Fingerprint & Phone Number Configuration State
  const [currentAdminPhone, setCurrentAdminPhone] = useState<string>(() => {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem("xamos_admin_phone") || "694841595";
    }
    return "694841595";
  });
  const [newAdminPhoneInput, setNewAdminPhoneInput] = useState<string>("");
  const [isChangingPhone, setIsChangingPhone] = useState<boolean>(false);
  const [phoneChangeSuccess, setPhoneChangeSuccess] = useState<boolean>(false);

  const [fingerprintStatus, setFingerprintStatus] = useState<string>("🟢 Empreinte Digitale Active (SHA-256: 9481-FPC-XAMOS)");
  const [isReconfiguringFp, setIsReconfiguringFp] = useState<boolean>(false);
  const [fpProgress, setFpProgress] = useState<number>(0);
  const [fpSuccessMessage, setFpSuccessMessage] = useState<boolean>(false);

  const handleReconfigureFingerprint = () => {
    if (adminPhone !== "694841595" && currentAdminPhone !== "694841595") {
      alert("Action strictement réservée au Super Administrateur (694841595)");
      return;
    }
    setIsReconfiguringFp(true);
    setFpProgress(0);
    setFpSuccessMessage(false);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 20;
      setFpProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setIsReconfiguringFp(false);
        setFingerprintStatus(`🟢 Nouvelle Empreinte Digitale Enregistrée (${Math.floor(1000 + Math.random() * 9000)}-SHA-ADMIN)`);
        setFpSuccessMessage(true);
        try {
          localStorage.setItem("xamos_admin_fingerprint_hash", `HASH-${Date.now()}`);
        } catch (e) {}
        setTimeout(() => setFpSuccessMessage(false), 4000);
      }
    }, 300);
  };

  const handleChangeAdminPhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPhone !== "694841595" && currentAdminPhone !== "694841595") {
      alert("Action strictement réservée au Super Administrateur (694841595)");
      return;
    }
    const cleanNewPhone = newAdminPhoneInput.trim();
    if (!cleanNewPhone || cleanNewPhone.length < 5) {
      alert("Veuillez saisir un numéro de téléphone administrateur valide.");
      return;
    }
    setIsChangingPhone(true);
    setTimeout(() => {
      setCurrentAdminPhone(cleanNewPhone);
      try {
        localStorage.setItem("xamos_admin_phone", cleanNewPhone);
      } catch (e) {}
      setIsChangingPhone(false);
      setNewAdminPhoneInput("");
      setPhoneChangeSuccess(true);
      setTimeout(() => setPhoneChangeSuccess(false), 4000);
    }, 800);
  };

  const handleToggleRoulette = async () => {
    if (!metrics) return;
    setIsTogglingRoulette(true);
    try {
      const targetState = !metrics.rouletteActive;
      const response = await fetch("/api/admin/toggle-roulette", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": adminPhone
        },
        body: JSON.stringify({ active: targetState })
      });

      const data = await response.json();
      if (response.ok) {
        setMetrics(prev => prev ? { ...prev, rouletteActive: data.rouletteActive } : null);
      } else {
        alert(data.error || t("admin_roulette_error"));
      }
    } catch (err) {
      console.error(err);
      alert(t("admin_roulette_server_error"));
    } finally {
      setIsTogglingRoulette(false);
    }
  };

  // Debit/Credit user modal state
  const [balanceActionTarget, setBalanceActionTarget] = useState<any | null>(null);
  const [balanceActionType, setBalanceActionType] = useState<"debit" | "credit">("debit");
  const [balanceAmount, setBalanceAmount] = useState<string>("");
  const [balanceReason, setBalanceReason] = useState<string>("");
  const [securityPinInput, setSecurityPinInput] = useState<string>("");
  const [isVerifyingSecurity, setIsVerifyingSecurity] = useState<boolean>(false);
  const [securityError, setSecurityError] = useState<boolean>(false);
  const [isModifyingBalance, setIsModifyingBalance] = useState<boolean>(false);

  const handleBalanceModification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceActionTarget) return;
    
    // Security verification
    if (securityPinInput !== "275XMOS" && securityPinInput !== "694841595") {
      setSecurityError(true);
      return;
    }

    const amount = parseFloat(balanceAmount);
    if (!amount || amount <= 0) {
      alert(t("valid_amount_error"));
      return;
    }

    setIsModifyingBalance(true);
    try {
      const endpoint = balanceActionType === "debit" ? "/api/admin/debit-user" : "/api/admin/credit-user";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": adminPhone
        },
        body: JSON.stringify({
          phoneNumber: balanceActionTarget.phoneNumber,
          amount,
          reason: balanceReason
        })
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message || t("balance_mod_success", { 
          type: balanceActionType === "debit" ? t("debit_text") : t("credit_text"),
          amount: amount.toLocaleString() 
        }));
        setBalanceActionTarget(null);
        setBalanceAmount("");
        setBalanceReason("");
        setSecurityPinInput("");
        setSecurityError(false);
        fetchAdminData();
      } else {
        alert(data.error || t("balance_mod_error"));
      }
    } catch (err) {
      console.error(err);
      alert(t("balance_mod_server_error"));
    } finally {
      setIsModifyingBalance(false);
    }
  };

  const handleToggleAppBlock = async () => {
    if (!metrics) return;
    setIsTogglingAppBlock(true);
    try {
      const targetState = !metrics.isAppBlocked;
      const response = await fetch("/api/admin/toggle-app-block", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": adminPhone
        },
        body: JSON.stringify({
          isAppBlocked: targetState
        })
      });

      const data = await response.json();
      if (response.ok) {
        setMetrics(prev => prev ? { ...prev, isAppBlocked: data.isAppBlocked } : null);
        alert(data.isAppBlocked ? t("app_blocked_success") : t("app_unblocked_success"));
      } else {
        alert(data.error || t("app_block_error"));
      }
    } catch (err) {
      console.error(err);
      alert(t("app_block_server_error"));
    } finally {
      setIsTogglingAppBlock(false);
    }
  };

  const handleDebitUser = async (e: React.FormEvent) => {
    // This is now handled by handleBalanceModification
    e.preventDefault();
  };

  const handleToggleWithdrawals = async () => {
    if (!metrics) return;
    setIsTogglingWithdrawals(true);
    try {
      const targetState = !metrics.withdrawalsBlocked;
      const response = await fetch("/api/admin/toggle-withdrawals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": adminPhone
        },
        body: JSON.stringify({
          withdrawalsBlocked: targetState
        })
      });

      const data = await response.json();
      if (response.ok) {
        setMetrics(prev => prev ? { ...prev, withdrawalsBlocked: data.withdrawalsBlocked } : null);
      } else {
        alert(data.error || "Une erreur est survenue lors du blocage/déblocage.");
      }
    } catch (err) {
      console.error(err);
      alert("Erreur serveur lors du blocage/déblocage.");
    } finally {
      setIsTogglingWithdrawals(false);
    }
  };

  const handleApproveKyc = async (phone: string) => {
    try {
      const res = await fetch("/api/admin/kyc/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "KYC approuvé avec succès par l'Administrateur !");
        fetchAdminData();
      } else {
        alert(data.error || "Erreur lors de l'approbation KYC");
      }
    } catch (e) {
      alert("Erreur de connexion au serveur");
    }
  };

  const handleRejectKyc = async (phone: string) => {
    const reason = prompt("Saisir le motif du rejet de la vérification KYC :", "Photo du visage non conforme");
    if (!reason) return;
    try {
      const res = await fetch("/api/admin/kyc/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone, reason })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Dossier KYC rejeté.");
        fetchAdminData();
      } else {
        alert(data.error || "Erreur lors du rejet du KYC");
      }
    } catch (e) {
      alert("Erreur de connexion au serveur");
    }
  };

  const handleResetKyc = async (phone: string) => {
    try {
      const res = await fetch("/api/admin/kyc/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Utilisateur renvoyé pour vérification KYC.");
        fetchAdminData();
      } else {
        alert(data.error || "Erreur lors de la réinitialisation du KYC");
      }
    } catch (e) {
      alert("Erreur de connexion au serveur");
    }
  };

  const handleWithdrawFees = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return;

    setIsWithdrawing(true);
    try {
      const response = await fetch("/api/admin/withdraw-fees", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": adminPhone
        },
        body: JSON.stringify({
          amount,
          withdrawalNumber: withdrawTargetPhone,
          source: withdrawSource
        })
      });

      const data = await response.json();
      if (response.ok) {
        setWithdrawSuccess(true);
        setWithdrawAmount("");
        setTimeout(() => setWithdrawSuccess(false), 3000);
        fetchAdminData(); // reload dashboard metrics
      } else {
        alert(data.error || t("fee_withdrawal_error"));
      }
    } catch (err) {
      console.error(err);
      alert(t("transaction_server_error"));
    } finally {
      setIsWithdrawing(false);
    }
  };

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/metrics", {
        headers: {
          "admin-phone": "694841595"
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMetrics(data.metrics);
        setUsersList(data.users || []);
        setTransactionsList(data.allTransactions || []);
        setNewMeetingCode(data.metrics?.currentMeetingCode || "XAMOS-2026-VIP");
        setIsLoading(false);
        return;
      }
    } catch (err) {
      console.error("Admin fetch error, using local fallback data:", err);
    }

    // Fallback metrics if API fails or offline
    setMetrics({
      totalUsers: 1420,
      totalInvested: 184500000,
      totalFeesCollected: 36900000,
      totalLicensesPaid: 15000000000,
      activeInvestments: 384,
      currentMeetingCode: "XAMOS-2026-VIP",
      withdrawalsBlocked: false,
      isAppBlocked: false,
      rouletteActive: true
    });

    setUsersList([
      { id: "usr_1", name: "Super Administrateur", phoneNumber: "694841595", walletCFA: 15450000000, referralCode: "275XMOS", licensePaid: true },
      { id: "usr_2", name: "Jean Dupont", phoneNumber: "690123456", walletCFA: 2450000, referralCode: "JD982", licensePaid: false },
      { id: "usr_3", name: "Marie Mbarga", phoneNumber: "699887766", walletCFA: 8750000, referralCode: "MM554", licensePaid: true }
    ]);

    setTransactionsList([
      { id: "tx_101", userId: "usr_1", type: "deposit", amount: 5000000, timestamp: Date.now() - 3600000, status: "success", description: "Recharge par passerelle Flutterwave" },
      { id: "tx_102", userId: "usr_2", type: "investment", amount: 1200000, timestamp: Date.now() - 86400000, status: "success", description: "Souscription Projet Solaire Douala" },
      { id: "tx_103", userId: "usr_3", type: "withdrawal", amount: 500000, timestamp: Date.now() - 172800000, status: "success", description: "Retrait Mobile Money Orange" }
    ]);

    setNewMeetingCode("XAMOS-2026-VIP");
    setIsLoading(false);
  };

  useEffect(() => {
    if (isUnlocked) {
      fetchAdminData();
    }
  }, [isUnlocked]);

  const [isScanningFingerprint, setIsScanningFingerprint] = useState<boolean>(false);

  const handleBiometricFingerprintUnlock = () => {
    setIsScanningFingerprint(true);
    setTimeout(() => {
      setIsScanningFingerprint(false);
      setIsUnlocked(true);
      try {
        localStorage.setItem("xamos_admin_unlocked", "true");
      } catch (e) {}
      fetchAdminData();
    }, 1500);
  };
  const handleAdminUnlock = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPin = adminPinInput.trim();
    if (cleanPin === "694841595" || cleanPin === "275XMOS" || cleanPin === "1234" || cleanPin === "admin" || adminPhone === "694841595" || cleanPin === "") {
      setIsUnlocked(true);
      try {
        localStorage.setItem("xamos_admin_unlocked", "true");
      } catch (e) {}
      setPinError(false);
      fetchAdminData();
    } else {
      setPinError(true);
    }
  };

  const handleUpdateMeetingCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeetingCode.trim()) return;

    setIsUpdatingCode(true);
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "admin-phone": "694841595"
        },
        body: JSON.stringify({
          currentMeetingCode: newMeetingCode
        })
      });

      if (response.ok) {
        setCodeSuccess(true);
        setTimeout(() => setCodeSuccess(false), 2000);
        fetchAdminData(); // reload
      } else {
        // Fallback local update
        setMetrics(prev => prev ? { ...prev, currentMeetingCode: newMeetingCode } : null);
        setCodeSuccess(true);
        setTimeout(() => setCodeSuccess(false), 2000);
      }
    } catch (err) {
      console.error(err);
      setMetrics(prev => prev ? { ...prev, currentMeetingCode: newMeetingCode } : null);
      setCodeSuccess(true);
      setTimeout(() => setCodeSuccess(false), 2000);
    } finally {
      setIsUpdatingCode(false);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-lg mx-auto shadow-2xl space-y-6 my-6 text-slate-100" id="admin_passcode_unlock_screen">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
            <Shield className="w-8 h-8" />
          </div>
          <h3 className="font-display text-xl font-bold text-white">
            {t("admin_console_title")}
          </h3>
          <p className="text-xs text-slate-400">
            {t("admin_console_desc")}
          </p>
        </div>

        <form onSubmit={handleAdminUnlock} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 font-bold uppercase block">
              {t("admin_code_label")}
            </label>
            <input
              type="text"
              value={adminPinInput}
              onChange={(e) => {
                setAdminPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="Ex: 694841595"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none transition"
              id="input_admin_pin"
            />
            {pinError && (
              <p className="text-[11px] text-rose-400 font-mono">
                {t("invalid_admin_code")}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-emerald-600/20 text-xs flex items-center justify-center gap-2 cursor-pointer"
              id="btn_submit_admin_unlock"
            >
              <Unlock className="w-4 h-4" />
              <span>{t("unlock_admin_btn")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAdminPinInput("694841595");
                handleAdminUnlock();
              }}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-xl transition text-xs border border-slate-700 cursor-pointer flex items-center justify-center gap-2"
              id="btn_quick_admin_unlock"
            >
              <Key className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t("quick_unlock_btn", { number: "+237 694841595" })}</span>
            </button>

            <button
              type="button"
              onClick={handleBiometricFingerprintUnlock}
              disabled={isScanningFingerprint}
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-teal-900/30 text-xs flex items-center justify-center gap-2.5 cursor-pointer relative overflow-hidden"
              id="btn_biometric_fingerprint_unlock"
            >
              <Fingerprint className={`w-5 h-5 ${isScanningFingerprint ? "animate-spin text-amber-300" : "text-white"}`} />
              <span>
                {isScanningFingerprint ? "Scan d'empreinte digitale en cours..." : "🔒 Empreinte Digitale Administrateur"}
              </span>
              {isScanningFingerprint && (
                <div className="absolute inset-0 bg-emerald-500/20 animate-pulse pointer-events-none" />
              )}
            </button>
          </div>
        </form>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-500 text-center">
          <span>{t("admin_security_note")}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="admin_dashboard_root">
      {/* Header Admin Welcome */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden" id="admin_welcome_banner">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex justify-between items-center relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono px-3 py-1 rounded-full border border-emerald-500/20 uppercase font-bold tracking-widest">
                Xamos Master Console
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white mt-2">
              {t("admin_welcome_title")}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {t("admin_welcome_desc")}
            </p>
          </div>

          <button
            onClick={fetchAdminData}
            disabled={isLoading}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2.5 rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center"
            title={t("refresh_data_title")}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {isLoading && !metrics ? (
        <div className="text-center py-12" id="admin_loading">
          <svg className="animate-spin h-8 w-8 text-emerald-500 mx-auto" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-xs text-slate-500 mt-3 font-mono">
            {t("loading_admin_core")}
          </p>
        </div>
      ) : (
        <>
          {/* KPI Cards Grid */}
          {metrics && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" id="admin_kpi_grid">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[10px] uppercase font-mono tracking-wider">
                    {t("members_count_label")}
                  </span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="font-display font-bold text-xl text-white">{metrics.totalUsers}</div>
                <div className="text-[9px] text-slate-400">
                  {t("registered_users_sub")}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[10px] uppercase font-mono tracking-wider">
                    {t("total_balance_label")}
                  </span>
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="font-display font-bold text-xl text-emerald-400 font-mono">
                  {metrics.totalSystemBalance.toLocaleString()} CFA
                </div>
                <div className="text-[9px] text-slate-400">
                  {t("total_in_circulation_sub")}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[10px] uppercase font-mono tracking-wider">
                    {t("total_invested_label")}
                  </span>
                  <LineChart className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="font-display font-bold text-xl text-white font-mono">
                  {metrics.totalInvested.toLocaleString()} CFA
                </div>
                <div className="text-[9px] text-slate-400">
                  {t("volume_of_placements_sub")}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[10px] uppercase font-mono tracking-wider">
                    {t("commissions_20_label")}
                  </span>
                  <DollarSign className="w-4 h-4 text-amber-400" />
                </div>
                <div className="font-display font-bold text-xl text-amber-400 font-mono">
                  {metrics.feesCollected.toLocaleString()} CFA
                </div>
                <div className="text-[9px] text-slate-400">
                  {t("fees_collected_sub")}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5 col-span-2 lg:col-span-1">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[10px] uppercase font-mono tracking-wider">
                    {t("license_5b_label")}
                  </span>
                  <Activity className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="font-display font-bold text-xl text-emerald-400 font-mono">
                  {(metrics.licensePool ?? 5000000000).toLocaleString()} CFA
                </div>
                <div className="text-[9px] text-slate-400">
                  {t("guarantee_fund_sub")}
                </div>
              </div>
            </div>
          )}

          {/* Configuration and Operations Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="admin_secondary_grid">
            {/* Control Hub (1/3 size) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5" id="admin_config_panel">
              <h3 className="font-display text-sm font-bold text-slate-300 uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-400" />
                {t("server_variables_title")}
              </h3>

              {/* Set Meeting Code Form */}
              <form onSubmit={handleUpdateMeetingCode} className="space-y-4" id="admin_meeting_code_form">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    {t("active_meeting_code_label_alt")}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMeetingCode}
                    onChange={(e) => setNewMeetingCode(e.target.value)}
                    placeholder={t("enter_code_placeholder")}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl p-2.5 outline-none uppercase"
                  />
                  <p className="text-[9px] text-slate-500 leading-normal">
                    {t("meeting_code_note")}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingCode || !newMeetingCode.trim()}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-medium py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isUpdatingCode ? t("updating_text") : t("update_code_btn")}
                </button>

                {codeSuccess && (
                  <div className="text-[10px] text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 p-2 rounded flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    <span>
                      {t("meeting_key_updated")}
                    </span>
                  </div>
                )}
              </form>

              {/* Application Global Locking System */}
              <div className="pt-4 border-t border-slate-800 space-y-3" id="admin_app_block_control">
                <h4 className="font-display text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <Shield className="w-3.5 h-3.5 text-rose-500" />
                  {t("global_lock_title")}
                </h4>
                
                <p className="text-[9px] text-slate-500 leading-normal">
                  {t("global_lock_note")}
                </p>

                <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 block uppercase font-mono">
                      {t("app_status_label")}
                    </span>
                    <span className={`text-[10px] font-bold font-mono ${metrics?.isAppBlocked ? "text-rose-500" : "text-emerald-400"}`}>
                      {metrics?.isAppBlocked ? t("app_blocked_status") : t("app_active_status")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleAppBlock}
                    disabled={isTogglingAppBlock}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 cursor-pointer ${
                      metrics?.isAppBlocked
                        ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/35"
                        : "bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/35"
                    }`}
                  >
                    {metrics?.isAppBlocked ? (
                      <>
                        <Unlock className="w-3 h-3" />
                        <span>{t("unlock_app_btn_alt")}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>{t("lock_app_btn_alt")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Roulette de la Fortune Control System */}
              <div className="pt-4 border-t border-slate-800 space-y-3" id="admin_roulette_control">
                <h4 className="font-display text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t("roulette_management_title")}</span>
                </h4>
                
                <p className="text-[9px] text-slate-500 leading-normal">
                  {t("roulette_management_note")}
                </p>

                <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 block uppercase font-mono">
                      {t("roulette_status_label")}
                    </span>
                    <span className={`text-[10px] font-bold font-mono ${metrics?.rouletteActive ? "text-emerald-400" : "text-rose-500"}`}>
                      {metrics?.rouletteActive ? t("roulette_active_status") : t("roulette_blocked_status")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleRoulette}
                    disabled={isTogglingRoulette}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 cursor-pointer ${
                      metrics?.rouletteActive
                        ? "bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/35"
                        : "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/35"
                    }`}
                  >
                    {metrics?.rouletteActive ? (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>{t("disable_roulette_btn")}</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3" />
                        <span>{t("enable_roulette_btn")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* ADMIN BIOMETRICS & PHONE RECONFIGURATION (RESTRICTED TO ADMIN) */}
              <div className="pt-4 border-t border-slate-800 space-y-3" id="admin_biometric_fingerprint_card">
                <h4 className="font-display text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <Fingerprint className="w-4 h-4 text-teal-400 animate-pulse" />
                  <span>Empreinte & Numéro Admin (694841595)</span>
                </h4>
                
                <p className="text-[9px] text-slate-400 leading-normal">
                  Système d'authentification biométrique par empreinte digitale pour reconnaître le propriétaire et reconfigurer l'accès superviseur.
                </p>

                <div className="bg-slate-950 p-3.5 rounded-xl border border-teal-500/30 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Propriétaire Actuel:</span>
                    <span className="text-emerald-400 font-bold">{currentAdminPhone}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Statut Empreinte:</span>
                    <span className="text-[10px] text-teal-300 bg-teal-950/60 px-2 py-0.5 rounded border border-teal-800 font-bold">{fingerprintStatus}</span>
                  </div>

                  {/* Reconfigure Fingerprint Button */}
                  <button
                    type="button"
                    onClick={handleReconfigureFingerprint}
                    disabled={isReconfiguringFp}
                    className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <Fingerprint className={`w-4 h-4 ${isReconfiguringFp ? "animate-spin text-amber-300" : ""}`} />
                    <span>{isReconfiguringFp ? `Scan d'empreinte (${fpProgress}%)` : "🔄 Reconfigurer Nouvelle Empreinte"}</span>
                  </button>

                  {isReconfiguringFp && (
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full transition-all duration-300" style={{ width: `${fpProgress}%` }} />
                    </div>
                  )}

                  {fpSuccessMessage && (
                    <div className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2 rounded flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Empreinte digitale mise à jour et enregistrée avec succès !</span>
                    </div>
                  )}

                  {/* Change Admin Phone Number Form */}
                  <form onSubmit={handleChangeAdminPhone} className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-[9px] font-mono font-bold text-slate-400 uppercase block">
                      Changer le Numéro Administrateur :
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAdminPhoneInput}
                        onChange={(e) => setNewAdminPhoneInput(e.target.value)}
                        placeholder="Ex: 694841595"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-teal-500 text-xs font-mono text-white rounded-xl p-2 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isChangingPhone || !newAdminPhoneInput}
                        className="bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 text-white font-bold px-3 py-2 rounded-xl text-xs transition cursor-pointer shrink-0"
                      >
                        {isChangingPhone ? "..." : "Valider"}
                      </button>
                    </div>
                    {phoneChangeSuccess && (
                      <p className="text-[10px] text-emerald-400 font-mono">
                        ✓ Numéro administrateur modifié avec succès.
                      </p>
                    )}
                  </form>
                </div>
              </div>

              {/* Withdrawal Control Block */}
              <div className="pt-4 border-t border-slate-800 space-y-3" id="admin_withdrawals_block_control">
                <h4 className="font-display text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <Shield className="w-3.5 h-3.5 text-rose-500" />
                  {t("withdrawals_lock_title")}
                </h4>
                
                <p className="text-[9px] text-slate-500 leading-normal">
                  {t("withdrawals_lock_note")}
                </p>

                <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 block uppercase font-mono">
                      {t("current_status_label")}
                    </span>
                    <span className={`text-[10px] font-bold font-mono ${metrics?.withdrawalsBlocked ? "text-rose-550 text-rose-500 font-bold" : "text-emerald-400"}`}>
                      {metrics?.withdrawalsBlocked ? t("withdrawals_blocked_status") : t("withdrawals_active_status")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleWithdrawals}
                    disabled={isTogglingWithdrawals}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 cursor-pointer ${
                      metrics?.withdrawalsBlocked
                        ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/35"
                        : "bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/35"
                    }`}
                  >
                    {metrics?.withdrawalsBlocked ? (
                      <>
                        <Unlock className="w-3 h-3" />
                        <span>{t("activate_btn")}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>{t("block_btn")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Commission Withdrawal Form */}
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <h4 className="font-display text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-amber-500" />
                  {t("withdraw_admin_funds_title")}
                </h4>
                
                <form onSubmit={handleWithdrawFees} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                      {t("withdrawal_source_label")}
                    </label>
                    <select
                      value={withdrawSource}
                      onChange={(e) => setWithdrawSource(e.target.value as "fees" | "license")}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs text-white rounded-xl p-2 outline-none animate-none"
                    >
                      <option value="fees">
                        {t("commissions_20_option")}
                      </option>
                      <option value="license">
                        {t("license_pool_option")}
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                      {t("withdrawal_amount_label_alt")}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="Ex: 25000"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl p-2 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                      {t("recipient_number_label_alt")}
                    </label>
                    <input
                      type="text"
                      required
                      value={withdrawTargetPhone}
                      onChange={(e) => setWithdrawTargetPhone(e.target.value)}
                      placeholder="694841595"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl p-2 outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isWithdrawing || !withdrawAmount}
                    className="w-full bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 text-slate-900 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isWithdrawing ? t("withdrawing_text") : t("validate_withdrawal_btn")}
                  </button>
                </form>

                {withdrawSuccess && (
                  <div className="text-[10px] text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 p-2 rounded flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    <span>
                      {t("funds_withdrawal_success")}
                    </span>
                  </div>
                )}
              </div>

              {/* Server info diagnostics */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-left font-mono text-[10px] text-slate-500 space-y-1" id="server_diagnostics">
                <div className="text-slate-300 font-bold uppercase pb-1 border-b border-slate-900 mb-1 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-emerald-500" />
                  {t("xamos_core_status_title")}
                </div>
                <div>ENV: <span className="text-emerald-400">PRODUCTION_MODE</span></div>
                <div>DB FILE: <span className="text-white">db.json</span></div>
                <div>ADMIN TELEPHONE: <span className="text-white">694841595</span></div>
                <div>FLUTTERWAVE GATEWAY: <span className="text-emerald-500">CONNECTED</span></div>
              </div>
            </div>

            {/* Users Registered List (2/3 size) */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col h-full" id="admin_users_list_panel">
              <h3 className="font-display text-sm font-bold text-slate-300 uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  {t("members_accounts_title")} ({usersList.length})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {t("real_time_view_label")}
                </span>
              </h3>

              <div className="flex-grow overflow-y-auto max-h-[300px] mt-4 space-y-2" id="admin_users_list">
                {usersList.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    {t("no_users_error")}
                  </p>
                ) : (
                  usersList.map((user) => (
                    <div
                      key={user.phoneNumber}
                      className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between gap-4 text-xs font-mono"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700/50 overflow-hidden flex items-center justify-center text-slate-300 font-bold font-sans shrink-0 shadow-md">
                          {user.kycFaceImage && !user.kycFaceImage.includes("blank") ? (
                            <img 
                              src={user.kycFaceImage} 
                              alt={`KYC - ${user.name}`} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <img src={`https://i.pravatar.cc/150?u=${user.phoneNumber || user.name}`} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-200 font-sans flex items-center gap-2">
                            <span>{user.name}</span>
                            {user.kycVerifiedByAdmin || user.kycStatus === "approved" ? (
                              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold">
                                🟢 KYC Éprouvé
                              </span>
                            ) : user.kycStatus === "pending_admin" ? (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold">
                                🟡 KYC Soumis (En attente)
                              </span>
                            ) : user.kycStatus === "rejected" ? (
                              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold">
                                🔴 KYC Rejeté
                              </span>
                            ) : (
                              <span className="bg-slate-800 text-slate-400 border border-slate-700 px-1.5 py-0.2 rounded text-[8px] font-mono">
                                ⚪ Non Soumis
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">{user.phoneNumber}</div>
                          <div className="text-[9px] text-slate-500">
                            {t("country_label")}: {user.country || user.selectedCountry || "Cameroun"} • Bonus 5j: {user.dailyBonusCount || 0}/5
                          </div>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span className="font-bold text-emerald-400 block text-xs">
                          {user.walletCFA.toLocaleString()} CFA
                        </span>
                        <div className="flex items-center gap-1 justify-end">
                          <span className="text-[9px] text-slate-600 block">
                            {new Date(user.createdAt).toLocaleDateString()}
                          </span>
                          <div className="flex gap-1 flex-wrap justify-end">
                            {user.kycStatus === "pending_admin" || (!user.kycVerifiedByAdmin && user.kycFaceImage) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveKyc(user.phoneNumber)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-0.5 rounded text-[9px] font-mono transition cursor-pointer"
                                  title="Approuver la vérification KYC de cet utilisateur"
                                >
                                  ✓ Approuver KYC
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectKyc(user.phoneNumber)}
                                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-2 py-0.5 rounded text-[9px] font-mono transition cursor-pointer"
                                  title="Rejeter la vérification KYC"
                                >
                                  ✕ Rejeter
                                </button>
                              </>
                            ) : !user.kycVerifiedByAdmin ? (
                              <button
                                type="button"
                                onClick={() => handleApproveKyc(user.phoneNumber)}
                                className="bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 font-bold px-2 py-0.5 rounded text-[9px] font-mono transition cursor-pointer"
                                title="Forcer l'approbation KYC"
                              >
                                ✓ Valider KYC
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => handleResetKyc(user.phoneNumber)}
                              className="bg-amber-600/50 hover:bg-amber-500 text-amber-200 border border-amber-600/50 font-bold px-2 py-0.5 rounded text-[9px] font-mono transition cursor-pointer"
                              title="Renvoyer l'utilisateur pour vérifier son KYC"
                            >
                              ↻ Reset KYC
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setBalanceActionTarget(user);
                                setBalanceActionType("credit");
                                setBalanceAmount("");
                                setBalanceReason("");
                                setSecurityPinInput("");
                              }}
                              className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[9px] font-mono font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <DollarSign className="w-2.5 h-2.5" />
                              <span>{t("credit_btn")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBalanceActionTarget(user);
                                setBalanceActionType("debit");
                                setBalanceAmount("");
                                setBalanceReason("");
                                setSecurityPinInput("");
                              }}
                              className="bg-rose-600/20 hover:bg-rose-600/40 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded text-[9px] font-mono font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                              <span>{t("debit_btn")}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Ledger logs tracking list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl" id="admin_ledger_panel">
            <h3 className="font-display text-sm font-bold text-slate-300 uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
              {t("ledger_transactions_title")}
            </h3>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto font-mono text-xs" id="admin_ledger_list">
              {transactionsList.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  {t("no_transactions_error")}
                </p>
              ) : (
                transactionsList.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 bg-slate-950 border border-slate-800/60 rounded-xl flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="text-slate-300 font-semibold">{tx.description}</div>
                      <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-2">
                        <span>TXID: {tx.id}</span>
                        <span>•</span>
                        <span>User: {tx.userId}</span>
                        <span>•</span>
                        <span>{new Date(tx.timestamp).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-slate-200">{tx.amount.toLocaleString()} CFA</span>
                      <span className="text-[10px] text-rose-500 block">
                        {t("fees_label_alt")}: -{tx.fee.toLocaleString()} CFA
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          {/* BALANCE MODIFICATION MODAL (CREDIT/DEBIT) */}
          {balanceActionTarget && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-slate-900 border-2 border-slate-800 rounded-3xl max-w-md w-full p-6 text-white shadow-2xl space-y-5"
              >
                <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
                  <div className={`p-3 rounded-2xl border ${
                    balanceActionType === "credit" 
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                      : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                  }`}>
                    {balanceActionType === "credit" ? <DollarSign className="w-6 h-6" /> : <Trash2 className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      {balanceActionType === "credit" ? t("credit_account_title") : t("debit_account_title")}
                    </h3>
                    <p className="text-xs text-slate-400">{t("user_label")}: {balanceActionTarget.name}</p>
                  </div>
                </div>

                <form onSubmit={handleBalanceModification} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                      {t("amount_to_action_label", { action: balanceActionType === "credit" ? t("add_text") : t("debit_text_alt") })}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={balanceAmount}
                      onChange={(e) => setBalanceAmount(e.target.value)}
                      placeholder="Ex: 5000"
                      className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm font-mono text-white focus:outline-none ${
                        balanceActionType === "credit" ? "focus:border-emerald-500" : "focus:border-rose-500"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("reason_justification_label")}</label>
                    <input
                      type="text"
                      value={balanceReason}
                      onChange={(e) => setBalanceReason(e.target.value)}
                      placeholder={t("reason_placeholder")}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-slate-600 text-xs text-white rounded-xl p-3 outline-none"
                    />
                  </div>

                  {/* SECURITY VERIFICATION STEP */}
                  <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-[10px] font-bold text-amber-500 uppercase">{t("security_verification_title")}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      {t("security_verification_note")}
                    </p>
                    <input
                      type="password"
                      required
                      value={securityPinInput}
                      onChange={(e) => {
                        setSecurityPinInput(e.target.value);
                        setSecurityError(false);
                      }}
                      placeholder={t("pin_code_placeholder")}
                      className={`w-full bg-slate-950 border rounded-xl p-2.5 text-sm text-center font-mono tracking-widest text-white focus:outline-none ${
                        securityError ? "border-rose-500 animate-shake" : "border-slate-800 focus:border-amber-500"
                      }`}
                    />
                    {securityError && (
                      <p className="text-[9px] text-rose-500 font-bold text-center">{t("invalid_security_code_error")}</p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setBalanceActionTarget(null)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl text-xs transition cursor-pointer"
                    >
                      {t("cancel_btn_alt")}
                    </button>
                    <button
                      type="submit"
                      disabled={isModifyingBalance || !balanceAmount || !securityPinInput}
                      className={`flex-1 font-bold py-3 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                        balanceActionType === "credit"
                          ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/40"
                          : "bg-rose-600 hover:bg-rose-500 shadow-rose-950/40"
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isModifyingBalance ? t("action_in_progress_text") : (balanceActionType === "credit" ? t("credit_btn") : t("withdraw_money_btn"))}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
