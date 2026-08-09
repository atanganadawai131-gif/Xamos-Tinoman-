import React, { useState, useEffect } from "react";
import { Bell, Sparkles, Gift, Clock, AlertCircle, Trash2, CheckCircle2, Search, Filter, ShieldAlert, ChevronRight, Check, RefreshCw, X, Shield, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User, Investment } from "../types";

import { useTranslation } from "../contexts/LanguageContext";

export interface FullNotificationItem {
  id: string;
  title: string;
  message: string;
  type: "bonus" | "investment" | "roulette" | "system";
  timestamp: string;
  read: boolean;
  actionTab?: number;
}

interface NotificationsCenterViewProps {
  user: User | null;
  investments: Investment[];
  onNavigateTab: (tabIndex: number) => void;
  onOpenRoulette: () => void;
}

export default function NotificationsCenterView({
  user,
  investments,
  onNavigateTab,
  onOpenRoulette
}: NotificationsCenterViewProps) {
  const { t } = useTranslation();
  const userKey = user ? `xamos_user_notifs_${user.phoneNumber}` : "xamos_guest_notifs";

  const DEFAULT_INITIAL_NOTIFS: FullNotificationItem[] = [
    {
      id: "notif_def_1",
      title: t("notif_def_1_title"),
      message: t("notif_def_1_msg"),
      type: "system",
      timestamp: t("date") + " 09:15",
      read: false,
      actionTab: 1
    },
    {
      id: "notif_def_2",
      title: t("notif_def_2_title"),
      message: t("notif_def_2_msg"),
      type: "roulette",
      timestamp: t("date") + " 11:30",
      read: false
    },
    {
      id: "notif_def_3",
      title: t("notif_def_3_title"),
      message: t("notif_def_3_msg"),
      type: "bonus",
      timestamp: t("date") + " 20:05",
      read: true,
      actionTab: 3
    },
    {
      id: "notif_def_4",
      title: t("notif_def_4_title"),
      message: t("notif_def_4_msg"),
      type: "investment",
      timestamp: t("date") + " 14:00",
      read: true,
      actionTab: 4
    }
  ];

  const [notifications, setNotifications] = useState<FullNotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem(userKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_INITIAL_NOTIFS;
  });

  const [filterType, setFilterType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync notifications state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(userKey, JSON.stringify(notifications));
    } catch (e) {
      console.error(e);
    }
  }, [notifications, userKey]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Actions
  const handleMarkAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
    showToast(t("notif_toast_marked_read"));
  };

  const handleToggleReadStatus = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast(t("notif_toast_all_marked_read"));
  };

  const handleDeleteOne = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    showToast(t("notif_toast_deleted"));
  };

  const handleClearAll = () => {
    setNotifications([]);
    setShowDeleteConfirmModal(false);
    showToast(t("notif_toast_all_deleted"));
  };

  const handleResetDefaults = () => {
    setNotifications(DEFAULT_INITIAL_NOTIFS);
    showToast(t("notif_toast_restored"));
  };

  const handleActionClick = (notif: FullNotificationItem) => {
    handleMarkAsRead(notif.id);
    if (notif.type === "roulette") {
      onOpenRoulette();
    } else if (notif.actionTab !== undefined) {
      onNavigateTab(notif.actionTab);
    }
  };

  // Filtered Notifications
  const filteredNotifications = notifications.filter(n => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.message.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filterType === "unread") return !n.read;
    if (filterType === "bonus") return n.type === "bonus";
    if (filterType === "investment") return n.type === "investment";
    if (filterType === "roulette") return n.type === "roulette";
    if (filterType === "system") return n.type === "system";

    return true;
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const readCount = notifications.length - unreadCount;

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 sm:p-6" id="notifications_full_page">
      {/* Toast Banner Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-5 z-50 bg-slate-900 border border-emerald-500/50 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 font-mono text-xs backdrop-blur-md"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Page Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 rounded-3xl p-6 relative overflow-hidden shadow-2xl text-white">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full filter blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-indigo-600/30 border border-indigo-500/40 rounded-2xl text-indigo-400 shadow-lg">
              <Bell className="w-7 h-7" />
            </div>
            <div>
              <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-mono px-3 py-0.5 rounded-full uppercase tracking-wider font-bold border border-indigo-500/30 inline-block mb-1">
                {t("notif_page_title")}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t("notif_page_title")}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {t("notif_page_subtitle")}
              </p>
            </div>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 p-2.5 rounded-2xl text-xs font-mono shrink-0">
            <div className="text-center px-3 border-r border-slate-800">
              <span className="text-slate-400 text-[9px] uppercase block">{t("notif_stat_total")}</span>
              <span className="font-bold text-white text-base">{notifications.length}</span>
            </div>
            <div className="text-center px-3 border-r border-slate-800">
              <span className="text-rose-400 text-[9px] uppercase block">{t("notif_stat_unread")}</span>
              <span className="font-bold text-rose-400 text-base">{unreadCount}</span>
            </div>
            <div className="text-center px-3">
              <span className="text-emerald-400 text-[9px] uppercase block">{t("notif_stat_processed")}</span>
              <span className="font-bold text-emerald-400 text-base">{readCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Action Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm ${
                unreadCount > 0
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
              }`}
              id="btn_mark_all_read"
            >
              <Check className="w-4 h-4" />
              <span>{t("notif_btn_mark_all", { count: unreadCount })}</span>
            </button>

            <button
              onClick={() => setShowDeleteConfirmModal(true)}
              disabled={notifications.length === 0}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
                notifications.length > 0
                  ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200"
              }`}
              id="btn_clear_all_notifs"
            >
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>{t("notif_btn_delete_all", { count: notifications.length })}</span>
            </button>

            {notifications.length === 0 && (
              <button
                onClick={handleResetDefaults}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition flex items-center gap-1.5 cursor-pointer border border-slate-200"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t("notif_btn_restore")}</span>
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="relative flex-grow max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("notif_search_placeholder")}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
        </div>

        {/* Categories Tab Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs font-medium">
          {[
            { id: "all", label: t("notif_filter_all"), count: notifications.length },
            { id: "unread", label: t("notif_filter_unread"), count: unreadCount },
            { id: "bonus", label: t("notif_filter_bonus") },
            { id: "investment", label: t("notif_filter_invest") },
            { id: "roulette", label: t("notif_filter_roulette") },
            { id: "system", label: t("notif_filter_system") },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl font-mono text-xs transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                filterType === tab.id
                  ? "bg-slate-900 text-white font-bold shadow-md"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  filterType === tab.id ? "bg-indigo-500 text-white" : "bg-slate-200 text-slate-700"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notification List Container */}
      <div className="space-y-3" id="notif_full_list">
        {filteredNotifications.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl p-12 text-center space-y-3 shadow-md">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="font-display font-bold text-slate-800 text-base">
              {t("notif_empty_title")}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {t("notif_empty_desc")}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => (
            <motion.div
              key={notif.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-sm transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                !notif.read
                  ? "border-indigo-300 bg-indigo-50/30 ring-1 ring-indigo-500/20"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3.5 flex-grow min-w-0">
                {/* Icon Badge */}
                <div className={`p-3 rounded-2xl shrink-0 border ${
                  notif.type === "bonus" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                  notif.type === "roulette" ? "bg-amber-50 text-amber-600 border-amber-200" :
                  notif.type === "investment" ? "bg-indigo-50 text-indigo-600 border-indigo-200" :
                  "bg-slate-100 text-slate-700 border-slate-200"
                }`}>
                  {notif.type === "bonus" ? <Gift className="w-5 h-5" /> :
                   notif.type === "roulette" ? <Sparkles className="w-5 h-5" /> :
                   notif.type === "investment" ? <ShieldAlert className="w-5 h-5" /> :
                   <Bell className="w-5 h-5" />}
                </div>

                {/* Text Content */}
                <div className="space-y-1 flex-grow min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {!notif.read && (
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" title={t("notif_filter_unread")} />
                    )}
                    <h4 className="font-bold text-slate-900 text-sm">{notif.title}</h4>
                    <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 ml-auto sm:ml-0">
                      {notif.timestamp}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed font-sans">
                    {notif.message}
                  </p>
                </div>
              </div>

              {/* Individual Notification Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                {/* Action Link button */}
                {(notif.type === "roulette" || notif.actionTab !== undefined) && (
                  <button
                    onClick={() => handleActionClick(notif)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition flex items-center gap-1 cursor-pointer shadow-sm"
                  >
                    <span>{t("notif_btn_consult")}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Mark Read/Unread toggle button */}
                <button
                  onClick={() => handleToggleReadStatus(notif.id)}
                  title={notif.read ? t("notif_btn_mark_read") : t("notif_btn_read")}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                    notif.read
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200"
                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${notif.read ? "text-slate-400" : "text-emerald-600"}`} />
                  <span className="hidden md:inline">{notif.read ? t("notif_btn_read") : t("notif_btn_mark_read")}</span>
                </button>

                {/* Delete button */}
                <button
                  onClick={() => handleDeleteOne(notif.id)}
                  title={t("notif_btn_delete_all", { count: 1 })}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition border border-slate-200/80 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Delete All Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-200"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h3 className="font-display font-bold text-slate-900 text-base">
                  {t("notif_modal_delete_title")}
                </h3>
                <p className="text-xs text-slate-500">
                  {t("notif_modal_delete_desc", { count: notifications.length })}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowDeleteConfirmModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={handleClearAll}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition cursor-pointer shadow-md"
                >
                  {t("notif_modal_confirm")}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
