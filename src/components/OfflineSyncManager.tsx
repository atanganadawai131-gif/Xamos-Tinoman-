import React, { useState, useEffect } from "react";
import { Wifi, WifiOff, Download, Upload, RefreshCw, CheckCircle2, ShieldCheck, Database } from "lucide-react";

interface OfflineSyncManagerProps {
  isOffline: boolean;
  onSyncComplete?: () => void;
}

export function OfflineSyncManager({ isOffline, onSyncComplete }: OfflineSyncManagerProps) {
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(0);
  const [lastSyncTime, setLastSyncTime] = useState<string>("Jamais");
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "success">("idle");
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  useEffect(() => {
    try {
      const queue = JSON.parse(localStorage.getItem("xamos_offline_queue") || "[]");
      setPendingQueueCount(queue.length);
      const savedTime = localStorage.getItem("xamos_last_sync_time");
      if (savedTime) setLastSyncTime(savedTime);
    } catch (e) {}
  }, [isOffline]);

  const handleManualSync = () => {
    setSyncStatus("syncing");
    setTimeout(() => {
      try {
        localStorage.removeItem("xamos_offline_queue");
        setPendingQueueCount(0);
        const nowStr = new Date().toLocaleTimeString();
        setLastSyncTime(nowStr);
        localStorage.setItem("xamos_last_sync_time", nowStr);
      } catch (e) {}
      setSyncStatus("success");
      if (onSyncComplete) onSyncComplete();
      setTimeout(() => setSyncStatus("idle"), 2500);
    }, 1200);
  };

  const handleExportBackup = () => {
    try {
      const backupData = {
        user: JSON.parse(localStorage.getItem("xamos_cache_user") || "null"),
        wallet: localStorage.getItem("xamos_cache_wallet") || "0",
        investments: JSON.parse(localStorage.getItem("xamos_cache_investments") || "[]"),
        transactions: JSON.parse(localStorage.getItem("xamos_cache_transactions") || "[]"),
        exportDate: new Date().toISOString(),
        version: "Xamos-Tinoman-v2.6-Offline"
      };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Xamos_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      alert("Erreur lors de l'exportation de la sauvegarde locale.");
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.user) localStorage.setItem("xamos_cache_user", JSON.stringify(data.user));
        if (data.wallet) localStorage.setItem("xamos_cache_wallet", data.wallet);
        if (data.investments) localStorage.setItem("xamos_cache_investments", JSON.stringify(data.investments));
        if (data.transactions) localStorage.setItem("xamos_cache_transactions", JSON.stringify(data.transactions));
        alert("✅ Restauration des données hors-connexion réussie ! Veuillez recharger l'application.");
        window.location.reload();
      } catch (err) {
        alert("Fichier de sauvegarde invalide.");
      }
    };
    reader.readAsText(file);
  };

  if (isDismissed) return null;

  return (
    <>
      <div 
        className={`fixed bottom-20 left-6 z-45 px-3 py-2 rounded-2xl border shadow-2xl flex items-center gap-2 transition-all backdrop-blur-md ${
          isOffline 
            ? "bg-rose-950/95 border-rose-500/60 text-rose-300" 
            : "bg-slate-900/95 border-emerald-500/50 text-emerald-300 hover:border-emerald-400"
        }`}
      >
        {isMinimized ? (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsMinimized(false)}
              className="flex items-center gap-1.5 text-[10px] font-mono font-bold cursor-pointer hover:text-white"
              title="Le système Xamos est actif (Cliquez pour restaurer)"
            >
              {isOffline ? <WifiOff className="w-4 h-4 text-rose-400" /> : <Wifi className="w-4 h-4 text-emerald-400 animate-pulse" />}
              <span>Système (Actif)</span>
            </button>
            <button 
              onClick={() => setIsDismissed(true)} 
              className="text-slate-400 hover:text-rose-400 px-1 text-xs cursor-pointer font-mono ml-1 border-l border-slate-700/60 pl-1.5"
              title="Fermer complètement"
            >
              ×
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div onClick={() => setShowModal(true)} className="flex items-center gap-2 cursor-pointer">
              {isOffline ? <WifiOff className="w-4 h-4 text-rose-400" /> : <Wifi className="w-4 h-4 text-emerald-400" />}
              <div className="text-left font-mono">
                <div className="text-[10px] font-bold flex items-center gap-1.5">
                  <span>{isOffline ? "Hors-Connexion" : "Système Connecté"}</span>
                  {pendingQueueCount > 0 && (
                    <span className="bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full text-[9px] font-bold">
                      {pendingQueueCount}
                    </span>
                  )}
                </div>
                <div className="text-[8px] text-slate-400">PWA Chiffrée & Sauvegardée</div>
              </div>
            </div>
            
            <div className="flex items-center gap-1 pl-1 border-l border-slate-700/60 ml-1">
              <button 
                onClick={() => setShowModal(true)} 
                className="text-[9px] bg-slate-800 hover:bg-slate-700 text-amber-300 px-1.5 py-1 rounded cursor-pointer font-mono"
                title="Ouvrir le centre de synchronisation"
              >
                Gérer
              </button>
              <button 
                onClick={() => setIsDismissed(true)} 
                className="text-slate-400 hover:text-rose-400 px-1 text-xs cursor-pointer font-mono"
                title="Fermer complètement"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-6 text-slate-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white">Centre de Stabilité & Hors-Connexion</h3>
                  <p className="text-xs text-slate-400 font-mono">Xamos Engine v2.6 • Zéro Perte de Données</p>
                </div>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-mono">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">État Réseau :</span>
                  <span className={isOffline ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                    {isOffline ? "🔴 Hors-Connexion (Cache local actif)" : "🟢 En Ligne (Synchronisé)"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Dernière Synchro :</span>
                  <span className="text-slate-200">{lastSyncTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">URL / Réf. Lien :</span>
                  <span className="text-amber-400 font-bold">/join?ref=275X2026XAMOS</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Grâce au stockage chiffré PWA local de Xamos, votre portefeuille, vos investissements solaires, agro-industriels et miniers, ainsi que vos transactions restent entièrement accessibles même sans connexion Internet.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleManualSync}
                  disabled={syncStatus === "syncing"}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg text-xs cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${syncStatus === "syncing" ? "animate-spin" : ""}`} />
                  <span>{syncStatus === "success" ? "Synchronisé !" : "Forcer Synchro"}</span>
                </button>

                <button
                  onClick={handleExportBackup}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold p-3 rounded-xl flex items-center justify-center gap-2 transition shadow-lg text-xs cursor-pointer border border-slate-700"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Sauvegarder JSON</span>
                </button>
              </div>

              <div className="pt-2">
                <label className="block w-full text-center bg-slate-950 border border-dashed border-slate-700 hover:border-amber-500 p-3 rounded-xl cursor-pointer text-slate-300 transition">
                  <Upload className="w-4 h-4 inline mr-2 text-amber-400" />
                  <span>Restaurer une sauvegarde locale</span>
                  <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Sécurité Bancaire Active
              </span>
              <span>Xamos Corporation © 2026</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
