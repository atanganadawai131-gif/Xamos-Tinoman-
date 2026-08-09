import React, { useState, useEffect } from "react";
import { Bell, Sparkles, Gift, Clock, AlertCircle, X, ChevronRight, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User, Investment } from "../types";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "bonus" | "investment" | "roulette" | "system";
  timestamp: string;
  read: boolean;
  actionTab?: number;
}

interface LocalNotificationManagerProps {
  user: User | null;
  investments: Investment[];
  onNavigateTab: (tabIndex: number) => void;
  onOpenRoulette: () => void;
}

export default function LocalNotificationManager({
  user,
  investments,
  onNavigateTab,
  onOpenRoulette
}: LocalNotificationManagerProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [permissionGranted, setPermissionGranted] = useState<boolean>(
    typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted"
  );
  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(false);
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);

  // Request browser notification permissions
  const requestPushPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        setPermissionGranted(true);
        triggerPush("Notifications Activées", "Vous recevrez des alertes locales pour vos réunions, fins de placements et roulettes !");
      }
    }
  };

  // Trigger web push notification
  const triggerPush = (title: string, body: string) => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, {
          body,
          icon: "/favicon.svg"
        });
      } catch (e) {
        console.warn("Browser Notification API error:", e);
      }
    }
  };

  // Helper to add notification
  const addNotification = (item: Omit<NotificationItem, "id" | "timestamp" | "read">) => {
    const newNotif: NotificationItem = {
      ...item,
      id: `notif_${Date.now()}_${Math.random()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false
    };

    setNotifications(prev => [newNotif, ...prev].slice(0, 15));
    setActiveToast(newNotif);
    triggerPush(item.title, item.message);

    // Auto dismiss active toast after 6 seconds
    setTimeout(() => {
      setActiveToast(prev => (prev?.id === newNotif.id ? null : prev));
    }, 6000);
  };

  // Effect 1: Check meeting bonus codes
  useEffect(() => {
    if (!user) return;

    fetch("/api/meeting/current")
      .then(res => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("API did not return JSON");
        }
        return res.json();
      })
      .then(data => {
        if (data.success && data.currentMeetingCode) {
          const lastNotifiedCode = localStorage.getItem(`notif_meeting_code_${user.phoneNumber}`);
          if (lastNotifiedCode !== data.currentMeetingCode) {
            localStorage.setItem(`notif_meeting_code_${user.phoneNumber}`, data.currentMeetingCode);
            addNotification({
              title: "🎁 Code Bonus Réunion 20h00 Disponible !",
              message: `Un nouveau code bonus est actif (${data.currentMeetingCode}). Réclamez votre bonus cash dans l'onglet Bonus !`,
              type: "bonus",
              actionTab: 3 // Bonus tab
            });
          }
        }
      })
      .catch(err => console.error("Notif check info:", err));
  }, [user?.phoneNumber]);

  // Effect 2: Check investments expiring soon or ready
  useEffect(() => {
    if (!user || !investments.length) return;

    investments.forEach(inv => {
      const expireTime = new Date(inv.expiresAt).getTime();
      const now = Date.now();
      const hoursLeft = (expireTime - now) / (1000 * 60 * 60);

      const notifKey = `notif_exp_${inv.id}_${user.phoneNumber}`;
      if (hoursLeft <= 24 && hoursLeft > 0 && !localStorage.getItem(notifKey)) {
        localStorage.setItem(notifKey, "true");
        addNotification({
          title: "📈 Placement Arrive à Échéance",
          message: `Votre placement "${inv.productName}" expire bientôt (${Math.ceil(hoursLeft)}h restantes). Les gains totaux seront transférés dans votre portefeuille.`,
          type: "investment",
          actionTab: 4 // Placements tab
        });
      } else if (hoursLeft <= 0 && !localStorage.getItem(`${notifKey}_completed`)) {
        localStorage.setItem(`${notifKey}_completed`, "true");
        addNotification({
          title: "🎉 Placement Terminé avec Succès !",
          message: `Félicitations, votre contrat d'investissement "${inv.productName}" a atteint son terme !`,
          type: "investment",
          actionTab: 2 // Wallet
        });
      }
    });
  }, [investments, user?.phoneNumber]);

  // Effect 3: Check Roulette 34-minute cooldown
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      if (user.lastRouletteSpin) {
        const lastSpin = new Date(user.lastRouletteSpin).getTime();
        const elapsed = Date.now() - lastSpin;
        const cooldownMs = 34 * 60 * 1000;

        const notifKey = `notif_roulette_ready_${lastSpin}`;
        if (elapsed >= cooldownMs && !localStorage.getItem(notifKey)) {
          localStorage.setItem(notifKey, "true");
          addNotification({
            title: "🎰 Roulette VIP Prête !",
            message: "Vos 34 minutes sont écoulées ! Vous pouvez maintenant lancer la Roulette pour tenter de gagner jusqu'à 1.000.000 CFA.",
            type: "roulette"
          });
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [user?.lastRouletteSpin]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleNotificationClick = (notif: NotificationItem) => {
    // Mark as read
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
    setIsPanelOpen(false);
    setActiveToast(null);

    if (notif.type === "roulette") {
      onOpenRoulette();
    } else if (notif.actionTab !== undefined) {
      onNavigateTab(notif.actionTab);
    }
  };

  return (
    <>
      {/* Floating Notification Bell in Top Right */}
      <div className="relative inline-block">
        <button
          onClick={() => {
            if (onNavigateTab) {
              onNavigateTab(8); // Navigate directly to full notifications center page
            } else {
              setIsPanelOpen(!isPanelOpen);
            }
            // Mark all read when opening
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
          }}
          className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer border border-slate-200/80 shadow-sm"
          title="Ouvrir le centre de notifications"
          id="notif_bell_btn"
        >
          <Bell className="w-5 h-5 text-indigo-600" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse shadow-md">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Notifications Panel Dropdown */}
        <AnimatePresence>
          {isPanelOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden"
              id="notif_dropdown_panel"
            >
              {/* Header */}
              <div className="p-3.5 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-indigo-400" />
                  <h4 className="font-bold text-xs font-display">Notifications Locales Push</h4>
                </div>
                <div className="flex items-center gap-2">
                  {!permissionGranted && (
                    <button
                      onClick={requestPushPermission}
                      className="text-[9px] bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded font-bold transition"
                    >
                      Activer Push
                    </button>
                  )}
                  <button
                    onClick={() => setIsPanelOpen(false)}
                    className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    <p>Aucune nouvelle notification pour le moment.</p>
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-3.5 hover:bg-slate-50 transition cursor-pointer flex gap-3 items-start ${
                        !notif.read ? "bg-indigo-50/40" : ""
                      }`}
                    >
                      <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600 shrink-0 mt-0.5">
                        {notif.type === "bonus" ? <Gift className="w-4 h-4 text-emerald-600" /> :
                         notif.type === "roulette" ? <Sparkles className="w-4 h-4 text-amber-500" /> :
                         <Clock className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <h5 className="font-bold text-xs text-slate-800 truncate">{notif.title}</h5>
                          <span className="text-[9px] text-slate-400 font-mono">{notif.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">{notif.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer link to full page notifications center */}
              <div className="p-2 bg-slate-50 border-t border-slate-100 text-center">
                <button
                  onClick={() => {
                    setIsPanelOpen(false);
                    onNavigateTab(8); // Navigate to Full Notifications Page Tab
                  }}
                  className="w-full text-xs font-bold text-indigo-600 hover:text-indigo-700 py-1.5 rounded-lg hover:bg-indigo-50 transition flex items-center justify-center gap-1.5 cursor-pointer font-mono"
                >
                  <span>Ouvrir l'Espace Notifications Complet</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Push Toast Banner for active notification */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md bg-slate-900 text-white border border-slate-700/80 rounded-2xl p-4 shadow-2xl z-50 flex items-start gap-3 backdrop-blur-md"
            id="active_push_toast"
          >
            <div className="p-2.5 bg-indigo-600/30 border border-indigo-500/30 text-indigo-400 rounded-xl shrink-0">
              {activeToast.type === "bonus" ? <Gift className="w-5 h-5 text-emerald-400" /> :
               activeToast.type === "roulette" ? <Sparkles className="w-5 h-5 text-amber-400" /> :
               <Bell className="w-5 h-5 text-indigo-400" />}
            </div>
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleNotificationClick(activeToast)}>
              <h5 className="font-bold text-xs text-white flex items-center justify-between">
                <span>{activeToast.title}</span>
                <span className="text-[9px] text-slate-400 font-mono font-normal">{activeToast.timestamp}</span>
              </h5>
              <p className="text-[11px] text-slate-300 mt-1 leading-normal">{activeToast.message}</p>
              <span className="inline-flex items-center gap-1 text-[10px] text-indigo-400 font-bold mt-2 hover:underline">
                Ouvrir & Reclamer <ChevronRight className="w-3 h-3" />
              </span>
            </div>
            <button
              onClick={() => setActiveToast(null)}
              className="p-1 text-slate-400 hover:text-white rounded-full hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
