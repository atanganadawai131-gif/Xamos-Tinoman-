import React from "react";
import { X, User, ShieldCheck, FileText, Info, HelpCircle, PhoneCall, LogOut, ShieldAlert, BookOpen, Newspaper, Layers, History, Download, Share2, QrCode, UserCheck, Bell, Smartphone } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface HamburgerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userPhone: string;
  userFacialAuthEnabled?: boolean;
  onNavigateToTab: (tabIdx: number) => void;
  onLogout: () => void;
  onOpenBlog: () => void;
  onDownloadApk: () => void;
  onShareApp: () => void;
  onOpenProfile?: () => void;
  onOpenKyc?: () => void;
  onOpenFaq?: () => void;
  onOpenPrivacy?: () => void;
  onOpenLegal?: () => void;
}

export default function HamburgerMenu({
  isOpen,
  onClose,
  userName,
  userPhone,
  userFacialAuthEnabled = false,
  onNavigateToTab,
  onLogout,
  onOpenBlog,
  onDownloadApk,
  onShareApp,
  onOpenProfile,
  onOpenKyc,
  onOpenFaq,
  onOpenPrivacy,
  onOpenLegal
}: HamburgerMenuProps) {
  const isAdmin = userPhone.replace(/\s+/g, "") === "694841595";
  const { t, language } = useTranslation();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-slate-950 border-r border-slate-800 p-4 z-50 flex flex-col justify-between shadow-2xl overflow-y-auto"
            id="hamburger_drawer"
          >
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    onNavigateToTab(0);
                    onClose();
                  }}
                  className="flex items-center gap-2 text-left group cursor-pointer hover:opacity-90 transition-opacity"
                  title="Accueil Xamos Tinoman"
                >
                  <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center relative bg-slate-950 border border-slate-800 shadow-sm group-hover:scale-105 transition-transform">
                    <img
                      src="/xamos_official_logo_v3.jpg"
                      alt="logo"
                      className="w-full h-full object-cover relative z-10"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        if (!target.dataset.triedAppLogo) {
                          target.dataset.triedAppLogo = "true";
                          target.src = "/xamos_official_logo_v3.jpg";
                        } else {
                          target.style.display = "none";
                        }
                      }}
                    />
                    <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-bold text-xs absolute inset-0 z-0">
                      XT
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-white text-xs group-hover:text-amber-400 transition-colors">{t("app_name")}</h3>
                    <p className="text-[9px] text-slate-500 font-mono">Fintech Hub v2.6</p>
                  </div>
                </button>

                <button
                  onClick={onClose}
                  className="p-1 text-slate-400 hover:text-white transition rounded-full hover:bg-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User profile section */}
              <div 
                onClick={() => {
                  if (onOpenProfile) onOpenProfile();
                  onClose();
                }}
                className="p-2.5 bg-slate-900 hover:bg-slate-800/80 rounded-xl border border-indigo-500/20 flex items-center justify-between gap-3 cursor-pointer transition group"
                id="hamburger_user_profile_card"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold font-sans shadow-md border border-indigo-400/30 text-xs">
                    <img src={`https://i.pravatar.cc/150?u=${userPhone || userName}`} alt={userName} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-200 text-xs truncate max-w-[140px] group-hover:text-indigo-300 transition">{userName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {userPhone === "694841595" ? userPhone : (userPhone.length > 5 ? userPhone.slice(0, 3) + "***" + userPhone.slice(-3) : userPhone)}
                    </div>
                    {isAdmin && (
                      <span className="inline-block mt-0.5 text-[8px] bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 px-1 py-0.2 rounded font-mono uppercase font-bold animate-pulse">
                        {t("head_admin")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-block text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${
                    userFacialAuthEnabled 
                      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}>
                    {userFacialAuthEnabled ? "Facial ON" : t("profile_title").split(" ")[0]}
                  </span>
                </div>
              </div>

              {/* PROMINENT ADMIN CONSOLE BUTTON (STRICTLY ADMIN ONLY) */}
              {isAdmin && (
                <button
                  onClick={() => {
                    onNavigateToTab(6); // Admin is index 6
                    onClose();
                  }}
                  className="w-full text-left py-2 px-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 text-xs font-bold text-emerald-300 hover:text-emerald-200 transition flex items-center justify-between border border-emerald-500/40 shadow-md cursor-pointer"
                  id="hamburger_admin_console_btn"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-emerald-400 animate-pulse" />
                    <div>
                      <span className="block font-bold">{t("admin_console")}</span>
                      <span className="text-[9px] font-mono text-emerald-400/80 block">URL: ?route=admin</span>
                    </div>
                  </div>
                  <span className="text-[8px] bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
                    Admin
                  </span>
                </button>
              )}

              {/* Legal License Button */}
              <button
                onClick={() => {
                  if (onOpenLegal) onOpenLegal();
                  onClose();
                }}
                className="w-full text-left py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-amber-300 transition flex items-center gap-2.5 border border-amber-500/20 cursor-pointer"
                id="hamburger_legal_license_btn"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>{t("official_license_cgu")}</span>
              </button>

              {/* Menu List links */}
              <div className="space-y-1">
                <button
                  onClick={() => {
                    if (onOpenProfile) onOpenProfile();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg bg-slate-900/90 hover:bg-indigo-950/60 text-xs font-bold text-indigo-300 hover:text-indigo-200 transition flex items-center gap-2.5 border border-indigo-500/30 cursor-pointer"
                  id="hamburger_open_profile_btn"
                >
                  <UserCheck className="w-4 h-4 text-indigo-400" />
                  <div className="flex-1 flex items-center justify-between">
                    <span>{t("profile_facial_security")}</span>
                    {userFacialAuthEnabled && (
                      <span className="text-[8px] font-mono bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded border border-emerald-500/30 font-bold">
                        ON
                      </span>
                    )}
                  </div>
                </button>
                <button
                  onClick={() => {
                    onNavigateToTab(0); // map
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>{t("map_route_tracking")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(1); // invest
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                  <span>{t("investment_market")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(2); // Wallet / Portefeuille
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>{t("portfolio_subtab_history")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(3); // bonus
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-emerald-500" />
                  <span>{t("qr_referral_bonus")}</span>
                </button>

                <button
                  onClick={() => {
                    if (onOpenKyc) onOpenKyc();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-xs font-bold text-indigo-300 hover:text-indigo-200 transition flex items-center gap-2.5 border border-indigo-500/20 cursor-pointer"
                  id="hamburger_kyc_btn"
                >
                  <UserCheck className="w-4 h-4 text-indigo-400" />
                  <span>{t("kyc_verification_scan")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(7); // roulette
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 hover:text-amber-200 transition flex items-center gap-2.5 cursor-pointer border border-amber-500/20"
                >
                  <span className="text-sm">🎰</span>
                  <span>{t("roulette_vip_title")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(4); // placements
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>{t("portfolio_subtab_placements")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(5); // transactions
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                >
                  <History className="w-4 h-4 text-indigo-400" />
                  <span>{t("portfolio_subtab_history")}</span>
                </button>

                <button
                  onClick={() => {
                    onNavigateToTab(8); // notifications full page
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                  id="hamburger_notifs_btn"
                >
                  <Bell className="w-4 h-4 text-amber-400" />
                  <span>{t("notif_page_title")}</span>
                </button>

                <button
                  onClick={() => {
                    onDownloadApk();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition flex items-center gap-2.5 cursor-pointer border border-dashed border-emerald-500/20"
                  id="hamburger_install_pwa"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span>{t("install_app_pwa")}</span>
                </button>

                <button
                  onClick={() => {
                    onShareApp();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition flex items-center gap-2.5 cursor-pointer border border-dashed border-indigo-500/20"
                  id="hamburger_share_app"
                >
                  <QrCode className="w-4 h-4 text-indigo-400" />
                  <span>{t("qr_share_link")}</span>
                </button>

                <button
                  onClick={() => {
                    if (onOpenFaq) onOpenFaq();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg bg-indigo-950/40 hover:bg-indigo-900/60 text-xs font-bold text-indigo-300 hover:text-indigo-200 transition flex items-center gap-2.5 border border-indigo-500/30 cursor-pointer"
                  id="hamburger_faq_btn"
                >
                  <HelpCircle className="w-4 h-4 text-indigo-400" />
                  <span>{t("faq_simulator")}</span>
                </button>

                <button
                  onClick={() => {
                    if (onOpenPrivacy) onOpenPrivacy();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer"
                  id="hamburger_privacy_btn"
                >
                  <Info className="w-4 h-4 text-emerald-400" />
                  <span>{t("privacy_title")}</span>
                </button>

                <button
                  onClick={() => {
                    onOpenBlog();
                    onClose();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg hover:bg-slate-900 text-xs font-bold text-slate-300 hover:text-white transition flex items-center gap-2.5 cursor-pointer border border-dashed border-slate-800"
                  id="hamburger_blog_btn"
                >
                  <Newspaper className="w-4 h-4 text-slate-400" />
                  <span>{t("blog_updates")}</span>
                </button>
              </div>

              {/* Strict Privacy Disclaimer block as requested */}
              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-900 text-[9px] text-slate-500 leading-normal font-mono space-y-0.5">
                <span className="text-rose-500 font-bold block uppercase tracking-wider">🔒 {t("privacy_clause_title")}</span>
                <p>
                  {t("privacy_clause_text")}
                </p>
                <p className="text-slate-400">
                  {t("admin_access_exclusive")}{isAdmin ? <span className="text-white">694841595</span> : <span className="text-slate-400 font-mono">{t("masked_admin_account")}</span>}
                </p>
              </div>
            </div>

            {/* Support and log out footer */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              {/* Support Assistant Direct */}
              <a
                href="https://wa.me/237655957555"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 hover:bg-amber-500/20 text-xs transition cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-amber-400" />
                <div className="text-left">
                  <div className="font-bold">{t("official_assistant")}</div>
                  <div className="text-[10px] text-amber-200/80 font-mono">WhatsApp: +237 655957555</div>
                </div>
              </a>

              {/* Support WhatsApp Admin */}
              <a
                href="https://wa.me/237694841595"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-600/10 border border-emerald-500/15 text-emerald-400 hover:bg-emerald-600/20 text-xs transition cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <div className="text-left">
                  <div className="font-bold">{t("support_whatsapp_admin")}</div>
                  <div className="text-[10px] text-slate-400 font-mono">WhatsApp: {isAdmin ? "+237 694841595" : "+237 6** *** *95"}</div>
                </div>
              </a>

              <button
                onClick={onLogout}
                className="w-full py-2.5 px-3 rounded-xl hover:bg-rose-950/20 text-xs font-medium text-rose-400 hover:text-rose-300 transition flex items-center gap-3 border border-rose-500/10 cursor-pointer"
              >
                <LogOut className="w-4.5 h-4.5 text-rose-500" />
                <span>{t("logout_btn")}</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
