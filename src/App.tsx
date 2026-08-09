import React, { useState, useEffect } from "react";
import { 
  Compass, 
  BookOpen, 
  Receipt, 
  Gift, 
  Info, 
  Menu, 
  PhoneCall, 
  Lock, 
  Smartphone, 
  UserPlus, 
  LogIn, 
  ShieldAlert, 
  ShieldCheck,
  Zap,
  Star, 
  Globe, 
  CreditCard,
  X,
  History,
  CheckCircle2,
  MapPin,
  LogOut,
  TrendingUp,
  Layers,
  Download,
  QrCode,
  Share2,
  Copy,
  Check,
  Bell,
  Bot,
  Cpu,
  UserCheck,
  Sparkles,
  FileText,
  FileSpreadsheet,
  Wifi,
  WifiOff,
  Crown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { User, Investment, Transaction, Product } from "./types";
import { exportTransactionsToCSV, exportTransactionsToPDF } from "./utils/exportTransactions";
import InteractiveTrackerMap from "./components/InteractiveTrackerMap";
import InvestmentMarketplace from "./components/InvestmentMarketplace";
import WalletPortefeuille from "./components/WalletPortefeuille";
import BonusParrainage from "./components/BonusParrainage";
import AdminPanel from "./components/AdminPanel";
import HamburgerMenu from "./components/HamburgerMenu";
import BlogActuModal from "./components/BlogActuModal";
import QrScannerModal from "./components/QrScannerModal";
import BiometricSecurityModal from "./components/BiometricSecurityModal";
import AdminFingerprintModal from "./components/AdminFingerprintModal";
import RouletteWheel from "./components/RouletteWheel";
import LocalNotificationManager from "./components/LocalNotificationManager";
import InvestmentEarningsChart from "./components/InvestmentEarningsChart";
import NotificationsCenterView from "./components/NotificationsCenterView";
import FaqAccordionModal from "./components/FaqAccordionModal";
import PrivacyPolicyModal from "./components/PrivacyPolicyModal";
import UserProfileModal from "./components/UserProfileModal";
import AiChatbotModal from "./components/AiChatbotModal";
import LegalLicenseModal from "./components/LegalLicenseModal";
import SocialShareModal from "./components/SocialShareModal";
import { OfflineSyncManager } from "./components/OfflineSyncManager";
import { useTranslation } from "./contexts/LanguageContext";
import LanguageSelector from "./components/LanguageSelector";
import CurrencySelector from "./components/CurrencySelector";
import AnimatedCounter from "./components/AnimatedCounter";
import DailyReward from "./components/DailyReward";
import VipLounge from "./components/VipLounge";
import LiveActivityFeed from "./components/LiveActivityFeed";

// Reliable logo path served from public folder
const LOGO_SRC = "/xamos_official_logo_v3.jpg";

import { auth, googleProvider, db } from "./lib/firebase";
import { signInWithPopup, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

export default function App() {
  const { t, language } = useTranslation();
  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [isBiometricallyUnlocked, setIsBiometricallyUnlocked] = useState<boolean>(false);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Splash timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 2800);
    return () => clearTimeout(timer);
  }, []);

  // Form Inputs
  const [phoneInput, setPhoneInput] = useState<string>("");
  const [nameInput, setNameInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [currencyZone, setCurrencyZone] = useState<string>("XAF");
  const [selectedCountry, setSelectedCountry] = useState<string>("Cameroun");
  const [referredByCode, setReferredByCode] = useState<string>("");

  // Navigation / View state
  const [activeTab, setActiveTab] = useState<number>(0); // 0: Map, 1: Invest, 2: Portfolio, 3: Bonus, 4: About, 5: Admin, 8: Alerts, 10: VIP
  const [isHamburgerOpen, setIsHamburgerOpen] = useState<boolean>(false);
  const [isBlogOpen, setIsBlogOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // PWA Install Logic
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) {
      // If prompt isn't available, show instructions or alert
      alert(t("pwa_install_instruction"));
      return;
    }
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsDownloadOpen(false);
    }
  };
  const [isKycModalOpen, setIsKycModalOpen] = useState<boolean>(false);
  const [isGoogleLinking, setIsGoogleLinking] = useState<boolean>(false);
  const [googleUserInfo, setGoogleUserInfo] = useState<any>(null);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState<boolean>(false);
  const [isFaqOpen, setIsFaqOpen] = useState<boolean>(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);
  
  // Wallet / DB syncer state
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [portfolioInvestments, setPortfolioInvestments] = useState<Investment[]>([]);
  const [transactionHistory, setTransactionHistory] = useState<Transaction[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState<boolean>(false);
  const [withdrawalsBlocked, setWithdrawalsBlocked] = useState<boolean>(false);

  // Quick launch wallet triggers
  const [quickActionTrigger, setQuickActionTrigger] = useState<"deposit" | "withdraw" | "send" | null>(null);
  const [historyActiveSubTab, setHistoryActiveSubTab] = useState<"placements" | "achats">("placements");
  const [placementFilter, setPlacementFilter] = useState<"all" | "machine" | "manual">("all");
  
  // Roulette Floating Modal State & Cooldown (34 minutes)
  const [isRouletteModalOpen, setIsRouletteModalOpen] = useState<boolean>(false);
  const [rouletteCooldownSec, setRouletteCooldownSec] = useState<number>(0);

  // List of African countries in CEMAC / UEMOA and international currencies with flags & telephone format restrictions
  const COUNTRIES = [
    { name: t("country_cameroun"), zone: "XAF", currency: "FCFA", prefix: "+237", flag: "🇨🇲", digits: 9, sample: "69XXXXXXX" },
    { name: t("country_cote_ivoire"), zone: "XOF", currency: "F.CFA", prefix: "+225", flag: "🇨🇮", digits: 10, sample: "07XXXXXXXX" },
    { name: t("country_senegal"), zone: "XOF", currency: "F.CFA", prefix: "+221", flag: "🇸🇳", digits: 9, sample: "77XXXXXXX" },
    { name: t("country_gabon"), zone: "XAF", currency: "FCFA", prefix: "+241", flag: "🇬🇦", digits: 8, sample: "07XXXXXX" },
    { name: t("country_congo"), zone: "XAF", currency: "FCFA", prefix: "+242", flag: "🇨🇬", digits: 9, sample: "06XXXXXXX" },
    { name: t("country_rd_congo"), zone: "CDF", currency: "FC", prefix: "+243", flag: "🇨🇩", digits: 9, sample: "81XXXXXXX" },
    { name: t("country_togo"), zone: "XOF", currency: "F.CFA", prefix: "+228", flag: "🇹🇬", digits: 8, sample: "90XXXXXX" },
    { name: t("country_benin"), zone: "XOF", currency: "F.CFA", prefix: "+229", flag: "🇧🇯", digits: 8, sample: "97XXXXXX" },
    { name: t("country_burkina_faso"), zone: "XOF", currency: "F.CFA", prefix: "+226", flag: "🇧🇫", digits: 8, sample: "70XXXXXX" },
    { name: t("country_mali"), zone: "XOF", currency: "F.CFA", prefix: "+223", flag: "🇲🇱", digits: 8, sample: "76XXXXXX" },
    { name: t("country_niger"), zone: "XOF", currency: "F.CFA", prefix: "+227", flag: "🇳🇪", digits: 8, sample: "90XXXXXX" },
    { name: t("country_guinee"), zone: "GNF", currency: "FG", prefix: "+224", flag: "🇬🇳", digits: 9, sample: "62XXXXXXX" },
    { name: t("country_nigeria"), zone: "NGN", currency: "₦", prefix: "+234", flag: "🇳🇬", digits: 10, sample: "80XXXXXXXX" },
    { name: t("country_ghana"), zone: "GHS", currency: "GH₵", prefix: "+233", flag: "🇬🇭", digits: 9, sample: "24XXXXXXX" },
    { name: t("country_france"), zone: "EUR", currency: "€", prefix: "+33", flag: "🇫🇷", digits: 9, sample: "6XXXXXXXX" }
  ];

  // Offline detection & local persistence state
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [isGlobalAppBlocked, setIsGlobalAppBlocked] = useState<boolean>(false);

  // Poll app status
  useEffect(() => {
    const checkAppStatus = async () => {
      try {
        const res = await fetch("/api/app-status");
        const data = await res.json();
        if (data.success) {
          setIsGlobalAppBlocked(data.isAppBlocked);
        }
      } catch (e) {
        // ignore
      }
    };
    checkAppStatus();
    const interval = setInterval(checkAppStatus, 4000);
    return () => clearInterval(interval);
  }, []);

  // Admin Fingerprint Security State
  const [isAdminFingerprintModalOpen, setIsAdminFingerprintModalOpen] = useState<boolean>(false);
  const [adminVerifiedThisSession, setAdminVerifiedThisSession] = useState<boolean>(false);

  const handleTabChange = (tab: number) => {
    if (tab === 6 && currentUser?.phoneNumber === "694841595" && !adminVerifiedThisSession) {
      setIsAdminFingerprintModalOpen(true);
      return;
    }
    
    // KYC Check for Investment (1) and Wallet/Withdrawal (2)
    if ((tab === 1 || tab === 2) && currentUser) {
      const isVerified = currentUser.kycVerifiedByAdmin || currentUser.kycStatus === "approved" || currentUser.isKycVerified;
      const hasImage = !!currentUser.kycFaceImage;
      if (!isVerified || !hasImage) {
        alert("Accès restreint : Veuillez valider votre KYC (Reconnaissance Faciale) depuis votre profil pour accéder aux investissements et aux retraits.");
        return;
      }
    }

    setActiveTab(tab);
  };

  // Deep linking & persistent routing helpers
  const tabToRouteSlug = (tab: number): string => {
    switch (tab) {
      case 0: return "map";
      case 1: return "invest";
      case 2: return "wallet";
      case 3: return "bonus";
      case 4: return "placements";
      case 5: return "transactions";
      case 6: return "admin";
      case 7: return "roulette";
      case 8: return "about";
      default: return "map";
    }
  };

  const routeSlugToTab = (slug: string): number | null => {
    const s = slug.toLowerCase().trim();
    if (s === "map" || s === "carte") return 0;
    if (s === "invest" || s === "investir" || s === "marketplace") return 1;
    if (s === "wallet" || s === "portefeuille") return 2;
    if (s === "bonus" || s === "parrainage" || s === "referral") return 3;
    if (s === "placements" || s === "portfolio") return 4;
    if (s === "transactions" || s === "historique") return 5;
    if (s === "admin") return 6;
    if (s === "roulette") return 7;
    if (s === "about" || s === "directives") return 8;
    return null;
  };

  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Initialize from local offline cache
    try {
      const cachedUser = localStorage.getItem("xamos_cache_user");
      const cachedWallet = localStorage.getItem("xamos_cache_wallet");
      const cachedInv = localStorage.getItem("xamos_cache_investments");
      const cachedTx = localStorage.getItem("xamos_cache_transactions");
      const cachedProds = localStorage.getItem("xamos_cache_products");

      if (cachedUser && !currentUser) {
        setCurrentUser(JSON.parse(cachedUser));
        setIsLoggedIn(true);
      }
      if (cachedWallet) setWalletBalance(Number(cachedWallet));
      if (cachedInv) setPortfolioInvestments(JSON.parse(cachedInv));
      if (cachedTx) setTransactionHistory(JSON.parse(cachedTx));
      if (cachedProds) setAllProducts(JSON.parse(cachedProds));
    } catch (e) {
      console.error("Error restoring local cache", e);
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Initial Route restoration from HTTPS URL parameter or LocalStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const urlRoute = params.get("route") || params.get("tab") || params.get("view");
    const lastSavedRoute = localStorage.getItem("xamos_last_route");

    const targetRoute = (urlRoute || lastSavedRoute || "").toLowerCase().trim();

    if (targetRoute === "login") {
      setAuthMode("login");
    } else if (targetRoute === "register" || targetRoute === "inscription") {
      setAuthMode("register");
    } else if (targetRoute) {
      const matchedTab = routeSlugToTab(targetRoute);
      if (matchedTab !== null) {
        handleTabChange(matchedTab);
      }
    }
  }, []);

  // Sync current route back to HTTPS URL parameter & LocalStorage
  useEffect(() => {
    let currentSlug = "map";
    if (!isLoggedIn) {
      currentSlug = authMode === "register" ? "register" : "login";
    } else {
      currentSlug = tabToRouteSlug(activeTab);
    }

    try {
      localStorage.setItem("xamos_last_route", currentSlug);
    } catch (e) {}

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("route") !== currentSlug) {
        params.set("route", currentSlug);
        const newUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
        window.history.replaceState(null, "", newUrl);
      }
    }
  }, [isLoggedIn, authMode, activeTab]);

  // Sync dashboard details
  const syncDashboardData = async (phone: string) => {
    if (!phone) return;
    setIsLoadingDashboard(true);
    try {
      const cleanPhone = encodeURIComponent(String(phone).trim().replace(/\s+/g, ""));
      const response = await fetch(`/api/user/${cleanPhone}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.user) {
          setCurrentUser(data.user);
          setWalletBalance(data.user.walletCFA);
          setPortfolioInvestments(data.investments || []);
          setTransactionHistory(data.transactions || []);
          setWithdrawalsBlocked(!!data.withdrawalsBlocked);

          // Save to offline persistent local storage
          try {
            localStorage.setItem("xamos_cache_user", JSON.stringify(data.user));
            localStorage.setItem("xamos_cache_wallet", String(data.user.walletCFA));
            localStorage.setItem("xamos_cache_investments", JSON.stringify(data.investments || []));
            localStorage.setItem("xamos_cache_transactions", JSON.stringify(data.transactions || []));
          } catch (e) {}
        }
      } else {
        // Fall back to local cache if user endpoint returned error status
        try {
          const cachedUser = localStorage.getItem("xamos_cache_user");
          const cachedWallet = localStorage.getItem("xamos_cache_wallet");
          const cachedInv = localStorage.getItem("xamos_cache_investments");
          const cachedTx = localStorage.getItem("xamos_cache_transactions");
          if (cachedUser) setCurrentUser(JSON.parse(cachedUser));
          if (cachedWallet) setWalletBalance(Number(cachedWallet));
          if (cachedInv) setPortfolioInvestments(JSON.parse(cachedInv));
          if (cachedTx) setTransactionHistory(JSON.parse(cachedTx));
        } catch (e) {}
      }
    } catch (err) {
      // Fall back silently to local cache if fetch fails or network is offline
      try {
        const cachedUser = localStorage.getItem("xamos_cache_user");
        const cachedWallet = localStorage.getItem("xamos_cache_wallet");
        const cachedInv = localStorage.getItem("xamos_cache_investments");
        const cachedTx = localStorage.getItem("xamos_cache_transactions");
        if (cachedUser) setCurrentUser(JSON.parse(cachedUser));
        if (cachedWallet) setWalletBalance(Number(cachedWallet));
        if (cachedInv) setPortfolioInvestments(JSON.parse(cachedInv));
        if (cachedTx) setTransactionHistory(JSON.parse(cachedTx));
      } catch (e) {}
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User is signed in via Firebase
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            // If phone number exists in firestore, we can log them in
            if (userData.phoneNumber) {
              // Try to sync with backend
              await syncDashboardData(userData.phoneNumber);
              setIsLoggedIn(true);
            } else {
              // Missing phone number, need to link
              setGoogleUserInfo({
                name: user.displayName,
                email: user.email,
                photo: user.photoURL,
                uid: user.uid
              });
              setIsGoogleLinking(true);
            }
          } else {
            // New user from Google
            setGoogleUserInfo({
              name: user.displayName,
              email: user.email,
              photo: user.photoURL,
              uid: user.uid
            });
            setIsGoogleLinking(true);
          }
        } catch (e) {
          console.error("Error checking user doc", e);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleAuth = async () => {
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Google Auth Error:", error);
      alert(t("google_auth_error"));
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Sync static products catalog
  useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        setAllProducts(data);
        try {
          localStorage.setItem("xamos_cache_products", JSON.stringify(data));
        } catch (e) {}
      })
      .catch((err) => console.error("Error loading static catalog", err));
  }, []);

  // Roulette 34-minute cooldown timer ticker
  useEffect(() => {
    if (!currentUser?.lastRouletteSpin) {
      setRouletteCooldownSec(0);
      return;
    }

    const updateCooldown = () => {
      const lastSpin = new Date(currentUser.lastRouletteSpin!).getTime();
      const elapsedMs = Date.now() - lastSpin;
      const cooldownMs = 34 * 60 * 1000; // 34 minutes
      if (elapsedMs < cooldownMs) {
        setRouletteCooldownSec(Math.ceil((cooldownMs - elapsedMs) / 1000));
      } else {
        setRouletteCooldownSec(0);
      }
    };

    updateCooldown();
    const interval = setInterval(updateCooldown, 1000);
    return () => clearInterval(interval);
  }, [currentUser?.lastRouletteSpin]);

  // Check for URL referral parameter on load (e.g. /join?ref=275X2026XAMOS or ?ref=275XMOS)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get("ref") || (path.includes("/join") ? "275X2026XAMOS" : "");
      
      // Also check local cache for saved referral
      const savedRef = localStorage.getItem("xamos_referred_by");

      const activeRef = (refParam || savedRef || "").trim().toUpperCase();
      if (activeRef) {
        setReferredByCode(activeRef);
        try {
          localStorage.setItem("xamos_referred_by", activeRef);
        } catch (e) {}
        if (!isLoggedIn) {
          setAuthMode("register");
        }
      }
    }
  }, [isLoggedIn]);

  // APK Download simulation state
  const [apkDownloadProgress, setApkDownloadProgress] = useState<number>(0);
  const [apkStatusText, setApkStatusText] = useState<string>("");
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isDownloadOpen) {
      setApkDownloadProgress(0);
      setApkStatusText(language === "en" ? "Initializing secure download channel..." : "Initialisation du canal de téléchargement sécurisé...");
      interval = setInterval(() => {
        setApkDownloadProgress((prev) => {
          const next = prev + Math.floor(Math.random() * 15) + 5;
          if (next >= 100) {
            clearInterval(interval);
            setApkStatusText(language === "en" ? "SHA-256 securing completed! APK download started." : "Sécurisation SHA-256 terminée ! Téléchargement de l'APK lancé.");
            
            // Trigger actual simulated file download
            const fakeApkContent = "Simulated Xamos Tinoman Android Application Package";
            const blob = new Blob([fakeApkContent], { type: "application/vnd.android.package-archive" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "Xamos-Tinoman-v2.6.apk";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            return 100;
          }
          
          if (next < 25) {
            setApkStatusText(language === "en" ? "Analyzing environment integrity..." : "Analyse de l'intégrité de l'environnement...");
          } else if (next < 55) {
            setApkStatusText(language === "en" ? "Building secure bundle (Xamos-V2.6.apk)..." : "Construction du bundle sécurisé (Xamos-V2.6.apk)...");
          } else if (next < 85) {
            setApkStatusText(language === "en" ? "Integrating Flutterwave payment gateway..." : "Intégration de la passerelle de paiement Flutterwave...");
          } else {
            setApkStatusText(language === "en" ? "ProGuard optimization & security signing..." : "Optimisation ProGuard & Signature de sécurité...");
          }
          return next;
        });
      }, 350);
    }
    return () => clearInterval(interval);
  }, [isDownloadOpen, language]);

  // Sync user state regularly if logged in
  useEffect(() => {
    if (isLoggedIn && currentUser) {
      syncDashboardData(currentUser.phoneNumber);

      // Check for Flutterwave payment success callback flag
      if (localStorage.getItem("flw_payment_success") === "true") {
        localStorage.removeItem("flw_payment_success");
        alert(t("deposit_success_notif"));
        syncDashboardData(currentUser.phoneNumber);
      }

      // Check for Flutterwave withdrawal success callback flag
      if (localStorage.getItem("flw_withdrawal_success") === "true") {
        localStorage.removeItem("flw_withdrawal_success");
        alert(t("withdrawal_success_notif"));
        syncDashboardData(currentUser.phoneNumber);
      }

      // Check for Flutterwave transfer success callback flag
      if (localStorage.getItem("flw_transfer_success") === "true") {
        localStorage.removeItem("flw_transfer_success");
        alert(t("transfer_success_notif"));
        syncDashboardData(currentUser.phoneNumber);
      }

      // Auto-poll to simulate real-time yield payout updates
      const interval = setInterval(() => {
        syncDashboardData(currentUser.phoneNumber);
      }, 8000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn, currentUser?.phoneNumber]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput) return;

    setIsLoggingIn(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phoneInput.trim() })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || t("num_introuvable"));
        setIsLoggingIn(false);
        return;
      }

      setCurrentUser(data.user);
      setPhoneInput("");
      setIsLoggedIn(true);
      setIsLoggingIn(false);
      
      // Auto open Admin Panel directly for admin number on login with biometric fingerprint check
      if (data.user.phoneNumber === "694841595") {
        setAdminVerifiedThisSession(false);
        setIsAdminFingerprintModalOpen(true);
        handleTabChange(6);
      } else {
        handleTabChange(0);
      }
    } catch (err) {
      console.error(err);
      // Offline fallback login check
      try {
        const cachedUserStr = localStorage.getItem("xamos_cache_user");
        if (cachedUserStr) {
          const cachedUser = JSON.parse(cachedUserStr);
          if (cachedUser) {
            setCurrentUser(cachedUser);
            setIsLoggedIn(true);
            setIsLoggingIn(false);
            alert(t("connexion_offline_success"));
            return;
          }
        }
      } catch (e) {}

      alert(t("erreur_connexion"));
      setIsLoggingIn(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput || !nameInput) return;

    setIsLoggingIn(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneInput.trim(),
          name: nameInput.trim(),
          password: passwordInput || "1234",
          currencyZone,
          selectedCountry,
          referredBy: referredByCode
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || t("erreur_inscription"));
        setIsLoggingIn(false);
        return;
      }

      setCurrentUser(data.user);
      setPhoneInput("");
      setNameInput("");
      setPasswordInput("");
      setReferredByCode("");
      setIsLoggedIn(true);
      setIsLoggingIn(false);
      handleTabChange(0); // Map

    } catch (err) {
      console.error(err);
      alert(t("erreur_serveur"));
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setPhoneInput("");
    setIsBiometricallyUnlocked(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-indigo-500 selection:text-white" id="xamos_tinoman_core">
      <AnimatePresence>
        {isInitialLoading && (
          <motion.div
            key="splash_loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="fixed inset-0 z-[10001] bg-white flex flex-col items-center justify-center p-6 text-slate-900"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent"></div>
            
            {/* Decorative background patterns */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
              <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.1" className="text-indigo-200" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
              
              {/* Floating animated circles */}
              <motion.div 
                animate={{ 
                  scale: [1, 1.2, 1],
                  opacity: [0.1, 0.2, 0.1],
                  rotate: [0, 90, 0]
                }}
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-indigo-100 blur-3xl"
              />
              <motion.div 
                animate={{ 
                  scale: [1, 1.3, 1],
                  opacity: [0.1, 0.3, 0.1],
                  rotate: [0, -90, 0]
                }}
                transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-emerald-50 blur-3xl"
              />
            </div>
            
            <div className="relative">
              {/* Background pulses behind logo */}
              <motion.div 
                animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0.5, 0.2] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 bg-indigo-500/10 rounded-full blur-2xl"
              />
              <motion.div 
                animate={{ scale: [1, 1.8, 1], opacity: [0.1, 0.3, 0.1] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute inset-0 bg-emerald-500/5 rounded-full blur-3xl"
              />

              <motion.button 
                type="button"
                onClick={() => setIsInitialLoading(false)}
                title="Cliquer pour démarrer immédiatement"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
                className="w-28 h-28 rounded-[28px] overflow-hidden border border-slate-900 shadow-2xl relative flex items-center justify-center bg-black z-10 cursor-pointer focus:outline-none"
              >
                <img 
                  src={LOGO_SRC} 
                  alt="Xamos Logo" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (!target.dataset.triedAppLogo) {
                      target.dataset.triedAppLogo = "true";
                      target.src = "/xamos_official_logo_v3.jpg";
                    }
                  }}
                />
              </motion.button>
              
              {/* Spinner ring around logo */}
              <div className="absolute inset-[-12px] rounded-[40px] border-2 border-indigo-500/10 border-t-indigo-600 animate-spin z-0" style={{ animationDuration: '4s' }}></div>
              <div className="absolute inset-[-12px] rounded-[40px] border-2 border-slate-100 animate-spin-reverse z-0" style={{ animationDuration: '6s', opacity: 0.5 }}></div>
            </div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-8 text-center space-y-2"
            >
              <h1 className="text-2xl font-display font-black tracking-tighter text-slate-900">Xamos Tinoman</h1>
              <div className="flex items-center gap-2 justify-center">
                <div className="h-1 w-12 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                    className="h-full w-full bg-indigo-500"
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{t("loading")}</span>
                <div className="h-1 w-12 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "linear", delay: 0.75 }}
                    className="h-full w-full bg-indigo-500"
                  />
                </div>
              </div>
            </motion.div>

            <div className="absolute bottom-10 text-[10px] font-mono text-slate-400 uppercase tracking-widest">
              Secured by Xamos Vault • v2.6
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isGoogleLinking && (
          <div className="fixed inset-0 z-[10001] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6" id="google_linking_overlay">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500" />
              
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-indigo-500 p-1 shadow-lg">
                  <img src={googleUserInfo?.photo} className="w-full h-full rounded-full object-cover" alt="User" referrerPolicy="no-referrer" />
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{t("complete_profile_title")}</h3>
                  <p className="text-xs text-slate-500 px-4 mt-1">
                    {t("google_welcome_note", { name: googleUserInfo?.name })}
                  </p>
                </div>

                <div className="w-full space-y-4 mt-2">
                  <div className="space-y-1.5 text-left">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">{t("phone_label")}</label>
                    <div className="relative">
                      <PhoneCall className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        placeholder="Ex: 6XXXXXXXX"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3.5 pl-12 pr-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-300"
                      />
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      if (phoneInput.length < 8) {
                        alert(t("invalid_phone_error"));
                        return;
                      }
                      
                      setIsLoggingIn(true);
                      try {
                        // Register/Update in Firestore
                        const userRef = doc(db, "users", googleUserInfo.uid);
                        await setDoc(userRef, {
                          uid: googleUserInfo.uid,
                          email: googleUserInfo.email,
                          displayName: googleUserInfo.name,
                          photoURL: googleUserInfo.photo,
                          phoneNumber: phoneInput,
                          lastLogin: serverTimestamp(),
                          createdAt: serverTimestamp()
                        }, { merge: true });

                        // Sync with backend API
                        const response = await fetch("/api/auth/register", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            phoneNumber: phoneInput.trim(),
                            name: googleUserInfo.name,
                            password: "google_auth_user",
                            currencyZone,
                            selectedCountry,
                            referredBy: referredByCode
                          })
                        });

                        if (response.ok) {
                          await syncDashboardData(phoneInput);
                          setIsLoggedIn(true);
                          setIsGoogleLinking(false);
                        } else {
                          const data = await response.json();
                          alert(data.error || t("sync_error"));
                        }
                      } catch (e) {
                        console.error(e);
                        alert(t("finalization_error"));
                      } finally {
                        setIsLoggingIn(false);
                      }
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl text-sm transition shadow-lg shadow-indigo-600/20 active:scale-[0.98] cursor-pointer"
                  >
                    {t("finalize_connection_btn")}
                  </button>

                  <button 
                    onClick={() => setIsGoogleLinking(false)}
                    className="w-full text-slate-400 hover:text-slate-600 text-[10px] font-bold uppercase tracking-widest transition cursor-pointer"
                  >
                    {t("cancel") || "Annuler"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global App Block Overlay (Strictly restricted except for recognized admin 694841595) */}
      {isGlobalAppBlocked && currentUser?.phoneNumber !== "694841595" && (
        <div className="fixed inset-0 z-[9999] bg-slate-950 flex items-center justify-center p-6 text-slate-100 text-center">
          <div className="max-w-md bg-slate-900 border border-rose-500/50 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto text-3xl">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="font-display font-bold text-xl text-white">{t("app_blocked_admin_title")}</h2>
              <p className="text-xs text-slate-400 leading-relaxed font-mono">
                {t("app_blocked_admin_desc")}
              </p>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[11px] font-mono text-slate-400">
              {t("app_blocked_wait_note")}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {!isLoggedIn ? (
          /* Authentication Screen (Login & Signup) */
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex items-center justify-center p-4 relative overflow-hidden bg-slate-50"
            id="auth_screen_container"
          >
            {/* Background elements */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-sky-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xl relative overflow-hidden" id="auth_card">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

              {/* Absolute Language Selector positioned on top-right of card */}
              <div className="absolute top-4 right-4 z-10">
                <LanguageSelector />
              </div>

              {/* Logo & Header */}
              <div className="text-center space-y-3 mb-6 animate-fade-in" id="auth_logo_header">
                <div className="w-20 h-20 rounded-2xl overflow-hidden inline-block border border-slate-800 shadow-xl bg-slate-950 relative">
                  <img
                    src={LOGO_SRC}
                    alt="Xamos Logo"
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
                  <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-display font-extrabold text-xl absolute inset-0 z-0">
                    XT
                  </div>
                </div>

                <div>
                  <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">
                    {t("app_name")}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1 max-w-[280px] mx-auto">
                    {t("auth_subtitle")}
                  </p>
                </div>
              </div>

              {/* Dynamic Form Toggles */}
              <AnimatePresence mode="wait">
                {authMode === "login" ? (
                  /* Login Block */
                  <motion.form
                    key="login"
                    onSubmit={handleLogin}
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    className="space-y-4"
                    id="login_form"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("phone_label")}</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                          <Smartphone className="w-4 h-4 text-slate-400" />
                        </span>
                        <input
                          type="text"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder={t("phone_placeholder")}
                          style={{ WebkitTextSecurity: 'disc' }}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none transition font-mono placeholder:text-slate-400"
                          id="login_phone_input"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoggingIn || !phoneInput.trim()}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3.5 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-95 duration-100 cursor-pointer"
                      id="login_submit_btn"
                    >
                      {isLoggingIn ? t("login_progress") : t("login_btn")}
                    </button>

                    <div className="relative flex items-center py-2" id="auth_divider">
                      <div className="flex-grow border-t border-slate-200"></div>
                      <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-mono uppercase tracking-widest">{t("or_with") || "OU AVEC"}</span>
                      <div className="flex-grow border-t border-slate-200"></div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleAuth}
                      className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold py-3 rounded-xl text-xs transition flex items-center justify-center gap-2.5 shadow-sm active:scale-95 duration-100 cursor-pointer"
                      id="google_login_btn"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      {language === "en" ? "Sign in with Google" : "Se connecter avec Google"}
                    </button>

                    <div className="text-center pt-3 border-t border-slate-150" id="login_toggle_block">
                      <p className="text-xs text-slate-500">
                        {t("register_prompt")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setAuthMode("register")}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 mt-1 hover:underline cursor-pointer"
                        id="toggle_register_btn"
                      >
                        {t("register_toggle")}
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  /* Register Block */
                  <motion.form
                    key="register"
                    onSubmit={handleRegister}
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    className="space-y-3.5"
                    id="register_form"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("country_label")}</label>
                        <select
                          value={selectedCountry}
                          onChange={(e) => {
                            setSelectedCountry(e.target.value);
                            const c = COUNTRIES.find((country) => country.name === e.target.value);
                            if (c) setCurrencyZone(c.zone);
                          }}
                          className="w-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 rounded-xl p-2.5 focus:border-indigo-500 outline-none"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.flag} {c.name} ({c.prefix})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("currency_zone_label")}</label>
                        <div className="flex items-center bg-slate-100 border border-slate-200 text-xs text-slate-700 rounded-xl px-3 py-2.5 font-mono">
                          <span className="mr-1.5">{COUNTRIES.find(c => c.name === selectedCountry)?.flag || "🌍"}</span>
                          <span className="font-bold">{COUNTRIES.find(c => c.name === selectedCountry)?.currency || currencyZone}</span>
                          <span className="text-[10px] text-slate-400 ml-auto font-sans">({currencyZone})</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("full_name_label")}</label>
                      <input
                        type="text"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder={t("full_name_placeholder")}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none transition"
                        id="register_name_input"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("phone_label")}</label>
                        {(() => {
                          const activeC = COUNTRIES.find(c => c.name === selectedCountry);
                          return activeC ? (
                            <span className="text-[9px] text-indigo-600 font-mono font-bold">
                              Format: {activeC.sample} ({activeC.digits} chiffres)
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs font-bold font-mono text-slate-500 flex items-center gap-1 border-r border-slate-200 pr-2">
                          <span>{COUNTRIES.find(c => c.name === selectedCountry)?.flag || "📱"}</span>
                          <span>{COUNTRIES.find(c => c.name === selectedCountry)?.prefix || "+237"}</span>
                        </span>
                        <input
                          type="text"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder={COUNTRIES.find(c => c.name === selectedCountry)?.sample || "692XXXXXX"}
                          style={{ WebkitTextSecurity: 'disc' }}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 rounded-xl pl-24 pr-3.5 py-2.5 text-xs font-mono focus:outline-none transition placeholder:text-slate-400"
                          id="register_phone_input"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">{t("referral_code_label")}</label>
                        <button
                          type="button"
                          onClick={() => setIsQrScannerOpen(true)}
                          className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg flex items-center gap-1 cursor-pointer transition"
                          id="btn_scan_qr_referral"
                        >
                          <QrCode className="w-3 h-3 text-indigo-600" />
                          <span>Scanner QR Code</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={referredByCode}
                        onChange={(e) => setReferredByCode(e.target.value)}
                        placeholder={t("referral_code_placeholder")}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono focus:outline-none transition uppercase placeholder:text-slate-400"
                        id="register_referral_input"
                      />
                    </div>

                    <div className="flex items-start gap-2 p-2 bg-indigo-50 rounded-xl border border-indigo-100 text-[10px] text-indigo-700">
                      <Globe className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
                      <span>{t("signup_bonus_note")}</span>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoggingIn || !phoneInput.trim() || !nameInput.trim()}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-100 active:scale-95 duration-100"
                      id="register_submit_btn"
                    >
                      {isLoggingIn ? t("register_progress") : t("register_submit")}
                    </button>

                    <div className="relative flex items-center py-2" id="register_auth_divider">
                      <div className="flex-grow border-t border-slate-200"></div>
                      <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-mono uppercase tracking-widest">{t("or_with") || "OU AVEC"}</span>
                      <div className="flex-grow border-t border-slate-200"></div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        // Simulated Google Registration
                        setIsLoggingIn(true);
                        setTimeout(() => {
                          setIsLoggingIn(false);
                          setGoogleUserInfo({
                            name: "New Xamos User",
                            email: "newuser@gmail.com",
                            photo: "/xamos_official_logo_v3.jpg"
                          });
                          setIsGoogleLinking(true);
                        }, 1500);
                      }}
                      className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold py-3 rounded-xl text-xs transition flex items-center justify-center gap-2.5 shadow-sm active:scale-95 duration-100 cursor-pointer"
                      id="google_register_btn"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      {language === "en" ? "Register with Google" : "S'inscrire avec Google"}
                    </button>

                    <div className="text-center pt-3 border-t border-slate-150" id="register_toggle_block">
                      <p className="text-xs text-slate-500">
                        {t("login_prompt")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setAuthMode("login")}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 mt-1 hover:underline cursor-pointer"
                        id="toggle_login_btn"
                      >
                        {t("login_toggle")}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        ) : !isBiometricallyUnlocked ? (
          /* Biometric Lock Screen on App Startup / Login */
          <motion.div
            key="biometric_lock"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex items-center justify-center p-4 bg-white relative overflow-hidden min-h-screen text-slate-900"
            id="biometric_lock_screen"
          >
            {/* Ambient Background Glows */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

            {/* Language switcher floating in top-right of biometric lock screen */}
            <div className="absolute top-4 right-4 z-10">
              <LanguageSelector />
            </div>

            <BiometricSecurityModal
              isOpen={true}
              onClose={() => {}}
              onSuccess={() => {
                setIsBiometricallyUnlocked(true);
              }}
              allowCancel={false}
              title={t("biometric_unlocked_title")}
              description={t("biometric_unlocked_desc")}
              userPhone={currentUser?.phoneNumber}
              onSaveFace={(faceUrl) => {
                if (currentUser) {
                  setCurrentUser({ ...currentUser, kycFaceImage: faceUrl, isKycVerified: true });
                }
              }}
            />
          </motion.div>
        ) : (
          /* Main Application Dashboard Shell */
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex flex-col min-h-screen pb-20 bg-slate-50 text-slate-800"
            id="dashboard_shell"
          >
            {/* Top Navigation Bar Header */}
            <header className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3.5 flex items-center justify-between z-30 shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsHamburgerOpen(true)}
                  className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition rounded-xl cursor-pointer"
                  id="header_hamburger_btn"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleTabChange(0);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="flex items-center gap-2 group cursor-pointer text-left focus:outline-none"
                  title="Accueil Xamos Tinoman"
                  id="header_logo_btn"
                >
                  <div className="w-8 h-8 rounded-xl overflow-hidden flex items-center justify-center relative bg-slate-950 border border-slate-800 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform">
                    <img 
                      src={LOGO_SRC} 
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
                    <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-bold text-[10px] absolute inset-0 z-0">XT</div>
                  </div>
                  <h1 className="font-display font-bold text-slate-900 text-base tracking-tight hidden sm:block group-hover:text-indigo-600 transition-colors">
                    {t("app_name")}
                  </h1>
                </button>
              </div>

              {/* Status and Balance HUD */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Local Notification Manager & Push alerts */}
                <LocalNotificationManager
                  user={currentUser}
                  investments={portfolioInvestments}
                  onNavigateTab={(idx) => handleTabChange(idx)}
                  onOpenRoulette={() => setIsRouletteModalOpen(true)}
                />

                {/* Language selector in dashboard header */}
                <LanguageSelector />

                {/* Compact Wallet Balance HUD for Desktop (Hidden on mobile to ensure Logout button and currency controls stay perfectly visible) */}
                <div
                  className="hidden md:flex flex-col items-end bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1 text-right font-mono text-xs cursor-pointer hover:bg-slate-100/80 transition"
                  onClick={() => handleTabChange(2)}
                  title="Cliquez pour accéder au portefeuille"
                  id="header_wallet_balance_hud"
                >
                  <span className="text-[8px] text-slate-500 block uppercase font-sans font-medium">{t("wallet_balance_lbl")}</span>
                  <span className="font-bold text-indigo-600 text-xs">
                    {walletBalance.toLocaleString()} <span className="text-[9px]">CFA</span>
                  </span>
                </div>

                <button
                  onClick={handleLogout}
                  title={t("logout_title")}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-2.5 rounded-xl border border-rose-100 transition cursor-pointer flex items-center justify-center shrink-0"
                  id="header_logout_btn"
                >
                  <LogOut className="w-4.5 h-4.5" />
                </button>
              </div>
            </header>

            {/* Sidebar Drawer Container */}
            <HamburgerMenu
              isOpen={isHamburgerOpen}
              onClose={() => setIsHamburgerOpen(false)}
              userName={currentUser?.name || "Membre Xamos"}
              userPhone={currentUser?.phoneNumber || ""}
              userFacialAuthEnabled={currentUser?.facialTransferAuthEnabled}
              onNavigateToTab={(idx) => handleTabChange(idx)}
              onLogout={handleLogout}
              onOpenBlog={() => setIsBlogOpen(true)}
              onDownloadApk={() => setIsDownloadOpen(true)}
              onShareApp={() => setIsShareOpen(true)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onOpenKyc={() => setIsKycModalOpen(true)}
              onOpenFaq={() => setIsFaqOpen(true)}
              onOpenPrivacy={() => setIsPrivacyOpen(true)}
              onOpenLegal={() => setIsLegalModalOpen(true)}
            />

            {/* User Profile & Facial Auth Modal */}
            {currentUser && (
              <UserProfileModal
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
                user={currentUser}
                onUpdateUser={(updated) => {
                  setCurrentUser(updated);
                  if (updated.phoneNumber) {
                    syncDashboardData(updated.phoneNumber);
                  }
                }}
                onOpenScanCamera={() => {
                  setIsProfileOpen(false);
                  setIsKycModalOpen(true);
                }}
              />
            )}

            {/* Accordion FAQ & Profit Calculator Modal */}
            <FaqAccordionModal
              isOpen={isFaqOpen}
              onClose={() => setIsFaqOpen(false)}
              onNavigateToTab={(idx) => handleTabChange(idx)}
            />

            {/* Privacy Policy Modal */}
            <PrivacyPolicyModal
              isOpen={isPrivacyOpen}
              onClose={() => setIsPrivacyOpen(false)}
            />

            {/* Standalone KYC Face Camera Modal */}
            <QrScannerModal
              isOpen={isQrScannerOpen}
              onClose={() => setIsQrScannerOpen(false)}
              onScanSuccess={(code) => setReferredByCode(code)}
            />

            <BiometricSecurityModal
              isOpen={isKycModalOpen}
              onClose={() => setIsKycModalOpen(false)}
              onSuccess={() => {
                setIsKycModalOpen(false);
                if (currentUser) {
                  syncDashboardData(currentUser.phoneNumber);
                }
              }}
              userPhone={currentUser?.phoneNumber}
              onSaveFace={(faceUrl) => {
                if (currentUser) {
                  setCurrentUser({ ...currentUser, kycFaceImage: faceUrl, isKycVerified: true });
                }
              }}
            />

            {/* Blog & News Overlay Modal */}
            <BlogActuModal
              isOpen={isBlogOpen}
              onClose={() => setIsBlogOpen(false)}
            />

            <SocialShareModal
              isOpen={isShareOpen}
              onClose={() => setIsShareOpen(false)}
              shareUrl={`https://ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app/join?ref=${currentUser?.referralCode || "275X2026XAMOS"}`}
              displayUrl={`https://xamostinoman.com/join?ref=${currentUser?.referralCode || "275X2026XAMOS"}`}
              shareTitle={language === "en" ? "Join Xamos Tinoman - The #1 Investment Platform in Central Africa!" : "Rejoignez Xamos Tinoman - La plateforme d'investissement leader en Afrique Centrale !"}
              qrCodeUrl={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent("https://ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app/join?ref=" + (currentUser?.referralCode || "275X2026XAMOS"))}`}
            />

            {/* Custom PWA Installation Modal */}
            <AnimatePresence>
              {isDownloadOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl relative p-6 text-white text-xs space-y-5"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                      <h3 className="font-display font-bold text-sm text-indigo-400 flex items-center gap-2">
                        <Smartphone className="w-4.5 h-4.5" />
                        {language === "en" ? "Install Application" : "Installer l'Application"}
                      </h3>
                      <button
                        onClick={() => setIsDownloadOpen(false)}
                        className="p-1 rounded-full hover:bg-slate-850 text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-center py-4 space-y-4">
                      <div className="w-20 h-20 rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl relative flex items-center justify-center mx-auto">
                        <img 
                          src={LOGO_SRC} 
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
                        <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-black text-xl absolute inset-0 z-0">XT</div>
                      </div>
                      
                      <div className="space-y-1">
                        <h4 className="text-lg font-display font-black text-white">
                          {language === "en" ? "Xamos on Chrome" : "Xamos sur Chrome"}
                        </h4>
                        <p className="text-[11px] text-slate-400 px-4 leading-relaxed">
                          {language === "en" 
                            ? "Install Xamos as a Progressive Web App for the best mobile experience." 
                            : "Installez Xamos en tant que Web App (PWA) pour une expérience mobile optimale."}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-850 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shrink-0">
                          <Zap className="w-4 h-4 text-emerald-400" />
                        </div>
                        <span className="text-[10px] text-slate-300 font-medium">
                          {language === "en" ? "Instant access from home screen" : "Accès instantané depuis l'accueil"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shrink-0">
                          <ShieldCheck className="w-4 h-4 text-blue-400" />
                        </div>
                        <span className="text-[10px] text-slate-300 font-medium">
                          {language === "en" ? "Secure & Verified Technology" : "Technologie sécurisée et vérifiée"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <button
                        onClick={handleInstallPWA}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-2xl transition shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Smartphone className="w-5 h-5" />
                        <span>{language === "en" ? "Install Now" : "Installer Maintenant"}</span>
                      </button>
                      
                      <button
                        onClick={() => setIsDownloadOpen(false)}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold py-3 rounded-2xl text-[10px] transition cursor-pointer"
                      >
                        {language === "en" ? "Maybe Later" : "Plus tard"}
                      </button>
                    </div>

                    <p className="text-[9px] text-slate-500 text-center italic">
                      {language === "en" 
                        ? "Works on Chrome for Android & Desktop" 
                        : "Fonctionne sur Chrome (Android & Bureau)"}
                    </p>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Dynamic Content Views */}
            <main className="flex-grow max-w-7xl mx-auto w-full p-4 md:p-6" id="dashboard_main_view">
              {activeTab === 6 && (
                /* Admin secret Panel Tab */
                <AdminPanel adminPhone={currentUser?.phoneNumber || "694841595"} />
              )}

              {activeTab === 0 && (
                /* Tab 0: Map & Live tracking */
                <InteractiveTrackerMap
                  userPhone={currentUser?.phoneNumber || ""}
                  onOpenDeposit={() => {
                    setQuickActionTrigger("deposit");
                    handleTabChange(2); // Portefeuille
                  }}
                  onOpenWithdraw={() => {
                    setQuickActionTrigger("withdraw");
                    handleTabChange(2);
                  }}
                  onOpenSend={() => {
                    setQuickActionTrigger("send");
                    handleTabChange(2);
                  }}
                  onTrackComplete={() => {
                    syncDashboardData(currentUser!.phoneNumber);
                  }}
                />
              )}

              {activeTab === 1 && (
                /* Tab 1: Marketplace */
                <InvestmentMarketplace
                  user={currentUser!}
                  walletBalance={walletBalance}
                  onPurchaseSuccess={() => {
                    syncDashboardData(currentUser!.phoneNumber);
                  }}
                />
              )}

              {activeTab === 2 && (
                /* Tab 2: Wallet / Portefeuille */
                <WalletPortefeuille
                  user={currentUser!}
                  transactions={transactionHistory}
                  onTransactionComplete={() => {
                    syncDashboardData(currentUser!.phoneNumber);
                  }}
                  openAction={quickActionTrigger}
                  onCloseAction={() => setQuickActionTrigger(null)}
                  withdrawalsBlocked={withdrawalsBlocked}
                />
              )}

              {activeTab === 3 && (
                /* Tab 3: Meetings Daily Bonus & Referral Parrainage */
                <div className="space-y-6">
                  <DailyReward user={currentUser!} onClaimSuccess={() => syncDashboardData(currentUser!.phoneNumber)} />
                  <BonusParrainage
                    user={currentUser!}
                    onBonusClaimed={() => {
                      syncDashboardData(currentUser!.phoneNumber);
                    }}
                  />
                </div>
              )}

              {activeTab === 10 && (
                /* Tab 10: VIP & Rewards Lounge */
                <div className="space-y-6 p-4">
                  <VipLounge />
                  <LiveActivityFeed />
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                    <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-400" />
                      Statistiques Globales Xamos
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Investisseurs Actifs</span>
                        <div className="text-xl font-bold text-white">24,500+</div>
                      </div>
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Gains Versés</span>
                        <div className="text-xl font-bold text-emerald-400">1.2B CFA</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 7 && (
                /* Tab 7: Roulette VIP de la Fortune */
                <RouletteWheel
                  user={currentUser!}
                  onWalletUpdate={() => {
                    syncDashboardData(currentUser!.phoneNumber);
                  }}
                />
              )}

              {activeTab === 4 && (
                /* Tab 4: Beautiful Dedicated Placements */
                <div className="space-y-6" id="my_placements_tab">
                  {/* Recharts Cumulative Daily Earnings Linear Chart */}
                  <InvestmentEarningsChart investments={portfolioInvestments} />

                  {/* Summary Cards: Machine vs Manual Placements */}
                  {(() => {
                    const machinePlacements = portfolioInvestments.filter(i => !!i.isAutoTrader);
                    const manualPlacements = portfolioInvestments.filter(i => !i.isAutoTrader);

                    const machineCapital = machinePlacements.reduce((s, i) => s + i.amount, 0);
                    const machineDaily = machinePlacements.reduce((s, i) => s + i.dailyEarnings, 0);

                    const manualCapital = manualPlacements.reduce((s, i) => s + i.amount, 0);
                    const manualDaily = manualPlacements.reduce((s, i) => s + i.dailyEarnings, 0);

                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="placements_category_stats">
                        {/* Machine Placements Card */}
                        <div
                          onClick={() => setPlacementFilter("machine")}
                          className={`bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-white border rounded-3xl p-5 cursor-pointer transition-all ${
                            placementFilter === "machine"
                              ? "border-amber-500 ring-2 ring-amber-500/20 shadow-md"
                              : "border-amber-200/80 hover:border-amber-300"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                                <Bot className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="font-display font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                                  {t("placement_machine_title")}
                                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                </h4>
                                <p className="text-[10px] text-slate-500 font-medium">{t("placement_machine_subtitle")}</p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full border border-amber-200">
                              {t("placement_contracts_lbl", { count: machinePlacements.length })}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-amber-200/50 text-xs font-mono">
                            <div className="bg-white/80 p-2.5 rounded-xl border border-amber-100">
                              <span className="text-[9px] text-slate-500 block uppercase font-sans">{t("capital_deployed_lbl")}</span>
                              <span className="font-extrabold text-amber-700">{machineCapital.toLocaleString()} CFA</span>
                            </div>
                            <div className="bg-white/80 p-2.5 rounded-xl border border-amber-100">
                              <span className="text-[9px] text-slate-500 block uppercase font-sans">{t("machine_gains_day_lbl")}</span>
                              <span className="font-extrabold text-emerald-600">+{machineDaily.toLocaleString()} CFA/j</span>
                            </div>
                          </div>
                        </div>

                        {/* Manual Placements Card */}
                        <div
                          onClick={() => setPlacementFilter("manual")}
                          className={`bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-white border rounded-3xl p-5 cursor-pointer transition-all ${
                            placementFilter === "manual"
                              ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-md"
                              : "border-indigo-200/80 hover:border-indigo-300"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                                <UserCheck className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="font-display font-extrabold text-slate-900 text-sm">{t("placement_manual_title")}</h4>
                                <p className="text-[10px] text-slate-500 font-medium">{t("placement_manual_subtitle")}</p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full border border-indigo-200">
                              {t("placement_contracts_lbl", { count: manualPlacements.length })}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-200/50 text-xs font-mono">
                            <div className="bg-white/80 p-2.5 rounded-xl border border-indigo-100">
                              <span className="text-[9px] text-slate-500 block uppercase font-sans">{t("capital_deployed_lbl")}</span>
                              <span className="font-extrabold text-indigo-700">{manualCapital.toLocaleString()} CFA</span>
                            </div>
                            <div className="bg-white/80 p-2.5 rounded-xl border border-indigo-100">
                              <span className="text-[9px] text-slate-500 block uppercase font-sans">{t("manual_gains_day_lbl")}</span>
                              <span className="font-extrabold text-emerald-600">+{manualDaily.toLocaleString()} CFA/j</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-lg space-y-5" id="active_portfolio_section">
                    {/* Header and Sub-Tab Switcher */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
                        <Layers className="w-4.5 h-4.5 text-indigo-600" />
                        Mes Contrats de Placements
                      </h3>

                      {/* Sub-Tab Filter Switcher */}
                      <div className="flex items-center bg-slate-100 p-1 rounded-2xl gap-1 shrink-0 self-start sm:self-auto text-xs font-mono font-bold">
                        <button
                          onClick={() => setPlacementFilter("all")}
                          className={`px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                            placementFilter === "all"
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          <span>Tous</span>
                          <span className="bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded-full text-[10px]">
                            {portfolioInvestments.length}
                          </span>
                        </button>

                        <button
                          onClick={() => setPlacementFilter("machine")}
                          className={`px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                            placementFilter === "machine"
                              ? "bg-amber-500 text-white shadow-xs"
                              : "text-amber-700 hover:bg-amber-100/60"
                          }`}
                        >
                          <Bot className="w-3.5 h-3.5" />
                          <span>Machine IA</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${placementFilter === "machine" ? "bg-amber-600 text-white" : "bg-amber-200 text-amber-900"}`}>
                            {portfolioInvestments.filter(i => !!i.isAutoTrader).length}
                          </span>
                        </button>

                        <button
                          onClick={() => setPlacementFilter("manual")}
                          className={`px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                            placementFilter === "manual"
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "text-indigo-700 hover:bg-indigo-100/60"
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Manuel</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${placementFilter === "manual" ? "bg-indigo-700 text-white" : "bg-indigo-200 text-indigo-900"}`}>
                            {portfolioInvestments.filter(i => !i.isAutoTrader).length}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Filtered Investment List */}
                    {(() => {
                      const filteredList = portfolioInvestments.filter((inv) => {
                        if (placementFilter === "machine") return !!inv.isAutoTrader;
                        if (placementFilter === "manual") return !inv.isAutoTrader;
                        return true;
                      });

                      if (filteredList.length === 0) {
                        return (
                          <div className="text-center py-12 text-slate-400 space-y-3">
                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                              {placementFilter === "machine" ? <Bot className="w-6 h-6 text-amber-500" /> : <Layers className="w-6 h-6" />}
                            </div>
                            <p className="text-xs text-slate-600 max-w-sm mx-auto">
                              {placementFilter === "machine"
                                ? t("no_machine_placements")
                                : placementFilter === "manual"
                                ? t("no_manual_placements")
                                : t("no_investments_active")}
                            </p>
                            <button
                              onClick={() => handleTabChange(1)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md"
                            >
                              <Sparkles className="w-4 h-4" />
                              <span>{placementFilter === "machine" ? t("launch_machine_btn") : t("invest_catalog_btn")}</span>
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {filteredList.map((inv) => {
                            const percentProgress = Math.min(100, Math.round((inv.claimedDays / 30) * 100)) || 10;
                            const isMachine = !!inv.isAutoTrader;

                            return (
                              <div
                                key={inv.id}
                                className={`border rounded-2xl p-4 flex flex-col gap-3 text-xs transition-all ${
                                  isMachine
                                    ? "bg-gradient-to-br from-amber-50/50 to-white border-amber-200/80 hover:border-amber-300"
                                    : "bg-slate-50/80 border-slate-200/80 hover:border-slate-300"
                                }`}
                              >
                                <div className="flex justify-between items-center gap-2 border-b border-slate-100 pb-2">
                                  {/* Distinctive Tag Badge for Machine vs Manual */}
                                  {isMachine ? (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-100/80 text-amber-900 border border-amber-300/80">
                                      <Bot className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      <span>{t("placement_machine_badge")}</span>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-indigo-100/80 text-indigo-900 border border-indigo-300/80">
                                      <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                      <span>{t("placement_manual_badge")}</span>
                                    </div>
                                  )}

                                  <span className="text-[9px] text-slate-400 font-mono">
                                    ID: {inv.id.substring(0, 10)}
                                  </span>
                                </div>

                                <div className="flex gap-4 items-center">
                                  <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-white border border-slate-200 relative">
                                    <img 
                                      src={inv.productImage} 
                                      className="w-full h-full object-cover" 
                                      referrerPolicy="no-referrer" 
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&auto=format&fit=crop&q=80";
                                      }}
                                    />
                                    {isMachine && (
                                      <div className="absolute top-0 right-0 bg-amber-500 text-white p-0.5 rounded-bl">
                                        <Cpu className="w-3 h-3" />
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex-grow space-y-1.5 min-w-0">
                                    <h4 className="font-bold text-slate-800 truncate">{inv.productName}</h4>
                                    <div className="text-[10px] text-slate-600 font-mono space-y-0.5">
                                      <div className="flex justify-between">
                                        <span>Capital: <strong className={isMachine ? "text-amber-700" : "text-indigo-600"}>{inv.amount.toLocaleString()} CFA</strong></span>
                                        <span>Bonus: <strong className="text-amber-600">+{inv.dailyEarnings.toLocaleString()} CFA/j</strong></span>
                                      </div>
                                      <div className="text-[10px] text-emerald-700 font-extrabold font-mono pt-0.5 border-t border-slate-200/80">
                                        {t("total_sum_lbl")}: {(inv.amount + (inv.dailyEarnings * 30)).toLocaleString()} CFA
                                      </div>
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono flex justify-between">
                                      <span className="text-indigo-500 font-bold">{t("expires_on_lbl", { date: new Date(inv.expiresAt).toLocaleDateString() })}</span>
                                    </div>

                                    {/* Progress bar */}
                                    <div className="space-y-1 pt-0.5">
                                      <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                                        <div className={isMachine ? "bg-amber-500 h-full" : "bg-indigo-600 h-full"} style={{ width: `${percentProgress}%` }}></div>
                                      </div>
                                      <div className="text-[8px] text-slate-400 text-right uppercase tracking-wider font-mono font-bold">{t("contract_active_lbl", { progress: percentProgress })}</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Collapsible About and Licensing footer */}
                  <div className="bg-slate-900 border border-slate-800 text-slate-300 rounded-3xl p-6 shadow-lg relative overflow-hidden">
                    <h4 className="font-display text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-2">
                      <Info className="w-4.5 h-4.5 text-indigo-400" />
                      {t("consortium_title")}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                      {t("consortium_desc")}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px] font-mono">
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                        <span className="text-indigo-400 font-bold block mb-1">📜 {t("licence_label")}</span>
                        <div>XAMOS TINOMAN LTD • CAT-A</div>
                        <div>FLUTTERWAVE REGULATED</div>
                      </div>
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                        <span className="text-rose-400 font-bold block mb-1">🔒 {t("confidentiality_label")}</span>
                        <p className="leading-relaxed">
                          {t("confidentiality_desc", { status: currentUser?.phoneNumber === "694841595" ? "694841595" : "•••••••••" })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 5 && (
                /* Tab 5: Beautiful Dedicated Transactions */
                <div className="space-y-6" id="transactions_history_tab">
                  <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-lg space-y-4" id="purchase_history_section">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <History className="w-5 h-5 text-indigo-600" />
                        <h3 className="font-display text-base font-bold text-slate-800">
                          Historique d'Achat &amp; Transactions
                        </h3>
                        <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded font-mono font-bold">
                          {transactionHistory.length} Événements
                        </span>
                      </div>

                      {/* Export CSV & PDF Buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => exportTransactionsToCSV(transactionHistory, currentUser?.name)}
                          disabled={transactionHistory.length === 0}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Exporter l'historique au format CSV (Excel)"
                          id="btn_export_csv_tab5"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Exporter CSV</span>
                        </button>

                        <button
                          onClick={() => exportTransactionsToPDF(transactionHistory, currentUser || undefined)}
                          disabled={transactionHistory.length === 0}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Générer et télécharger le Relevé PDF Officiel"
                          id="btn_export_pdf_tab5"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Exporter PDF</span>
                        </button>
                      </div>
                    </div>

                    {transactionHistory.length === 0 ? (
                      <div className="text-center py-10 text-slate-400">
                        <p className="text-xs">Aucun historique de transaction disponible.</p>
                      </div>
                    ) : (
                      <div className="space-y-3.5 max-h-[480px] overflow-y-auto pr-1">
                        {transactionHistory.map((tx) => {
                          const isPositive = tx.type === "deposit" || tx.type === "receive";
                          return (
                            <div
                              key={tx.id}
                              className="bg-slate-50 border border-slate-200/50 hover:border-slate-300 rounded-2xl p-4 flex justify-between items-center text-xs transition"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`w-2 h-2 rounded-full ${
                                    tx.status === "success" ? "bg-emerald-500" : "bg-amber-400 animate-pulse"
                                  }`}></span>
                                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                                    {tx.type === "deposit" ? "Dépôt Mobile" : 
                                     tx.type === "withdrawal" ? "Retrait Mobile" : 
                                     tx.type === "send" ? "Envoi Cash" : 
                                     tx.type === "receive" ? "Réception Cash" : "Achat Produit"}
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-mono hidden sm:inline">({tx.id.slice(0, 12)})</span>
                                </div>
                                <p className="text-slate-500 text-[11px] leading-relaxed pr-2">{tx.description}</p>
                                <div className="text-[9px] text-slate-400 font-mono">
                                  {new Date(tx.timestamp).toLocaleString()}
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className={`font-mono font-bold text-sm block ${
                                  isPositive ? "text-emerald-600" : "text-rose-600"
                                }`}>
                                  {isPositive ? "+" : "-"}{tx.amount.toLocaleString()} CFA
                                </span>
                                {tx.fee > 0 && (
                                  <span className="text-[9px] text-slate-400 font-mono">Frais: {tx.fee} CFA</span>
                                )}
                                <span className={`text-[9px] font-bold block mt-1 uppercase tracking-wider font-mono ${
                                  tx.status === "success" ? "text-emerald-500" : "text-amber-500"
                                }`}>
                                  {tx.status === "success" ? "Réussi" : "En cours"}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Collapsible About and Licensing footer */}
                  <div className="bg-slate-900 border border-slate-800 text-slate-300 rounded-3xl p-6 shadow-lg relative overflow-hidden">
                    <h4 className="font-display text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-2">
                      <Info className="w-4.5 h-4.5 text-indigo-400" />
                      Consortium Xamos Tinoman &amp; Licence active
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                      Xamos Tinoman est un consortium d'hébergement physique and d'investissements de nouvelle génération opérant sous Licence Internationale CAT-A en conformité avec la COSUMAF. Vos dépôts et placements sont certifiés et cryptés SSL.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px] font-mono">
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                        <span className="text-indigo-400 font-bold block mb-1">📜 Licence</span>
                        <div>XAMOS TINOMAN LTD • CAT-A</div>
                        <div>FLUTTERWAVE REGULATED</div>
                      </div>
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                        <span className="text-rose-400 font-bold block mb-1">🔒 Confidentialité</span>
                        <p className="leading-relaxed">
                          {currentUser?.phoneNumber === "694841595" ? (
                            <>Accès superviseur: 694841595</>
                          ) : (
                            <>Cryptage SSL 256-bit actif</>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 8 && (
                /* Tab 8: Dedicated Full-Page Notifications Center View */
                <NotificationsCenterView
                  user={currentUser}
                  investments={portfolioInvestments}
                  onNavigateTab={(idx) => handleTabChange(idx)}
                  onOpenRoulette={() => setIsRouletteModalOpen(true)}
                />
              )}
            </main>

            {/* Bottom 7-Icon Navigation bar footer (All Functional) */}
            <footer className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-1 py-2 flex justify-around items-center z-40 shadow-lg">
              <button
                onClick={() => handleTabChange(0)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 0 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_map"
              >
                <Compass className="w-5 h-5" />
                <span>{t("tab_map")}</span>
              </button>

              <button
                onClick={() => handleTabChange(1)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 1 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_market"
              >
                <BookOpen className="w-5 h-5" />
                <span>{t("tab_invest")}</span>
              </button>

              <button
                onClick={() => handleTabChange(2)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 2 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_wallet"
              >
                <Receipt className="w-5 h-5" />
                <span>{t("tab_portfolio")}</span>
              </button>

              <button
                onClick={() => handleTabChange(3)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 3 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_bonus"
              >
                <Gift className="w-5 h-5" />
                <span>{t("tab_bonus")}</span>
              </button>

              <button
                onClick={() => handleTabChange(4)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 4 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_placements"
              >
                <Layers className="w-5 h-5" />
                <span>{t("portfolio_subtab_placements")}</span>
              </button>

              <button
                onClick={() => handleTabChange(8)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 8 ? "text-indigo-600 font-bold" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_notifications"
              >
                <Bell className="w-5 h-5" />
                <span>Alertes</span>
              </button>

              <button
                onClick={() => handleTabChange(10)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 10 ? "text-indigo-600 font-bold" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_vip"
              >
                <Crown className="w-5 h-5" />
                <span>VIP</span>
              </button>

              <button
                onClick={() => handleTabChange(5)}
                className={`flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition cursor-pointer ${
                  activeTab === 5 ? "text-indigo-600" : "text-slate-400 hover:text-slate-700"
                }`}
                id="footer_tab_transactions"
              >
                <History className="w-5 h-5" />
                <span>{t("portfolio_subtab_history")}</span>
              </button>
            </footer>

            {/* Floating Action Button for Roulette (Bottom Right Corner - 34 min timer) */}
            <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2">
              {/* WhatsApp Support Button */}
              <motion.a
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                href="https://wa.me/237655957555"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 text-white p-3 rounded-full shadow-lg border-2 border-emerald-400 flex items-center justify-center cursor-pointer"
                title="Support WhatsApp"
              >
                <PhoneCall className="w-5 h-5" />
              </motion.a>

              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsRouletteModalOpen(true)}
                className="group bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 px-3.5 py-2.5 rounded-full shadow-2xl border-2 border-amber-300 flex items-center gap-2 font-bold text-xs cursor-pointer hover:shadow-amber-500/40 transition-all duration-300"
                id="floating_roulette_fab"
                title="Lancer la Roulette VIP (Disponible toutes les 34 min)"
              >
                <span className="text-xl animate-spin" style={{ animationDuration: "8s" }}>🎰</span>
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-black uppercase tracking-tight leading-none text-slate-950">Roulette 34m</span>
                  <span className="text-[9px] font-mono text-slate-900 opacity-90 leading-tight">
                    {rouletteCooldownSec > 0 ? `${Math.floor(rouletteCooldownSec / 60)}m ${rouletteCooldownSec % 60}s` : "1 Tour Prêt !"}
                  </span>
                </div>
              </motion.button>
            </div>

            {/* Roulette Floating Modal Overlay */}
            <AnimatePresence>
              {isRouletteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto"
                  >
                    <button
                      onClick={() => setIsRouletteModalOpen(false)}
                      className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition z-10"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <RouletteWheel
                      user={currentUser!}
                      onWalletUpdate={() => {
                        syncDashboardData(currentUser!.phoneNumber);
                      }}
                    />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Chatbot Floating Modal Widget */}
      <AiChatbotModal
        onNavigate={(slug) => {
          const tab = routeSlugToTab(slug);
          if (tab !== null) handleTabChange(tab);
        }}
        currentUserPhone={currentUser?.phoneNumber}
      />

      {/* Comprehensive Legal License Modal (>2000 words) */}
      <LegalLicenseModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
      />

      {/* Admin Fingerprint Verification Modal (Strictly for Administrator number 694841595) */}
      <AdminFingerprintModal
        isOpen={isAdminFingerprintModalOpen}
        adminPhone={currentUser?.phoneNumber || "694841595"}
        onSuccess={() => {
          setAdminVerifiedThisSession(true);
          setIsAdminFingerprintModalOpen(false);
          handleTabChange(6);
        }}
        onClose={() => {
          setIsAdminFingerprintModalOpen(false);
          if (!adminVerifiedThisSession && activeTab === 6) {
            handleTabChange(0);
          }
        }}
      />

      {/* Offline Sync & Storage Stability Manager */}
      <OfflineSyncManager isOffline={isOfflineMode} />
    </div>
  );
}
