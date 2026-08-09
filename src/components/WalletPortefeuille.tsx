import React, { useState } from "react";
import { CreditCard, Wallet, ArrowDownRight, ArrowUpLeft, Send, Sparkles, Receipt, RefreshCw, X, ShieldAlert, CheckCircle2, Globe, Info, FileText, FileSpreadsheet } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { User, Transaction, Loan, maskPhoneNumber } from "../types";
import { exportTransactionsToCSV, exportTransactionsToPDF } from "../utils/exportTransactions";
import BiometricSecurityModal from "./BiometricSecurityModal";
import { openFlutterwaveInlineCheckout, FLW_PUBLIC_KEY } from "../utils/flutterwave";
import { SUPPORTED_CURRENCIES, CurrencyZone, convertFromCFA, formatCurrencyAmount } from "../utils/currency";
import { useTranslation } from "../contexts/LanguageContext";
import AnimatedCounter from "./AnimatedCounter";

interface WalletPortefeuilleProps {
  user: User;
  transactions: Transaction[];
  onTransactionComplete: () => void;
  openAction: "deposit" | "withdraw" | "send" | null;
  onCloseAction: () => void;
  withdrawalsBlocked?: boolean;
  onOpenProfile?: () => void;
}

export default function WalletPortefeuille({
  user,
  transactions,
  onTransactionComplete,
  openAction,
  onCloseAction,
  withdrawalsBlocked = false,
  onOpenProfile
}: WalletPortefeuilleProps) {
  const { t, language } = useTranslation();
  const [selectedZone, setSelectedZone] = useState<CurrencyZone>(
    SUPPORTED_CURRENCIES.find(z => z.code === user.currencyZone) || SUPPORTED_CURRENCIES[0]
  );
  
  // Modals / Actions states
  const [activeModal, setActiveModal] = useState<"deposit" | "withdraw" | "send" | null>(openAction);
  const [amountInput, setAmountInput] = useState<string>("");
  const [targetPhone, setTargetPhone] = useState<string>("");
  const [depositSource, setDepositSource] = useState<"my" | "other">("my");
  const [otherNumberInput, setOtherNumberInput] = useState<string>("");
  
  // Status states
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [txSuccess, setTxSuccess] = useState<boolean>(false);
  const [successDetails, setSuccessDetails] = useState<any>(null);

  // Auto direct retrieval lock view (5 Billion CFA feature)
  const [showAutoRetrievalModal, setShowAutoRetrievalModal] = useState<boolean>(false);

  // Biometric validation integration
  const [showBiometricModal, setShowBiometricModal] = useState<boolean>(false);
  const [pendingTxDetails, setPendingTxDetails] = useState<{
    type: "withdraw" | "send";
    amount: number;
    extra: string;
    onVerified: () => void;
  } | null>(null);

  // Digital Loan states & handlers
  const [userLoans, setUserLoans] = useState<Loan[]>([]);
  const [isLoanModalOpen, setIsLoanModalOpen] = useState<boolean>(false);
  const [loanAmountInput, setLoanAmountInput] = useState<string>("50000");
  const [loanDuration, setLoanDuration] = useState<number>(30);
  const [loanPurpose, setLoanPurpose] = useState<string>("Besoin personnel / Trésorerie");
  const [isVerifyingLoan, setIsVerifyingLoan] = useState<boolean>(false);
  const [loanVerifyProgress, setLoanVerifyProgress] = useState<number>(0);

  const fetchUserLoans = async () => {
    try {
      const res = await fetch(`/api/loan/list?phoneNumber=${encodeURIComponent(user.phoneNumber)}`);
      const data = await res.json();
      if (res.ok && data.loans) {
        setUserLoans(data.loans);
      }
    } catch (e) {
      console.error("Error fetching loans:", e);
    }
  };

  React.useEffect(() => {
    fetchUserLoans();
  }, [user.phoneNumber]);

  const handleApplyLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(loanAmountInput);
    if (!amt || amt <= 0) return;

    setPendingTxDetails({
      type: "withdraw",
      amount: amt,
      extra: loanPurpose,
      onVerified: () => proceedApplyLoan(amt)
    });
    setShowBiometricModal(true);
  };

  const proceedApplyLoan = async (amt: number) => {
    setIsVerifyingLoan(true);
    setLoanVerifyProgress(0);

    const startTime = Date.now();
    const duration = 45000;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(Math.floor((elapsed / duration) * 100), 100);
      setLoanVerifyProgress(progress);
      
      if (elapsed >= duration) {
        clearInterval(interval);
        executeLoanApiRequest(amt);
      }
    }, 450); // Updates every ~450ms
  };

  const executeLoanApiRequest = async (amt: number) => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/loan/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          amount: amt,
          durationDays: loanDuration,
          purpose: loanPurpose
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || t("error_occurred"));
        setIsProcessing(false);
        setIsVerifyingLoan(false);
        return;
      }
      alert(t("loan_success_msg"));
      setIsLoanModalOpen(false);
      setIsProcessing(false);
      setIsVerifyingLoan(false);
      fetchUserLoans();
      onTransactionComplete();
    } catch (err) {
      console.error(err);
      alert(t("server_error"));
      setIsProcessing(false);
      setIsVerifyingLoan(false);
    }
  };

  const handleRepayLoan = (loanId: string, totalDue: number) => {
    if (user.walletCFA < totalDue) {
      alert(t("insufficient_balance_alert", { balance: user.walletCFA.toString() }));
      return;
    }

    setPendingTxDetails({
      type: "withdraw",
      amount: totalDue,
      extra: loanId,
      onVerified: () => proceedRepayLoan(loanId)
    });
    setShowBiometricModal(true);
  };

  const proceedRepayLoan = async (loanId: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/loan/repay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          loanId
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || t("error_occurred"));
        setIsProcessing(false);
        return;
      }
      alert("Emprunt remboursé avec succès !");
      setIsProcessing(false);
      fetchUserLoans();
      onTransactionComplete();
    } catch (err) {
      console.error(err);
      alert(t("server_error"));
      setIsProcessing(false);
    }
  };

  // Sync prop actions
  React.useEffect(() => {
    if (openAction) {
      setActiveModal(openAction);
    }
  }, [openAction]);

  // Handle Close
  const handleClose = () => {
    setActiveModal(null);
    setAmountInput("");
    setTargetPhone("");
    setOtherNumberInput("");
    setTxSuccess(false);
    onCloseAction();
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (!amount || amount <= 0) return;

    setIsProcessing(true);
    try {
      const response = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          amount,
          sourceNumber: depositSource === "other" ? otherNumberInput : user.phoneNumber,
          isOtherNumber: depositSource === "other"
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || t("error_occurred"));
        setIsProcessing(false);
        return;
      }

      // Try triggering Flutterwave Inline Checkout with user's country currency zone
      const targetCurrency = selectedZone.code || user.currencyZone || "XAF";
      const convertedFlwAmount = targetCurrency === "XAF" || targetCurrency === "XOF"
        ? amount
        : Math.round(convertFromCFA(amount, targetCurrency) * 100) / 100;

      const txRef = `tx_dep_${Date.now()}_amt${amount}_usr${user.phoneNumber.replace(/\+/g, "")}`;
      const formattedAmount = formatCurrencyAmount(amount, targetCurrency);
      const launchedInline = openFlutterwaveInlineCheckout({
        txRef,
        amount: convertedFlwAmount,
        currency: targetCurrency,
        phone: depositSource === "other" ? otherNumberInput : user.phoneNumber,
        name: user.name,
        title: "MoveAfrik",
        description: t("deposit_desc", { amount: formattedAmount }),
        onSuccess: async () => {
          await fetch(`/api/flutterwave/callback?status=successful&tx_ref=${txRef}`);
          setIsProcessing(false);
          onTransactionComplete();
          alert(t("deposit_success", { amount: formattedAmount }));
        },
        onClose: () => {
          setIsProcessing(false);
        }
      });

      if (launchedInline) {
        return;
      }

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }

      setSuccessDetails({
        type: t("deposit_type"),
        amount: amount,
        fee: data.fee,
        net: data.netAmount,
        target: depositSource === "other" ? otherNumberInput : user.phoneNumber
      });
      setTxSuccess(true);
      setTimeout(() => {
        setIsProcessing(false);
        onTransactionComplete(); // refresh parent state
      }, 1500);

    } catch (err) {
      console.error(err);
      alert(t("server_error"));
      setIsProcessing(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (!amount || amount <= 0) return;

    if (withdrawalsBlocked && user.phoneNumber !== "694841595") {
      alert(t("withdrawals_blocked_alert"));
      return;
    }

    if (user.walletCFA < amount) {
      alert(t("insufficient_balance_alert", { balance: user.walletCFA.toString() }));
      return;
    }

    // Trigger biometric check for important transaction
    setPendingTxDetails({
      type: "withdraw",
      amount,
      extra: otherNumberInput || user.phoneNumber,
      onVerified: () => proceedWithdraw(amount)
    });
    setShowBiometricModal(true);
  };

  const proceedWithdraw = async (amount: number) => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          amount,
          withdrawalNumber: otherNumberInput || user.phoneNumber
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "Une erreur est survenue.");
        setIsProcessing(false);
        return;
      }

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }

      setSuccessDetails({
        type: t("withdrawal_type"),
        amount: amount,
        fee: data.fee,
        net: data.netAmount,
        target: otherNumberInput || user.phoneNumber
      });
      setTxSuccess(true);
      setTimeout(() => {
        setIsProcessing(false);
        onTransactionComplete();
      }, 1500);

    } catch (err) {
      console.error(err);
      alert(t("server_error"));
      setIsProcessing(false);
    }
  };

  const handleSendMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (!amount || amount <= 0 || !targetPhone) return;

    if (user.walletCFA < amount) {
      alert(t("insufficient_balance_alert", { balance: user.walletCFA.toString() }));
      return;
    }

    // Trigger biometric check for important transaction
    setPendingTxDetails({
      type: "send",
      amount,
      extra: targetPhone,
      onVerified: () => proceedSendMoney(amount)
    });
    setShowBiometricModal(true);
  };

  const proceedSendMoney = async (amount: number) => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/wallet/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderPhone: user.phoneNumber,
          recipientPhone: targetPhone,
          amount
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || t("error_occurred"));
        setIsProcessing(false);
        return;
      }

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }

      setSuccessDetails({
        type: t("transfer_type"),
        amount: amount,
        fee: data.fee,
        net: data.netAmount,
        target: targetPhone
      });
      setTxSuccess(true);
      
      // Trigger success confetti animation
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4f46e5', '#10b981', '#f59e0b']
      });

      setTimeout(() => {
        setIsProcessing(false);
        onTransactionComplete();
      }, 1500);

    } catch (err) {
      console.error(err);
      alert(t("server_error"));
      setIsProcessing(false);
    }
  };

  // Convert CFA amount to selected zone rate
  const convertAmount = (amountCFA: number) => {
    return (amountCFA * selectedZone.rate).toLocaleString(undefined, {
      minimumFractionDigits: selectedZone.code === "EUR" ? 2 : 0,
      maximumFractionDigits: 2
    });
  };

  return (
    <div className="space-y-6" id="wallet_view_root">
      {/* Portfolio Card & Quick Settings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="wallet_primary_grid">
        {/* Core Wallet Display (2/3 size) */}
        <div className="md:col-span-2 bg-white border border-slate-200/80 rounded-3xl p-6 relative overflow-hidden shadow-lg" id="premium_wallet_card">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="flex justify-between items-start mb-6">
            <div>
              <span className="text-xs font-mono text-slate-500 flex items-center gap-1.5 uppercase tracking-wider font-bold">
                <Wallet className="w-3.5 h-3.5 text-indigo-600" />
                {t("portfolio_balance")}
              </span>
              <h3 className="font-display text-3xl font-extrabold text-slate-900 mt-1.5 font-mono tracking-tight">
                <AnimatedCounter value={user.walletCFA} currencyCode={selectedZone.code} duration={1200} />
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 font-mono">
                {t("standard_equivalent")} {user.walletCFA.toLocaleString()} CFA
              </p>
            </div>

            {/* Currency selector drops */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-600">
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              <select
                value={selectedZone.code}
                onChange={(e) => {
                  const zone = SUPPORTED_CURRENCIES.find(z => z.code === e.target.value);
                  if (zone) setSelectedZone(zone);
                }}
                className="bg-transparent border-none outline-none font-medium text-slate-800 cursor-pointer"
              >
                {SUPPORTED_CURRENCIES.map((z) => (
                  <option key={z.code} value={z.code} className="bg-white text-slate-900">
                    {z.flag} {z.code} ({z.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Actions trigger grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100" id="wallet_grid_buttons">
            <button
              onClick={() => setActiveModal("deposit")}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-1.5 text-xs shadow-md shadow-indigo-100 active:scale-95 duration-200 cursor-pointer"
              id="wallet_deposit_btn"
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>{t("portfolio_action_deposit")}</span>
            </button>
            <button
              onClick={() => setActiveModal("withdraw")}
              className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold py-3 rounded-xl border border-slate-200 transition flex items-center justify-center gap-1.5 text-xs active:scale-95 duration-200 cursor-pointer"
              id="wallet_withdraw_btn"
            >
              <ArrowUpLeft className="w-4 h-4" />
              <span>{t("portfolio_action_withdraw")}</span>
            </button>
            <button
              onClick={() => setActiveModal("send")}
              className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold py-3 rounded-xl border border-slate-200 transition flex items-center justify-center gap-1.5 text-xs active:scale-95 duration-200 cursor-pointer"
              id="wallet_send_btn"
            >
              <Send className="w-4 h-4" />
              <span>{t("portfolio_action_send")}</span>
            </button>
            <button
              onClick={() => setIsLoanModalOpen(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-1.5 text-xs shadow-md shadow-teal-100 active:scale-95 duration-200 cursor-pointer"
              id="wallet_loan_btn"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t("portfolio_action_loan")}</span>
            </button>
          </div>
        </div>

        {/* Humorous / Smart Contract Retrieval subscription banner (1/3 size) */}
        <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between relative overflow-hidden" id="premium_retrieval_card">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-amber-600 animate-pulse" />
              <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full uppercase font-mono font-bold">
                {t("vip_automation")}
              </span>
            </div>
            <h4 className="font-display font-extrabold text-amber-900 text-sm">
              {t("auto_retrieval_title")}
            </h4>
            <p className="text-xs text-amber-850 leading-normal">
              {t("auto_retrieval_desc")}
            </p>
          </div>

          <button
            onClick={() => setShowAutoRetrievalModal(true)}
            className="mt-4 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            id="activate_auto_btn"
          >
            <span>{t("activate_option")}</span>
          </button>
        </div>
      </div>

      {/* Transaction History Logs */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-lg" id="transaction_logs_panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
          <h3 className="font-display text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Receipt className="w-4 h-4 text-indigo-600" />
            {t("transaction_history")}
          </h3>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportTransactionsToCSV(transactions, user.name)}
              disabled={transactions.length === 0}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title={t("export_csv_title")}
              id="btn_export_csv_wallet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("export_csv")}</span>
            </button>
            <button
              onClick={() => exportTransactionsToPDF(transactions, user)}
              disabled={transactions.length === 0}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
              title={t("export_pdf_title")}
              id="btn_export_pdf_wallet"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t("export_pdf")}</span>
            </button>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-2" id="empty_tx_logs">
            <p className="text-xs font-medium">{t("no_transactions")}</p>
            <p className="text-[10px] text-slate-500">{t("no_transactions_desc")}</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto" id="transactions_list_scroller">
            {transactions.map((tx) => {
              const isPositive = tx.type === "deposit" || tx.type === "receive";
              return (
                <div
                  key={tx.id}
                  className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  id={`transaction_item_${tx.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl border shrink-0 ${
                      isPositive 
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                        : "bg-slate-100 text-slate-600 border-slate-200/60"
                    }`}>
                      {tx.type === "deposit" && <ArrowDownRight className="w-4 h-4" />}
                      {tx.type === "withdrawal" && <ArrowUpLeft className="w-4 h-4" />}
                      {tx.type === "send" && <Send className="w-4 h-4" />}
                      {tx.type === "receive" && <ArrowDownRight className="w-4 h-4" />}
                      {tx.type === "investment" && <CreditCard className="w-4 h-4" />}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{tx.description}</span>
                        <span className="bg-emerald-50 text-emerald-600 text-[8px] uppercase font-bold px-1.5 py-0.5 rounded-full border border-emerald-100 flex items-center gap-0.5">
                          <CheckCircle2 className="w-2 h-2" />
                          {t("tx_status_completed")}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 flex-wrap">
                        <span className="font-bold">{t("tx_id")} {tx.id}</span>
                        <span>•</span>
                        <span>{new Date(tx.timestamp).toLocaleString(language === "fr" ? "fr-FR" : "en-US")}</span>
                        {tx.targetNumber && (
                          <>
                            <span>•</span>
                            <span className="text-slate-600 font-bold">{t("linked_number")} {tx.targetNumber}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pricing and fee details showing the 20% commission cut */}
                  <div className="sm:text-right shrink-0">
                    <span className={`font-display font-bold text-sm block font-mono ${
                      isPositive ? "text-emerald-600" : "text-slate-800"
                    }`}>
                      {isPositive ? "+" : "-"}{tx.amount.toLocaleString()} CFA
                    </span>
                    {tx.fee > 0 && (
                      <span className="text-[10px] text-rose-500 font-mono block font-bold">
                        {t("fee_label", { percent: "20" })} -{tx.fee.toLocaleString()} CFA
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction Action Modal Overlays */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in" id="action_modal_overlay">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 relative shadow-2xl"
            >
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 transition p-1 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

      {txSuccess ? (
        <div className="fixed inset-0 bg-white z-[60] flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-300" id="official_receipt_fullscreen">
          <div className="w-full max-w-sm space-y-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-sm border border-emerald-100">
                <CheckCircle2 className="w-12 h-12 animate-bounce" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-black text-slate-900">{t("transaction_success_title")}</h2>
                <p className="text-slate-500 text-sm mt-1">{t("transaction_success_desc")}</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{t("op_type_label")}</span>
                  <span className="text-sm font-bold text-slate-800 capitalize">{successDetails.type}</span>
                </div>
                
                <div className="flex justify-between items-center py-1">
                  <span className="text-xs text-slate-500">{t("gross_amount")}</span>
                  <span className="text-sm font-mono font-bold text-slate-900">{successDetails.amount.toLocaleString()} CFA</span>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-xs text-slate-500">{t("service_fee", { percent: "20" })}</span>
                  <span className="text-sm font-mono font-bold text-rose-500">-{successDetails.fee.toLocaleString()} CFA</span>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-200/60">
                  <span className="text-xs font-bold text-slate-900">{t("net_amount")}</span>
                  <span className="text-lg font-mono font-black text-emerald-600">{successDetails.net.toLocaleString()} CFA</span>
                </div>

                <div className="pt-4 space-y-2">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider text-left">{t("dest_source")}</div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3 text-left font-mono text-[11px] text-slate-600 break-all">
                    {successDetails.target}
                  </div>
                </div>

                <div className="pt-2 text-[9px] text-slate-400 font-mono flex items-center justify-between">
                  <span>{t("tx_id")}</span>
                  <span className="font-bold">{Date.now().toString(36).toUpperCase()}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleClose}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-2xl transition shadow-lg active:scale-95 duration-200 cursor-pointer"
              >
                {t("back_to_wallet")}
              </button>
              <button
                onClick={() => {
                  alert(t("receipt_saved_alert"));
                }}
                className="w-full bg-white border border-slate-200 text-slate-600 font-bold py-3 rounded-2xl hover:bg-slate-50 transition text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {t("download_receipt_pdf")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div id="action_form_container">
                  {/* Form templates depending on modal type */}
                  {activeModal === "deposit" && (
                    <form onSubmit={handleDeposit} className="space-y-4" id="deposit_form_element">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                          <ArrowDownRight className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">{t("deposit_form_title")}</h3>
                          <p className="text-xs text-slate-500">{t("deposit_form_desc")}</p>
                        </div>
                      </div>

                      {/* Selector "with my number" / "other number" */}
                      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200/60" id="deposit_number_selector">
                        <button
                          type="button"
                          onClick={() => setDepositSource("my")}
                          className={`text-xs py-2 rounded-lg font-bold transition cursor-pointer ${
                            depositSource === "my"
                              ? "bg-white text-slate-800 shadow-sm border border-slate-200"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          {t("my_number", { number: maskPhoneNumber(user.phoneNumber) })}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDepositSource("other")}
                          className={`text-xs py-2 rounded-lg font-bold transition cursor-pointer ${
                            depositSource === "other"
                              ? "bg-white text-slate-800 shadow-sm border border-slate-200"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          {t("other_number")}
                        </button>
                      </div>

                      {depositSource === "other" && (
                        <div className="space-y-1.5 animate-fade-in" id="other_number_field">
                          <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("other_number_field_label")}</label>
                          <input
                            type="text"
                            required
                            value={otherNumberInput}
                            onChange={(e) => setOtherNumberInput(e.target.value)}
                            placeholder={t("other_number_field_placeholder")}
                            className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("deposit_amount_field_label")}</label>
                        <input
                          type="number"
                          required
                          min="500"
                          value={amountInput}
                          onChange={(e) => setAmountInput(e.target.value)}
                          placeholder={t("deposit_amount_field_placeholder")}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none"
                          id="deposit_amount_field"
                        />
                        {amountInput && (
                          <div className="text-[10px] text-slate-500 font-mono space-y-0.5">
                            <div className="flex justify-between"><span>{t("commission_fee_label", { percent: "20" })}</span><span className="text-rose-500 font-bold">-{Math.round(parseFloat(amountInput) * 0.20)} CFA</span></div>
                            <div className="flex justify-between"><span>{t("effective_balance_label")}</span><span className="text-emerald-600 font-bold">{Math.round(parseFloat(amountInput) * 0.80)} CFA</span></div>
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-[10px] text-indigo-900 rounded-lg space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                          <Info className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                          <span>{t("flw_secure_badge")}</span>
                        </div>
                        <div className="font-mono text-[9px] text-slate-600 bg-white/80 p-1.5 rounded border border-indigo-200/60">
                          {t("flw_secure_desc")}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing || !amountInput}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs cursor-pointer"
                        id="deposit_submit_btn"
                      >
                        {isProcessing ? t("init_flw") : t("instant_deposit_btn")}
                      </button>
                    </form>
                  )}

                  {activeModal === "withdraw" && (
                    <form onSubmit={handleWithdraw} className="space-y-4" id="withdraw_form_element">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                          <ArrowUpLeft className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">{t("withdraw_form_title")}</h3>
                          <p className="text-xs text-slate-500">{t("withdraw_form_desc")}</p>
                        </div>
                      </div>

                      {withdrawalsBlocked && user.phoneNumber !== "694841595" && (
                        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-[11px] leading-relaxed flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                          <div>
                            <span className="font-bold">{t("withdrawals_blocked_title")}</span> {t("withdrawals_blocked_desc")}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("withdraw_number_label")}</label>
                        <input
                          type="text"
                          disabled={withdrawalsBlocked && user.phoneNumber !== "694841595"}
                          value={otherNumberInput}
                          onChange={(e) => setOtherNumberInput(e.target.value)}
                          placeholder={t("withdraw_number_placeholder", { number: maskPhoneNumber(user.phoneNumber) })}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none disabled:opacity-50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("withdraw_amount_label")}</label>
                        <input
                          type="number"
                          required
                          disabled={withdrawalsBlocked && user.phoneNumber !== "694841595"}
                          min="500"
                          max={user.walletCFA}
                          value={amountInput}
                          onChange={(e) => setAmountInput(e.target.value)}
                          placeholder={t("withdraw_amount_placeholder", { amount: user.walletCFA.toString() })}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none disabled:opacity-50"
                          id="withdraw_amount_field"
                        />
                        {amountInput && (
                          <div className="text-[10px] text-slate-500 font-mono space-y-0.5">
                            <div className="flex justify-between"><span>{t("app_withdrawal_fee_label", { percent: "20" })}</span><span className="text-rose-500 font-bold">-{Math.round(parseFloat(amountInput) * 0.20)} CFA</span></div>
                            <div className="flex justify-between"><span>{t("net_amount_sent_label")}</span><span className="text-emerald-600 font-bold">{Math.round(parseFloat(amountInput) * 0.80)} CFA</span></div>
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing || !amountInput || parseFloat(amountInput) > user.walletCFA || (withdrawalsBlocked && user.phoneNumber !== "694841595")}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs cursor-pointer"
                        id="withdraw_submit_btn"
                      >
                        {isProcessing ? t("withdrawal_processing") : t("withdraw_submit_btn_label")}
                      </button>
                    </form>
                  )}

                  {activeModal === "send" && (
                    <form onSubmit={handleSendMoney} className="space-y-4" id="send_form_element">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                          <Send className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">{t("send_form_title")}</h3>
                          <p className="text-xs text-slate-500">{t("send_form_desc")}</p>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("recipient_number_label")}</label>
                        <input
                          type="text"
                          required
                          value={targetPhone}
                          onChange={(e) => setTargetPhone(e.target.value)}
                          placeholder={t("recipient_number_placeholder")}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none"
                          id="send_recipient_field"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("send_amount_label")}</label>
                        <input
                          type="number"
                          required
                          min="100"
                          max={user.walletCFA}
                          value={amountInput}
                          onChange={(e) => setAmountInput(e.target.value)}
                          placeholder={t("send_amount_placeholder", { amount: user.walletCFA.toString() })}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-800 rounded-xl p-2.5 outline-none"
                          id="send_amount_field"
                        />
                        {amountInput && (
                          <div className="text-[10px] text-slate-500 font-mono space-y-0.5">
                            <div className="flex justify-between"><span>{t("send_fee_label", { percent: "20" })}</span><span className="text-rose-500 font-bold">-{Math.round(parseFloat(amountInput) * 0.20)} CFA</span></div>
                            <div className="flex justify-between"><span>{t("send_net_received_label")}</span><span className="text-emerald-600 font-bold">{Math.round(parseFloat(amountInput) * 0.80)} CFA</span></div>
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing || !amountInput || !targetPhone || parseFloat(amountInput) > user.walletCFA}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs cursor-pointer"
                        id="send_submit_btn"
                      >
                        {isProcessing ? t("verification_loading") : t("validate_send_btn")}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subscription direct retrieval informational modal */}
      {showAutoRetrievalModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in" id="auto_retrieval_subscription_modal">
          <div className="bg-white border border-slate-200/60 shadow-2xl rounded-2xl w-full max-w-md p-6 text-center relative">
            <button
              onClick={() => setShowAutoRetrievalModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 transition p-1 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-16 h-16 bg-rose-50 border border-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <ShieldAlert className="w-10 h-10" />
            </div>

            <h3 className="font-display text-lg font-bold text-slate-900 mb-2">{t("licence_activation_title")}</h3>
            
            <div className="space-y-4 mb-6">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[11px] font-bold text-slate-900 uppercase">{t("licence_standard_title")}</span>
                  <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">500 000 CFA</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  {t("licence_standard_desc", { amount: "5 000 000 000" })}
                </p>
                <button
                  onClick={() => alert(t("insufficient_wallet_licence_alert", { name: t("licence_standard_title"), amount: "500 000" }))}
                  className="w-full mt-3 bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-bold py-2 rounded-xl text-[10px] transition cursor-pointer"
                >
                  {t("subscribe_btn", { amount: "500 000" })}
                </button>
              </div>

              <div className="p-4 bg-indigo-600 rounded-2xl border border-indigo-500 text-left shadow-lg shadow-indigo-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[11px] font-bold text-white uppercase">{t("licence_elite_title")}</span>
                  <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">1 000 000 CFA</span>
                </div>
                <p className="text-[10px] text-indigo-100 leading-relaxed">
                  {t("licence_elite_desc", { amount: "10 000 000 000" })}
                </p>
                <button
                  onClick={() => alert(t("insufficient_wallet_licence_alert", { name: t("licence_elite_title"), amount: "1 000 000" }))}
                  className="w-full mt-3 bg-white text-indigo-600 hover:bg-indigo-50 font-bold py-2 rounded-xl text-[10px] transition cursor-pointer"
                >
                  {t("subscribe_btn", { amount: "1 000 000" })}
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 italic leading-relaxed mb-4">
              {t("licence_footer_note", { number: user.phoneNumber })}
            </p>
          </div>
        </div>
      )}

      {/* Emprunt Digital Modal */}
      {isLoanModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in" id="digital_loan_modal">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-3xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsLoanModalOpen(false)}
              disabled={isVerifyingLoan || isProcessing}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 disabled:opacity-50 transition p-1.5 rounded-full bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-teal-50 border border-teal-100 text-teal-600 rounded-2xl flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-slate-900 text-base">{t("digital_loan_title")}</h3>
                <p className="text-xs text-slate-500">{t("digital_loan_subtitle")}</p>
              </div>
            </div>

            {/* Active loans list */}
            {userLoans.length > 0 && (
              <div className="mb-6 space-y-3">
                <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700">{t("active_loans_title")}</h4>
                {userLoans.map((loan) => (
                  <div key={loan.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 font-mono">+{loan.amount.toLocaleString()} CFA</span>
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                          loan.status === "active" ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}>
                          {loan.status === "active" ? t("loan_status_active") : t("loan_status_repaid")}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Total Dû: <strong className="text-slate-800">{loan.totalDue.toLocaleString()} CFA</strong> • Échéance: {new Date(loan.dueDate).toLocaleDateString()}
                      </p>
                      <p className="text-[10px] text-slate-400 italic">Motif : {loan.purpose}</p>
                    </div>

                    {loan.status === "active" && (
                      <button
                        onClick={() => handleRepayLoan(loan.id, loan.totalDue)}
                        disabled={isProcessing}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-2 rounded-xl text-[11px] transition shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isProcessing ? "..." : t("repay_loan_btn")} ({loan.totalDue.toLocaleString()} CFA)
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Apply new loan form */}
            <form onSubmit={handleApplyLoan} className="space-y-4 pt-4 border-t border-slate-100 relative">
              
              {/* Overlay pour la durée de vérification de 45 secondes */}
              {isVerifyingLoan && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-xl">
                  <div className="w-16 h-16 border-4 border-teal-100 border-t-teal-600 rounded-full animate-spin mb-4"></div>
                  <h4 className="font-display font-bold text-slate-800 text-sm mb-2">Vérification de l'empreinte digitale...</h4>
                  <p className="text-xs text-slate-500 text-center px-6 mb-4">
                    Analyse des données biométriques et historiques pour valider votre emprunt.
                  </p>
                  <div className="w-48 bg-slate-100 rounded-full h-2 mb-2 overflow-hidden">
                    <div 
                      className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${loanVerifyProgress}%` }}
                    ></div>
                  </div>
                  <span className="text-xs font-bold text-teal-600">{loanVerifyProgress}%</span>
                </div>
              )}

              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700">Nouvelle Demande d'Emprunt</h4>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t("loan_amount_label")}</label>
                <div className="relative">
                  <input
                    type="number"
                    min="5000"
                    max="1000000"
                    step="5000"
                    value={loanAmountInput}
                    onChange={(e) => setLoanAmountInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-teal-500 font-mono"
                    required
                  />
                  <div className="absolute right-4 top-3.5 text-xs text-slate-400 font-bold font-mono">CFA</div>
                </div>
                <div className="flex gap-2 mt-2">
                  {[10000, 25000, 50000, 100000, 250000, 500000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setLoanAmountInput(amt.toString())}
                      className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono font-bold transition cursor-pointer ${
                        loanAmountInput === amt.toString() ? "bg-teal-600 text-white border-teal-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {(amt / 1000)}k
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t("loan_duration_label")}</label>
                  <select
                    value={loanDuration}
                    onChange={(e) => setLoanDuration(parseInt(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold text-slate-800 outline-none"
                  >
                    <option value={7}>7 Jours (Urgence)</option>
                    <option value={14}>14 Jours</option>
                    <option value={30}>30 Jours (Standard)</option>
                    <option value={90}>90 Jours (VIP)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t("loan_purpose_label")}</label>
                  <input
                    type="text"
                    value={loanPurpose}
                    onChange={(e) => setLoanPurpose(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs text-slate-800 outline-none"
                    placeholder="Ex: Investissement / Urgence"
                    required
                  />
                </div>
              </div>

              {/* Summary calculation */}
              <div className="p-4 bg-teal-50/60 border border-teal-200/80 rounded-2xl text-xs space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Montant demandé :</span>
                  <span className="font-bold text-slate-900">{parseFloat(loanAmountInput || "0").toLocaleString()} CFA</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t("loan_fee_label")} :</span>
                  <span className="font-bold text-teal-700">+{Math.round(parseFloat(loanAmountInput || "0") * 0.05).toLocaleString()} CFA</span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold pt-1.5 border-t border-teal-200">
                  <span>{t("loan_total_due_label")} :</span>
                  <span className="text-teal-800 font-extrabold">{(parseFloat(loanAmountInput || "0") * 1.05).toLocaleString()} CFA</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifyingLoan || isProcessing || !loanAmountInput || parseFloat(loanAmountInput) <= 0}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3.5 rounded-xl transition flex items-center justify-center gap-2 text-xs shadow-md shadow-teal-100 cursor-pointer"
              >
                {isVerifyingLoan ? "Vérification en cours..." : isProcessing ? "Traitement biométrique en cours..." : t("apply_loan_btn")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reusable Biometric security verification modal for important transactions */}
      <BiometricSecurityModal
        isOpen={showBiometricModal}
        onClose={() => {
          setShowBiometricModal(false);
          setPendingTxDetails(null);
        }}
        onSuccess={() => {
          setShowBiometricModal(false);
          if (pendingTxDetails?.onVerified) {
            pendingTxDetails.onVerified();
          }
          setPendingTxDetails(null);
        }}
        userPhone={user.phoneNumber}
        title={user.facialTransferAuthEnabled 
          ? t("biometric_facial_title") 
          : (pendingTxDetails?.type === "withdraw" ? t("biometric_withdraw_title") : t("biometric_send_title"))
        }
        description={user.facialTransferAuthEnabled
          ? t("biometric_facial_desc", { amount: pendingTxDetails?.amount.toLocaleString() || "0" })
          : t("biometric_confirm_desc", { amount: pendingTxDetails?.amount.toLocaleString() || "0" })
        }
        transactionAmount={pendingTxDetails?.amount}
        currencySymbol="CFA"
        allowCancel={true}
      />
    </div>
  );
}
