import React, { useState, useEffect } from "react";
import { Trophy, Star, ShieldCheck, Crown, Users, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import { formatCurrencyAmount } from "../utils/currency";

export default function VipLounge() {
  const [topInvestors, setTopInvestors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/vip/lounge")
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTopInvestors(data.topInvestors);
        }
        setLoading(false);
      })
      .catch(err => {
        console.warn("VIP Lounge fetch warning", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative z-10 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
              <Trophy className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                Salon VIP & Top Investisseurs
                <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30 font-mono">LIVE</span>
              </h3>
              <p className="text-xs text-slate-400">Découvrez l'élite de la communauté Xamos.</p>
            </div>
          </div>
          <Users className="w-5 h-5 text-slate-500" />
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-14 bg-slate-950/50 rounded-2xl animate-pulse border border-slate-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {topInvestors.map((investor, idx) => (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={idx}
                  className="flex items-center justify-between p-3.5 bg-slate-950/80 border border-slate-800/80 rounded-2xl hover:border-indigo-500/50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      idx === 0 ? "bg-amber-500 text-slate-900" :
                      idx === 1 ? "bg-slate-300 text-slate-900" :
                      idx === 2 ? "bg-amber-700 text-white" :
                      "bg-slate-800 text-slate-400"
                    }`}>
                      {idx + 1}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-1.5">
                        {investor.name}
                        {investor.rank === "VIP" && <Crown className="w-3 h-3 text-amber-400" />}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">{investor.rank} Member</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono font-black text-emerald-400">
                      {formatCurrencyAmount(investor.balance, "XAF")}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[9px] text-slate-500 font-medium">
                      <TrendingUp className="w-3 h-3 text-emerald-500" />
                      Portfolio Growth
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl flex items-center gap-3">
          <Star className="w-5 h-5 text-indigo-400" />
          <div className="text-xs text-indigo-200">
            <span className="font-bold">Devenez VIP :</span> Atteignez 1 000 000 CFA d'investissement cumulé pour débloquer des avantages exclusifs.
          </div>
        </div>
      </div>
    </div>
  );
}
