import React, { useState, useEffect } from "react";
import { Gift, Sparkles, CheckCircle2, Clock, Lock, Award, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { User } from "../types";

interface DailyRewardProps {
  user: User;
  onClaimSuccess: () => void;
}

export default function DailyReward({ user, onClaimSuccess }: DailyRewardProps) {
  const [isClaiming, setIsClaiming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [canClaim, setCanClaim] = useState(false);
  const [cooldown, setCooldown] = useState("");

  const claimsCount = Math.min(5, user.dailyBonusCount || 0);
  const isCompleted5Days = claimsCount >= 5;

  useEffect(() => {
    checkClaimStatus();
    const interval = setInterval(checkClaimStatus, 1000);
    return () => clearInterval(interval);
  }, [user]);

  const checkClaimStatus = () => {
    if (isCompleted5Days) {
      setCanClaim(false);
      setCooldown("Programme 5 Jours Terminé (5/5)");
      return;
    }

    if (!user.lastDailyRewardClaim) {
      setCanClaim(true);
      return;
    }

    const now = new Date();
    const lastClaim = new Date(user.lastDailyRewardClaim);
    
    if (now.toDateString() !== lastClaim.toDateString()) {
      setCanClaim(true);
    } else {
      setCanClaim(false);
      // Calculate time until tomorrow (midnight)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      const diff = tomorrow.getTime() - now.getTime();
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setCooldown(`${hours}h ${mins}m ${secs}s`);
    }
  };

  const handleClaim = async () => {
    if (!canClaim || isClaiming || isCompleted5Days) return;
    setIsClaiming(true);

    try {
      const res = await fetch("/api/user/daily-reward", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: user.phoneNumber })
      });

      const data = await res.json();
      if (res.ok) {
        const dayNum = data.dailyBonusCount || (claimsCount + 1);
        setMessage(`Bonus du Jour ${dayNum}/5 Réclamé (+${data.rewardAmount} CFA) !`);
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 }
        });
        onClaimSuccess();
      } else {
        setMessage(data.error || "Erreur lors de la réclamation");
      }
    } catch (err) {
      setMessage("Erreur de connexion serveur");
    } finally {
      setIsClaiming(false);
    }
  };

  const days = [1, 2, 3, 4, 5];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden space-y-5" id="daily_reward_widget">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative z-10 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-400 rounded-2xl border border-amber-500/30">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-lg text-white">Bonus Quotidien Exclusif</h3>
                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                  5 Jours Max (1/Jour)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                1 seule fois par jour pendant 5 jours uniquement (+100 CFA par jour).
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Progression</span>
            <span className="font-display font-bold text-amber-400 text-lg">{claimsCount} / 5 Jours</span>
          </div>
        </div>

        {/* 5-Day Visual Progress Track */}
        <div className="grid grid-cols-5 gap-2 pt-2">
          {days.map((day) => {
            const isDone = claimsCount >= day;
            const isCurrent = !isDone && (claimsCount === day - 1) && canClaim;
            const isPendingToday = !isDone && (claimsCount === day - 1) && !canClaim;

            return (
              <div
                key={day}
                className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 text-center transition ${
                  isDone
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                    : isCurrent
                    ? "bg-amber-500/20 border-amber-500 animate-pulse text-amber-300"
                    : isPendingToday
                    ? "bg-slate-950 border-amber-500/30 text-amber-400"
                    : "bg-slate-950 border-slate-800 text-slate-600"
                }`}
              >
                <div className="text-[10px] font-mono font-bold uppercase">
                  Jour {day}
                </div>

                {isDone ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : isCurrent ? (
                  <Sparkles className="w-5 h-5 text-amber-400" />
                ) : isPendingToday ? (
                  <Clock className="w-5 h-5 text-amber-500/70" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-700" />
                )}

                <span className="text-[10px] font-mono font-bold">
                  {isDone ? "Reçu" : "+100 CFA"}
                </span>
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {message && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3.5 flex items-center gap-3 text-emerald-400 text-xs font-semibold"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pt-1">
          {isCompleted5Days ? (
            <div className="p-4 bg-gradient-to-r from-emerald-950 to-slate-900 border border-emerald-500/30 rounded-2xl text-center space-y-1">
              <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-sm">
                <Award className="w-5 h-5" />
                <span>Programme 5 Jours de Bonus Terminé (5/5 Réclamés) !</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Vous avez accumulé l'intégralité du bonus de bienvenue quotidien de 5 jours.
              </p>
            </div>
          ) : canClaim ? (
            <button
              onClick={handleClaim}
              disabled={isClaiming}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold rounded-2xl shadow-lg shadow-amber-900/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer text-sm"
              id="btn_claim_daily_bonus"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isClaiming ? "Réclamation..." : `Réclamer le Bonus du Jour ${claimsCount + 1}/5 (+100 CFA)`}</span>
            </button>
          ) : (
            <div className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-mono">
              <div className="flex items-center gap-2 text-slate-400 font-medium">
                <Clock className="w-4 h-4 text-amber-500" />
                <span>Bonus du Jour {claimsCount}/5 déjà réclamé. Prochain bonus dans :</span>
              </div>
              <span className="text-amber-400 font-bold">{cooldown}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
