import React, { useState, useEffect } from "react";
import { Activity, ArrowUpRight, Wallet } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatCurrencyAmount } from "../utils/currency";

export default function LiveActivityFeed() {
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    const fetchActivity = () => {
      fetch("/api/activity/live")
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setActivities(data.activities);
          }
        })
        .catch(err => console.warn("Live activity feed fetch warning", err));
    };

    fetchActivity();
    const interval = setInterval(fetchActivity, 10000); // Update every 10s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-400" />
          <h3 className="font-display font-bold text-sm text-white uppercase tracking-wider">Activité en Direct</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] text-slate-400 font-mono">LIVE</span>
        </div>
      </div>

      <div className="h-48 overflow-hidden relative">
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-900 to-transparent z-10 pointer-events-none" />
        
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {activities.map((activity, idx) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-between p-3 bg-slate-950/50 border border-slate-800/50 rounded-2xl"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${activity.type === 'investment' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {activity.type === 'investment' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <Wallet className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-white leading-none mb-1">{activity.user}</div>
                    <div className="text-[9px] text-slate-500 uppercase tracking-tighter">
                      {activity.type === 'investment' ? 'Nouveau Placement' : 'Dépôt Réussi'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono font-black text-white">
                    {formatCurrencyAmount(activity.amount, "XAF")}
                  </div>
                  <div className="text-[8px] text-slate-600">
                    {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {activities.length === 0 && (
            <div className="text-center py-10">
              <p className="text-[10px] text-slate-500">En attente de nouvelles transactions...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
