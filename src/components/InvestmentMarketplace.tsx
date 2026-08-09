  import React, { useState, useEffect, useMemo, useRef } from "react";
  import { Search, Flame, TrendingUp, Calendar, ShoppingBag, Star, Share2, QrCode, Shield, CheckCircle2, X, Download, Smartphone, Info, ChevronDown, ChevronUp, Eye, EyeOff, Globe, Calculator, Cpu, Zap, Sparkles, ArrowRight, Bot, Check, History, Clock, SlidersHorizontal, Filter, ArrowUpDown, Trash2, Wallet, CreditCard, CameraOff } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Product, User } from "../types";
import { useTranslation } from "../contexts/LanguageContext";
import { openFlutterwaveInlineCheckout, FLW_PUBLIC_KEY } from "../utils/flutterwave";
import { SUPPORTED_CURRENCIES, formatCurrencyAmount, getCurrencyZone, convertFromCFA } from "../utils/currency";
import BiometricSecurityModal from "./BiometricSecurityModal";
import SocialShareModal from "./SocialShareModal";

const getCategoryFallbackImage = (category: string = "", name: string = "") => {
  const text = (category + " " + name).toLowerCase();
  if (text.includes("éolien") || text.includes("wind") || text.includes("turbin")) {
    return "https://images.unsplash.com/photo-1548337138-e87d889cc369?w=800&auto=format&fit=crop&q=80";
  }
  if (text.includes("solair") || text.includes("solar")) {
    return "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80";
  }
  if (text.includes("agri") || text.includes("tracteur") || text.includes("moisson") || text.includes("serre")) {
    return "https://images.unsplash.com/photo-1592417817098-8f3d6ef23a28?w=800&auto=format&fit=crop&q=80";
  }
  if (text.includes("industr") || text.includes("machin") || text.includes("robot") || text.includes("cnc")) {
    return "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&auto=format&fit=crop&q=80";
};

interface InvestmentMarketplaceProps {
  user: User;
  onPurchaseSuccess: () => void;
  walletBalance: number;
}

export default function InvestmentMarketplace({
  user,
  onPurchaseSuccess,
  walletBalance
}: InvestmentMarketplaceProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tous");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);
  const [openedViaImage, setOpenedViaImage] = useState<boolean>(false);
  const { t, language } = useTranslation();

  // Search History & Masking state
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("xamos_search_history");
      return saved ? JSON.parse(saved) : ["1000 CFA", "Avocatier", "Ananas", "2000 CFA", "3000 CFA", "Solaire", "Machines Agricoles", t("sort_profitable")];
    } catch {
      return ["1000 CFA", "Avocatier", "Ananas", "2000 CFA", "3000 CFA", "Solaire", "Machines Agricoles", t("sort_profitable")];
    }
  });
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  // Price range filters starting at 1,000 CFA up to unlimited
  const [minPrice, setMinPrice] = useState<number>(1000);
  const [maxPrice, setMaxPrice] = useState<number>(0); // 0 = unlimited
  const [sortOption, setSortOption] = useState<"rentable" | "price_asc" | "price_desc" | "popular">("rentable");

  const addQueryToHistory = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 10);
      try {
        localStorage.setItem("xamos_search_history", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const clearSearchHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem("xamos_search_history");
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectSearchQuery = (query: string) => {
    setSearchQuery(query);
    addQueryToHistory(query);
  };
  
  // Currency selection state
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>(user.currencyZone || "XAF");
  
  // Rating tracking
  const [userRatings, setUserRatings] = useState<Record<number, number>>({});
  
  // Purchase Flow state
  const [showPurchaseModal, setShowPurchaseModal] = useState<boolean>(false);
  const [purchaseMethod, setPurchaseMethod] = useState<"wallet" | "flutterwave">("wallet");
  const [isProcessingPurchase, setIsProcessingPurchase] = useState<boolean>(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState<boolean>(false);
  const [showKycModal, setShowKycModal] = useState<boolean>(false);
  const [isKycDone, setIsKycDone] = useState<boolean>(user.isKycVerified || false);
  
  // Flutterwave payment form state
  const [momoOperator, setMomoOperator] = useState<string>("MTN");
  const [momoNumber, setMomoNumber] = useState<string>(user.phoneNumber);

  // QR Code views
  const [activeQrProduct, setActiveQrProduct] = useState<Product | null>(null);
  const [scannedProductInfo, setScannedProductInfo] = useState<Product | null>(null);
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false);
  const [scannerInput, setScannerInput] = useState<string>("");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      // Fallback is still allowed as simulated scan
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (showScannerModal) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [showScannerModal]);
  const [showShareAppModal, setShowShareAppModal] = useState<boolean>(false);

  // Marketplace Navigation View (Catalog vs Calculator vs Auto-Trader Machine)
  const [activeMarketTab, setActiveMarketTab] = useState<"catalog" | "calculator" | "autotrader">("catalog");

  // Calculator Simulation States
  const [calcCapital, setCalcCapital] = useState<number>(100000);
  const [calcDays, setCalcDays] = useState<number>(30);

  // Auto-Trader Machine Modal States
  const [showAutoTraderModal, setShowAutoTraderModal] = useState<boolean>(false);
  const [autoTraderStep, setAutoTraderStep] = useState<"confirm" | "scanning" | "success">("confirm");
  const [autoTraderProgress, setAutoTraderProgress] = useState<number>(0);
  const [autoTraderMessage, setAutoTraderMessage] = useState<string>("");
  const [autoSelectedProduct, setAutoSelectedProduct] = useState<Product | null>(null);
  const [autoTraderQuantity, setAutoTraderQuantity] = useState<number>(4); // Default 4 products
  const [purchasedAutoProducts, setPurchasedAutoProducts] = useState<Product[]>([]);
  const [autoPurchaseMethod, setAutoPurchaseMethod] = useState<"wallet" | "flutterwave">("wallet");

  // Admin authorization check (Primary Administrator: 694841595)
  const isAdmin = user.phoneNumber.replace(/\s+/g, "") === "694841595";
  const [autoProfitTier, setAutoProfitTier] = useState<"tous" | "faible" | "moyen" | "elevee">("elevee");

  // Admin image deletion handler
  const handleDeleteProductImage = (productId: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80" }
          : p
      )
    );
  };

  // Admin product deletion handler
  const handleDeleteProduct = (productId: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (selectedProduct && selectedProduct.id === productId) {
      setSelectedProduct(null);
    }
  };

  // Find top N distinct products matching selected quantity and profitability tier
  const autoSelectedProductsList = useMemo(() => {
    const sorted = [...products].sort((a, b) => (b.dailyEarnings / b.price) - (a.dailyEarnings / a.price));
    let filtered = sorted;
    if (autoProfitTier === "faible") {
      filtered = sorted.slice(Math.floor(sorted.length * 0.66));
    } else if (autoProfitTier === "moyen") {
      const start = Math.floor(sorted.length * 0.33);
      const end = Math.floor(sorted.length * 0.66);
      filtered = sorted.slice(start, end);
    } else if (autoProfitTier === "elevee") {
      filtered = sorted.slice(0, Math.max(4, Math.floor(sorted.length * 0.33)));
    }
    return filtered.slice(0, Math.min(autoTraderQuantity, filtered.length));
  }, [products, autoTraderQuantity, autoProfitTier]);

  // Combined price & fee for the selected swarm of products
  const autoTotalProductsPrice = useMemo(() => {
    return autoSelectedProductsList.reduce((sum, p) => sum + p.price, 0);
  }, [autoSelectedProductsList]);

  const calcMachineFee = Math.max(2500, Math.round(autoTotalProductsPrice * 0.05));
  const autoTotalCost = autoTotalProductsPrice + calcMachineFee;
  const autoTotalDailyEarnings = autoSelectedProductsList.reduce((sum, p) => sum + p.dailyEarnings, 0);

  // Find products matching budget, sorted by highest daily yield ratio
  const matchingProducts = [...products]
    .filter(p => p.price <= calcCapital * 1.5)
    .sort((a, b) => (b.dailyEarnings / b.price) - (a.dailyEarnings / a.price));

  const bestMatchingProduct = matchingProducts[0] || products[0];

  // Estimated daily earnings from simulation
  const calcDailyRatePct = bestMatchingProduct ? ((bestMatchingProduct.dailyEarnings / bestMatchingProduct.price) * 100) : 4.2;
  const calcDailyEarnings = Math.round((calcCapital * calcDailyRatePct) / 100);
  const calcTotalProfit = calcDailyEarnings * calcDays;
  const calcTotalReturn = calcCapital + calcTotalProfit;

  // Expandable product details state
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({});
  const [showAllModalSpecs, setShowAllModalSpecs] = useState<boolean>(false);

  const toggleExpandCard = (productId: number) => {
    setExpandedCards((prev) => ({ ...prev, [productId]: !prev[productId] }));
  };

  // Pagination / Lazy Loading (to handle 200+ products gracefully in UI)
  const [visibleCount, setVisibleCount] = useState<number>(12);

  // Fetch products from server
  useEffect(() => {
    fetch("/api/products")
      .then((res) => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("API did not return JSON");
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data);
          setSearchQuery(""); // reset to empty to load all
        }
      })
      .catch((err) => console.error("Error loading products:", err));
  }, []);

  // Filter and sort products based on search, category, price range (5000 CFA to unlimited) and profitability
  const filteredProducts = products
    .filter((p) => {
      const matchesSearch = !searchQuery.trim() || 
                            p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = selectedCategory === "Tous" || selectedCategory === "All" || 
                            p.name.toLowerCase().includes(selectedCategory.toLowerCase()) ||
                            p.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
                            ((selectedCategory === "Avocatier & Ananas" || selectedCategory === "Avocado & Pineapple") && (p.name.toLowerCase().includes("avocat") || p.name.toLowerCase().includes("ananas") || p.category.includes("Fruit"))) ||
                            ((selectedCategory === "Solaire" || selectedCategory === "Solar") && (p.name.includes("Solaire") || p.category.includes("Solaire"))) ||
                            ((selectedCategory === "Éolienne" || selectedCategory === "Wind") && (p.name.includes("Éolienne") || p.category.includes("Éolienne") || p.name.includes("Wind"))) ||
                            ((selectedCategory === "Machine Agricole" || selectedCategory === "Agri Machine") && (p.name.includes("Agricole") || p.category.includes("Agricole") || p.name.includes("Tracteur") || p.name.includes("Moisson"))) ||
                            ((selectedCategory === "Industrie" || selectedCategory === "Industrial") && (p.name.includes("Industr") || p.category.includes("Industr") || p.name.includes("Robot") || p.name.includes("CNC"))) ||
                            ((selectedCategory === "Faible" || selectedCategory === "Low") && p.price < 25000) ||
                            ((selectedCategory === "Moyen" || selectedCategory === "Medium") && p.price >= 25000 && p.price < 150000) ||
                            ((selectedCategory === "Élevé" || selectedCategory === "High") && p.price >= 150000);

      const matchesMinPrice = minPrice <= 0 || p.price >= minPrice;
      const matchesMaxPrice = maxPrice <= 0 || p.price <= maxPrice;

      return matchesSearch && matchesCategory && matchesMinPrice && matchesMaxPrice;
    })
    .sort((a, b) => {
      if (sortOption === "rentable") {
        // Daily yield percentage = (dailyEarnings / price)
        return (b.dailyEarnings / b.price) - (a.dailyEarnings / a.price);
      } else if (sortOption === "price_asc") {
        return a.price - b.price;
      } else if (sortOption === "price_desc") {
        return b.price - a.price;
      } else if (sortOption === "popular") {
        return (b.investorsCount || 0) - (a.investorsCount || 0);
      }
      return 0;
    });

  const categories = language === "en" 
    ? ["All", "Avocado & Pineapple", "Solar", "Wind", "Agri Machine", "Industrial", "Low", "Medium", "High"]
    : ["Tous", "Avocatier & Ananas", "Solaire", "Éolienne", "Machine Agricole", "Industrie", "Faible", "Moyen", "Élevé"];

  // Fetch similar products strictly within the same domain/category
  const getSimilarProducts = (product: Product) => {
    if (!product) return [];
    
    // 1. First attempt: exact category match
    let matches = products.filter((p) => p.id !== product.id && p.category === product.category);

    // 2. If fewer than 4, match by domain keyword (Solaire vs Wind vs Agri Machine vs Industrial)
    if (matches.length < 4) {
      const catLow = (product.category || "").toLowerCase();
      const nameLow = (product.name || "").toLowerCase();

      matches = products.filter((p) => {
        if (p.id === product.id) return false;
        const pCat = (p.category || "").toLowerCase();
        const pName = (p.name || "").toLowerCase();

        if (catLow.includes("solaire") || nameLow.includes("solaire") || nameLow.includes("solar")) {
          return pCat.includes("solaire") || pName.includes("solaire") || pName.includes("solar");
        }
        if (catLow.includes("éolien") || catLow.includes("eolien") || nameLow.includes("éolien") || nameLow.includes("wind")) {
          return pCat.includes("éolien") || pCat.includes("eolien") || pName.includes("éolien") || pName.includes("wind");
        }
        if (catLow.includes("agri") || nameLow.includes("tracteur") || nameLow.includes("moisson") || nameLow.includes("serre")) {
          return pCat.includes("agri") || pName.includes("tracteur") || pName.includes("moisson") || pName.includes("serre");
        }
        if (catLow.includes("industr") || catLow.includes("machin") || nameLow.includes("robot") || nameLow.includes("cnc") || nameLow.includes("outil")) {
          return pCat.includes("industr") || pCat.includes("machin") || pName.includes("robot") || pName.includes("cnc") || pName.includes("outil");
        }
        return p.category === product.category;
      });
    }

    return matches.slice(0, 4);
  };

  const handleRateProduct = (productId: number, stars: number) => {
    setUserRatings(prev => ({ ...prev, [productId]: stars }));
  };

  const triggerPurchase = async () => {
    if (!selectedProduct) return;
    setIsProcessingPurchase(true);

    if (purchaseMethod === "flutterwave") {
      const flwCurrency = selectedCurrencyCode || "XAF";
      const convertedFlwAmount = convertFromCFA(selectedProduct.price, selectedCurrencyCode);
      const txRef = `tx_inv_${Date.now()}_prod${selectedProduct.id}_usr${user.phoneNumber.replace(/\+/g, "")}`;
      
      const launchedInline = openFlutterwaveInlineCheckout({
        txRef,
        amount: flwCurrency === "XAF" || flwCurrency === "XOF" ? selectedProduct.price : Math.round(convertedFlwAmount * 100) / 100,
        currency: flwCurrency,
        phone: momoNumber || user.phoneNumber,
        name: user.name,
        title: "MoveAfrik",
        description: `Achat ${selectedProduct.name} - Xamos (${formatCurrencyAmount(selectedProduct.price, selectedCurrencyCode)})`,
        onSuccess: async () => {
          try {
            await fetch("/api/invest/buy", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                phoneNumber: user.phoneNumber,
                productId: selectedProduct.id,
                useWallet: false
              })
            });
            setIsProcessingPurchase(false);
            setPurchaseSuccess(true);
            setTimeout(() => {
              setShowPurchaseModal(false);
              setPurchaseSuccess(false);
              setSelectedProduct(null);
              onPurchaseSuccess();
            }, 1800);
          } catch (e) {
            console.error(e);
            setIsProcessingPurchase(false);
          }
        },
        onClose: () => {
          setIsProcessingPurchase(false);
        }
      });

      if (launchedInline) {
        return;
      }
    }

    try {
      const response = await fetch("/api/invest/buy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          productId: selectedProduct.id,
          useWallet: purchaseMethod === "wallet"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || (language === "en" ? "An error occurred during purchase." : "Une erreur est survenue lors de l'achat."));
        setIsProcessingPurchase(false);
        return;
      }

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }

      setPurchaseSuccess(true);
      
      // Trigger confetti on purchase success
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#4f46e5', '#3b82f6']
      });

      setTimeout(() => {
        setIsProcessingPurchase(false);
        setShowPurchaseModal(false);
        setPurchaseSuccess(false);
        setSelectedProduct(null);
        onPurchaseSuccess(); // refresh wallet & portfolio
      }, 2000);

    } catch (err) {
      console.error(err);
      alert(language === "en" ? "Connection error to the server." : "Erreur de connexion au serveur.");
      setIsProcessingPurchase(false);
    }
  };

  const handleSimulateScanner = () => {
    if (!scannerInput.trim()) return;
    const prodId = parseInt(scannerInput);
    const targetProduct = products.find(p => p.id === prodId);
    if (!targetProduct) return;
    setScannedProductInfo(targetProduct);
    setScannerInput("");
  };

  const handleUpdateAutoInvest = async (enabled: boolean, amount?: number) => {
    try {
      const res = await fetch("/api/user/auto-invest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: user.phoneNumber, enabled, amount })
      });
      if (res.ok) {
        onPurchaseSuccess(); // Refresh user data
      }
    } catch (err) {
      console.error("Error updating auto-invest:", err);
    }
  };

  const handleExecuteAutoTrader = async () => {
    if (autoSelectedProductsList.length === 0) return;

    if (autoPurchaseMethod === "wallet" && walletBalance < autoTotalCost) {
      alert(`Solde insuffisant dans votre portefeuille.\n\nFrais de la Machine d'Auto-Choix (5%): ${calcMachineFee.toLocaleString()} CFA\nPrix Total des ${autoSelectedProductsList.length} Produits Choisis: ${autoTotalProductsPrice.toLocaleString()} CFA\nTotal Requis: ${autoTotalCost.toLocaleString()} CFA\n\nVotre Solde Actuel: ${walletBalance.toLocaleString()} CFA.\n\nVeuillez réduire le nombre de produits (ex: 1, 2 ou 3) ou recharger votre portefeuille.`);
      return;
    }

    if (autoPurchaseMethod === "flutterwave") {
      const flwCurrency = selectedCurrencyCode || "XAF";
      const convertedFlwAmount = convertFromCFA(autoTotalCost, selectedCurrencyCode);
      const txRef = `tx_auto_${Date.now()}_usr${user.phoneNumber.replace(/\+/g, "")}`;
      
      const launchedInline = openFlutterwaveInlineCheckout({
        txRef,
        amount: flwCurrency === "XAF" || flwCurrency === "XOF" ? autoTotalCost : Math.round(convertedFlwAmount * 100) / 100,
        currency: flwCurrency,
        phone: momoNumber || user.phoneNumber,
        name: user.name,
        title: "MoveAfrik - Machine Auto",
        description: `Investissement Machine Auto (${autoSelectedProductsList.length} produits) - Xamos (${formatCurrencyAmount(autoTotalCost, selectedCurrencyCode)})`,
        onSuccess: async () => {
          try {
            setAutoTraderStep("scanning");
            setAutoTraderProgress(30);
            setAutoTraderMessage("Paiement Flutterwave validé. Enregistrement des investissements machine...");

            const bought: Product[] = [];
            for (let i = 0; i < autoSelectedProductsList.length; i++) {
              const prod = autoSelectedProductsList[i];
              const response = await fetch("/api/invest/buy", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  phoneNumber: user.phoneNumber,
                  productId: prod.id,
                  useWallet: false,
                  paymentMethod: "flutterwave",
                  machineFeePaid: i === 0 ? calcMachineFee : 0,
                  isAutoTrader: true
                })
              });
              if (response.ok) {
                bought.push(prod);
              }
            }

            setAutoTraderProgress(100);
            setPurchasedAutoProducts(bought);
            setAutoSelectedProduct(bought[0]);
            setAutoTraderStep("success");
            
            // Trigger confetti on machine auto trader success
            confetti({
              particleCount: 200,
              spread: 100,
              origin: { y: 0.5 },
              colors: ['#fbbf24', '#f59e0b', '#10b981']
            });

            onPurchaseSuccess();
          } catch (e) {
            console.error(e);
            alert("Erreur lors de l'enregistrement des investissements machine.");
            setShowAutoTraderModal(false);
          }
        },
        onClose: () => {}
      });

      if (launchedInline) {
        return;
      }
    }

    setAutoTraderStep("scanning");
    setAutoTraderProgress(15);
    setAutoTraderMessage(t("auto_trader_init"));

    setTimeout(() => {
      setAutoTraderProgress(45);
      setAutoTraderMessage(t("auto_trader_analyzing", { count: autoSelectedProductsList.length }));
    }, 600);

    setTimeout(() => {
      setAutoTraderProgress(80);
      setAutoTraderMessage(t("auto_trader_buying", { earnings: autoTotalDailyEarnings.toLocaleString() }));
    }, 1200);

    setTimeout(async () => {
      setAutoTraderProgress(100);
      try {
        const bought: Product[] = [];
        let errorMsg = "";

        for (let i = 0; i < autoSelectedProductsList.length; i++) {
          const prod = autoSelectedProductsList[i];
          const feeToPay = i === 0 ? calcMachineFee : 0;

          const response = await fetch("/api/invest/buy", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              phoneNumber: user.phoneNumber,
              productId: prod.id,
              useWallet: true,
              paymentMethod: "wallet",
              machineFeePaid: feeToPay,
              isAutoTrader: true
            })
          });

          const data = await response.json();
          if (response.ok) {
            bought.push(prod);
          } else {
            errorMsg = data.error || t("auto_trader_error");
            break;
          }
        }

        if (bought.length > 0) {
          setPurchasedAutoProducts(bought);
          setAutoSelectedProduct(bought[0]);
          setAutoTraderStep("success");

          // Trigger confetti on machine auto trader success
          confetti({
            particleCount: 200,
            spread: 100,
            origin: { y: 0.5 },
            colors: ['#fbbf24', '#f59e0b', '#10b981']
          });

          onPurchaseSuccess();
        } else {
          alert(errorMsg || t("auto_trader_purchase_error"));
          setShowAutoTraderModal(false);
        }
      } catch (err) {
        console.error(err);
        alert(t("auto_trader_conn_error"));
        setShowAutoTraderModal(false);
      }
    }, 1800);
  };

  return (
    <div className="space-y-6" id="marketplace_root">
      {/* TOP: Search Bar & History & Currency Switcher */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-lg relative space-y-3" id="marketplace_top_search_only">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Main Search Input */}
          <div className="relative w-full flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
              <Search className="w-4 h-4 text-emerald-400" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  addQueryToHistory(searchQuery);
                }
              }}
              placeholder={t("search_placeholder")}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl pl-10 pr-9 py-3 text-xs focus:outline-none transition shadow-inner font-medium"
              id="product_search_input"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-white"
                title="Effacer la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Master Toggle Button to Mask/Unmask intermediate filters (History to Budget presets) */}
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer shrink-0 w-full sm:w-auto justify-center ${
              showAdvancedFilters
                ? "bg-indigo-600/30 border-indigo-500/50 text-indigo-200"
                : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
            }`}
            id="toggle_advanced_filters_btn"
            title={t("show_filters")}
          >
            <Filter className="w-4 h-4 text-emerald-400" />
            {showAdvancedFilters ? <EyeOff className="w-3 h-3 text-indigo-300" /> : <Eye className="w-3 h-3 text-indigo-300" />}
            <span>{showAdvancedFilters ? t("hide_filters") : t("show_filters")}</span>
          </button>

          {/* Currency Switcher */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-2.5 rounded-xl text-xs text-slate-300 shrink-0 w-full sm:w-auto">
            <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">{t("currency_label")}</span>
            <select
              value={selectedCurrencyCode}
              onChange={(e) => setSelectedCurrencyCode(e.target.value)}
              className="bg-transparent text-white font-bold font-mono outline-none cursor-pointer text-xs"
            >
              {SUPPORTED_CURRENCIES.map((curr) => (
                <option key={curr.code} value={curr.code} className="bg-slate-900 text-white">
                  {curr.flag} {curr.code} ({curr.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* COLLAPSIBLE INTERMEDIATE FILTERS PANEL (Historique to Budget Presets) */}
        <AnimatePresence>
          {showAdvancedFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden space-y-3 pt-2 border-t border-slate-800/80"
              id="advanced_filters_collapsible_panel"
            >
              {/* Toggle Search History Button & Panel */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                    showHistory
                      ? "bg-indigo-600/30 border-indigo-500/50 text-indigo-200"
                      : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                  id="toggle_search_history_mask_btn"
                >
                  <History className="w-4 h-4 text-amber-400" />
                  {showHistory ? <EyeOff className="w-3.5 h-3.5 text-indigo-300" /> : <Eye className="w-3.5 h-3.5 text-indigo-300" />}
                  <span>{showHistory ? t("hide_history") : t("show_history")}</span>
                </button>
              </div>

              {/* COLLAPSIBLE SEARCH HISTORY PANEL */}
              {showHistory && (
                <div className="pt-2 border-t border-slate-800/60 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono font-bold flex items-center gap-1.5 text-indigo-300">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      {t("recent_search_history")}
                    </span>
                    {searchHistory.length > 0 && (
                      <button
                        onClick={clearSearchHistory}
                        className="text-[10px] font-mono text-rose-400 hover:text-rose-300 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t("clear_btn")}</span>
                      </button>
                    )}
                  </div>

                  {searchHistory.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic">{t("no_history_saved")}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {searchHistory.map((query, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSelectSearchQuery(query)}
                          className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-indigo-950/60 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Search className="w-3 h-3 text-slate-500" />
                          <span>{query}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* BUDGET PRESETS (1k, 2k, 3k, 4k, 5k-25k...) */}
              <div className="pt-2 border-t border-slate-800/60 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[10px] text-slate-400 font-mono font-bold flex items-center gap-1 mr-1">
                  <Filter className="w-3 h-3 text-emerald-400" />
                  <span>{t("budget_label")}</span>
                </span>

                <button
                  onClick={() => { setMinPrice(1000); setMaxPrice(0); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 1000 && maxPrice === 0
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {t("all_from", { amount: "1 000", currency: "CFA" })}
                </button>

                <button
                  onClick={() => { setMinPrice(1000); setMaxPrice(4000); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 1000 && maxPrice === 4000
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {t("low_budget_range", { min: "1k", max: "4k", currency: "CFA" })}
                </button>

                <button
                  onClick={() => { setMinPrice(1000); setMaxPrice(1000); }}
                  className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 1000 && maxPrice === 1000
                      ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  1 000 CFA
                </button>

                <button
                  onClick={() => { setMinPrice(2000); setMaxPrice(2000); }}
                  className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 2000 && maxPrice === 2000
                      ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  2 000 CFA
                </button>

                <button
                  onClick={() => { setMinPrice(3000); setMaxPrice(3000); }}
                  className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 3000 && maxPrice === 3000
                      ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  3 000 CFA
                </button>

                <button
                  onClick={() => { setMinPrice(4000); setMaxPrice(4000); }}
                  className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 4000 && maxPrice === 4000
                      ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  4 000 CFA
                </button>

                <button
                  onClick={() => { setMinPrice(5000); setMaxPrice(25000); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 5000 && maxPrice === 25000
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  5k - 25k CFA
                </button>

                <button
                  onClick={() => { setMinPrice(25000); setMaxPrice(100000); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 25000 && maxPrice === 100000
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  25k - 100k CFA
                </button>

                <button
                  onClick={() => { setMinPrice(100000); setMaxPrice(500000); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 100000 && maxPrice === 500000
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  100k - 500k CFA
                </button>

                <button
                  onClick={() => { setMinPrice(500000); setMaxPrice(0); }}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    minPrice === 500000 && maxPrice === 0
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  500k+ CFA (Illimité)
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ALWAYS VISIBLE SORT BAR */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs" id="price_rentability_filter_bar">
          <span className="text-[11px] text-slate-400 font-mono font-bold flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-emerald-400" />
            <span>Options de Tri</span>
          </span>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-slate-400 font-mono font-bold flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-indigo-400" />
              <span>Trier:</span>
            </span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-emerald-300 font-mono font-bold text-[11px] rounded-lg px-2.5 py-1.5 outline-none cursor-pointer"
            >
              <option value="rentable" className="bg-slate-900 text-emerald-300">🔥 Plus Rentables (Ratio/Jour)</option>
              <option value="price_asc" className="bg-slate-900 text-slate-200">💰 Moins Chers (Prix Croissant)</option>
              <option value="price_desc" className="bg-slate-900 text-slate-200">💎 Plus Chers (Prix Décroissant)</option>
              <option value="popular" className="bg-slate-900 text-slate-200">⭐ Plus Populaires</option>
            </select>
          </div>
        </div>
      </div>

      {/* MARKETPLACE MODE TABS: CATALOG vs CALCULATOR vs AUTO-TRADER MACHINE */}
      <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800/80 shadow-md" id="marketplace_mode_tab_switcher">
        <button
          onClick={() => setActiveMarketTab("catalog")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeMarketTab === "catalog"
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/50"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
          id="tab_btn_catalog"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="truncate">{language === "en" ? "Catalog (200+)" : "Marché (200+ Machines)"}</span>
        </button>

        <button
          onClick={() => setActiveMarketTab("calculator")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeMarketTab === "calculator"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
          id="tab_btn_calculator"
        >
          <Calculator className="w-4 h-4 text-amber-300" />
          <span className="truncate">{language === "en" ? "Profit Simulator" : "Calculatrice de Gains"}</span>
        </button>

        <button
          onClick={() => {
            setActiveMarketTab("autotrader");
            setShowAutoTraderModal(true);
            setAutoTraderStep("confirm");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeMarketTab === "autotrader"
              ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-950/50"
              : "text-amber-400 hover:text-amber-300 hover:bg-slate-900 border border-amber-500/20"
          }`}
          id="tab_btn_autotrader"
        >
          <Bot className="w-4 h-4 text-amber-300 animate-pulse" />
          <span className="truncate">{language === "en" ? "Auto-Select Bot" : "Machine d'Auto-Choix"}</span>
        </button>
      </div>

      {/* SECTION: SIMULATEUR DE GAINS INTERACTIF & CALCULATRICE */}
      {(activeMarketTab === "calculator" || activeMarketTab === "autotrader") && (
        <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 space-y-6 shadow-2xl relative overflow-hidden" id="marketplace_simulator_card">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/15 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <Calculator className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <span>Simulateur de Gains & Rendements Potentiels</span>
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono px-2 py-0.5 rounded-full border border-amber-500/30">
                    Interactif 📊
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Ajustez votre budget d'investissement et la durée pour calculer vos profits quotidiens et totaux.
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveMarketTab("catalog")}
              className="text-xs font-mono text-slate-400 hover:text-white bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 transition"
            >
              ← Retour au Catalogue
            </button>
          </div>

          {/* Calculator Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Input 1: Investment Budget */}
            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-slate-200 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Montant du Capital à Investir</span>
                </label>
                <span className="font-mono font-extrabold text-emerald-400 text-sm">
                  {calcCapital.toLocaleString()} CFA
                </span>
              </div>

              {/* Number Input & Slider */}
              <input
                type="number"
                min={1000}
                max={50000000}
                step={1000}
                value={calcCapital}
                onChange={(e) => setCalcCapital(Math.max(1000, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 text-white font-mono font-bold text-sm rounded-xl p-3 outline-none transition"
              />

              <input
                type="range"
                min={1000}
                max={2000000}
                step={1000}
                value={calcCapital}
                onChange={(e) => setCalcCapital(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />

              {/* Capital Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[1000, 2000, 3000, 4000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setCalcCapital(preset)}
                    className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                      calcCapital === preset
                        ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {preset < 5000 ? `${preset.toLocaleString()} CFA` : preset >= 1000000 ? `${preset/1000000}M CFA` : `${preset/1000}k CFA`}
                  </button>
                ))}
              </div>
            </div>

            {/* Input 2: Duration in Days */}
            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-slate-200 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-400" />
                  <span>Durée d'Investissement Prévue</span>
                </label>
                <span className="font-mono font-extrabold text-indigo-400 text-sm">
                  {calcDays} jours
                </span>
              </div>

              {/* Days Slider */}
              <input
                type="number"
                min={1}
                max={365}
                value={calcDays}
                onChange={(e) => setCalcDays(Math.max(1, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 text-white font-mono font-bold text-sm rounded-xl p-3 outline-none transition"
              />

              <input
                type="range"
                min={7}
                max={180}
                step={1}
                value={calcDays}
                onChange={(e) => setCalcDays(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />

              {/* Days Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[7, 15, 30, 60, 90, 180, 365].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setCalcDays(preset)}
                    className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                      calcDays === preset
                        ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-bold"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {preset} jours
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SIMULATION RESULTS CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-950 rounded-2xl border border-emerald-500/30 text-center space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Rendement / Jour</span>
              <span className="text-base sm:text-lg font-extrabold text-emerald-400 font-mono block">
                +{calcDailyEarnings.toLocaleString()} <span className="text-[10px]">CFA/j</span>
              </span>
              <span className="text-[9px] text-emerald-300/80 font-mono block">~{calcDailyRatePct.toFixed(2)}% par jour</span>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-2xl border border-indigo-500/30 text-center space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Profit Net ({calcDays}j)</span>
              <span className="text-base sm:text-lg font-extrabold text-indigo-400 font-mono block">
                +{calcTotalProfit.toLocaleString()} <span className="text-[10px]">CFA</span>
              </span>
              <span className="text-[9px] text-indigo-300/80 font-mono block">Gain pur cumulé</span>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-2xl border border-amber-500/30 text-center space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Capital + Profit</span>
              <span className="text-base sm:text-lg font-extrabold text-amber-400 font-mono block">
                {calcTotalReturn.toLocaleString()} <span className="text-[10px]">CFA</span>
              </span>
              <span className="text-[9px] text-amber-300/80 font-mono block">Montant total récupéré</span>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-2xl border border-cyan-500/30 text-center space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Frais Machine Auto</span>
              <span className="text-base sm:text-lg font-extrabold text-cyan-400 font-mono block">
                {calcMachineFee.toLocaleString()} <span className="text-[10px]">CFA</span>
              </span>
              <span className="text-[9px] text-slate-400 font-mono block">5% du capital investi</span>
            </div>
          </div>

          {/* AUTO-SELECTION MACHINE CALL TO ACTION PROMO CARD */}
          <div className="p-5 bg-gradient-to-r from-amber-950/90 via-slate-950 to-indigo-950/90 rounded-2xl border-2 border-amber-500/40 space-y-4 shadow-xl relative overflow-hidden" id="autotrader_machine_promo_box">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-3 bg-amber-500/20 text-amber-300 rounded-2xl border border-amber-500/40 shrink-0">
                  <Bot className="w-7 h-7 text-amber-400 animate-bounce" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono px-2.5 py-0.5 rounded-full uppercase font-bold">
                      Acheter la Machine d'Auto-Sélection Intelligente
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-sm sm:text-base">
                    Laissez le Robot IA Choisir Automatiquement les Produits les Plus Rentables
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                    Plutôt que de chercher manuellement, activez la Machine d'Auto-Sélection. Elle scanne en continu les 200+ machines du catalogue et affecte automatiquement votre capital de <strong className="text-emerald-400">{calcCapital.toLocaleString()} CFA</strong> sur l'option la plus lucrative.
                  </p>
                  <p className="text-[10px] text-amber-300/80 font-mono">
                    💡 Frais de gestion de la Machine d'Auto-Choix : <span className="font-bold text-amber-400">{calcMachineFee.toLocaleString()} CFA</span> (ajustés à 5% de votre investissement).
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowAutoTraderModal(true);
                  setAutoTraderStep("confirm");
                }}
                className="w-full md:w-auto bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold py-3.5 px-6 rounded-2xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-950/60 uppercase tracking-wider shrink-0"
                id="btn_buy_autotrader_machine"
              >
                <Cpu className="w-4.5 h-4.5 text-slate-950" />
                <span>Acheter la Machine & Investir ({calcMachineFee.toLocaleString()} CFA)</span>
              </button>
            </div>

            {/* Recurring Auto-Invest Mode Toggle */}
            <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl border transition ${user.autoInvestEnabled ? "bg-amber-500/20 border-amber-500/50 text-amber-400" : "bg-slate-900 border-slate-800 text-slate-500"}`}>
                  <Bot className={`w-5 h-5 ${user.autoInvestEnabled ? "animate-pulse" : ""}`} />
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    {language === "en" ? "Recurring Auto-Invest Mode" : "Mode Investissement Auto Récurrent"}
                    {user.autoInvestEnabled && <span className="bg-emerald-500 w-2 h-2 rounded-full animate-ping" />}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                    {language === "en" 
                      ? "Automatically buy products when balance is sufficient (no user input needed)." 
                      : "Acheter automatiquement des produits dès que le solde est suffisant (sans avis utilisateur)."}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleUpdateAutoInvest(!user.autoInvestEnabled, calcCapital)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${user.autoInvestEnabled ? 'bg-amber-500' : 'bg-slate-800'}`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${user.autoInvestEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {/* Best matching product preview badge */}
            {bestMatchingProduct && (
              <div className="p-3 bg-slate-900/80 rounded-xl border border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300 font-mono text-[11px] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Meilleure opportunité détectée : <strong className="text-white">{bestMatchingProduct.name}</strong></span>
                </span>
                <button
                  onClick={() => setSelectedProduct(bestMatchingProduct)}
                  className="text-[10px] font-mono font-bold text-amber-400 hover:text-amber-300 underline"
                >
                  Voir Fiche Machine ({bestMatchingProduct.price.toLocaleString()} CFA) →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scanned product banner */}
      {scannedProductInfo && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in" id="scanned_product_banner">
          <div className="flex items-center gap-3">
            <QrCode className="w-8 h-8 text-emerald-400" />
            <div>
              <div className="text-xs text-emerald-400 font-mono">{language === "en" ? "RECOGNIZED SCANNED PRODUCT" : "PRODUIT SCANNÉ RECONNU"}</div>
              <h4 className="font-bold text-white text-sm">{scannedProductInfo.name}</h4>
              <p className="text-xs text-slate-400">
                {language === "en" ? "Price" : "Prix"}: <span className="text-emerald-400 font-mono font-bold">{scannedProductInfo.price} CFA</span> | {language === "en" ? "Earnings" : "Gains"}: <span className="text-slate-300 font-mono font-bold">+{scannedProductInfo.dailyEarnings} CFA/{language === "en" ? "day" : "jour"}</span>
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setSelectedProduct(scannedProductInfo);
                setScannedProductInfo(null);
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-xl font-medium transition"
            >
              {language === "en" ? "View Details & Buy" : "Voir Détails & Acheter"}
            </button>
            <button
              onClick={() => setScannedProductInfo(null)}
              className="bg-slate-800 text-slate-400 hover:text-slate-200 text-xs p-2 rounded-xl transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Products Catalog Grid */}
      <div className="space-y-6" id="catalog_grid_wrapper">
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center px-2">
            <span className="text-xs text-slate-400 font-mono">
              {language === "en" 
                ? `Showing ${Math.min(filteredProducts.length, visibleCount)} of ${filteredProducts.length} products (200+ available)`
                : `Affichage de ${Math.min(filteredProducts.length, visibleCount)} de ${filteredProducts.length} produits (200+ disponibles)`}
            </span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-mono font-bold">
              {language === "en" ? "Live Catalog" : "Catalog Live"}
            </span>
          </div>

          {/* Category Filter Buttons - Scrollable */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide no-scrollbar" id="category_filters_bar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-950/40"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" id="products_grid">
          {filteredProducts.slice(0, visibleCount).map((p) => {
            const currentRating = userRatings[p.id] || p.rating;
            return (
              <div
                key={p.id}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/30 rounded-2xl p-4 flex flex-col justify-between transition-all duration-500 shadow-xl hover:shadow-2xl hover:shadow-emerald-950/20 relative overflow-hidden group"
                id={`product_card_${p.id}`}
              >
                {/* Hot item tag */}
                {p.isHot && (
                  <span className="absolute top-2.5 right-2.5 bg-rose-600 text-[8px] text-white font-mono font-bold px-1.5 py-0.5 rounded-full z-10 flex items-center gap-1 uppercase tracking-widest animate-pulse">
                    <Flame className="w-2 h-2" />
                    Hot
                  </span>
                )}

                {/* Product Image */}
                <div
                  onClick={() => {
                    setOpenedViaImage(true);
                    setSelectedProduct(p);
                  }}
                  className="relative h-52 rounded-2xl overflow-hidden mb-4 bg-slate-950 cursor-pointer border border-slate-800 hover:border-emerald-500/50 transition duration-500 group/img"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getCategoryFallbackImage(p.category, p.name);
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-60 group-hover/img:opacity-40 transition-opacity duration-500"></div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`[ADMIN 694841595] Voulez-vous supprimer l'image de ce produit (${p.name}) ?`)) {
                          handleDeleteProductImage(p.id);
                        }
                      }}
                      className="absolute top-2 left-2 z-30 bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-lg shadow-lg cursor-pointer transition flex items-center gap-1 text-[10px] font-mono font-bold"
                      title="Supprimer l'image (Réservé Admin 694841595)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Share button on product image */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShareProduct(p);
                    }}
                    className="absolute top-2 right-2 z-30 bg-slate-900/80 hover:bg-emerald-600 text-white p-2 rounded-xl shadow-lg cursor-pointer transition flex items-center gap-1 backdrop-blur-md border border-slate-700/50 group/share"
                    title="Partager ce produit sur les réseaux sociaux (WhatsApp, Facebook, etc.)"
                    id={`btn_share_product_img_${p.id}`}
                  >
                    <Share2 className="w-4 h-4 text-emerald-400 group-hover/share:text-white" />
                  </button>
                  
                  {/* Category & Tier Indicator */}
                  <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 items-start">
                    <span className="bg-emerald-600/90 backdrop-blur-sm text-white text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider shadow-lg">
                      {p.price < 25000 ? "Niveau: Faible" : p.price < 150000 ? "Niveau: Moyen" : "Niveau: Élevé"}
                    </span>
                    <span className="bg-slate-950/80 border border-slate-700/30 text-[10px] text-amber-300 px-2.5 py-1 rounded-lg font-mono font-bold shadow-xl backdrop-blur-md">
                      {p.category}
                    </span>
                  </div>
                </div>

                {/* Info block */}
                <div className="space-y-3">
                  <h3 className="font-display font-bold text-base text-white group-hover:text-emerald-400 transition-colors duration-300 line-clamp-1">
                    {p.name}
                  </h3>

                  {/* Financial projections */}
                  <div className="p-3.5 bg-slate-950/30 rounded-2xl border border-slate-800/30 space-y-2 text-xs font-mono group-hover:border-emerald-500/20 transition-colors duration-500">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-500 uppercase">{language === "en" ? "Capital" : "Investissement"}</span>
                      <span className="text-white font-extrabold text-sm">
                        {formatCurrencyAmount(p.price, selectedCurrencyCode)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-500 uppercase">{language === "en" ? "Daily Profit" : "Profit Journalier"}</span>
                      <span className="text-emerald-400 font-extrabold text-sm">
                        +{formatCurrencyAmount(p.dailyEarnings, selectedCurrencyCode)}
                      </span>
                    </div>

                    {/* Somme Totale Projection */}
                    <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between">
                      <span className="text-[9px] font-bold text-slate-500 uppercase">
                        {language === "en" ? "Total ROI" : "Retour Total"} :
                      </span>
                      <span className="text-amber-400 font-black text-sm">
                        {formatCurrencyAmount(p.price + (p.dailyEarnings * p.durationDays), selectedCurrencyCode)}
                      </span>
                    </div>
                  </div>

                  {/* Details row */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-500" />
                      <span>{p.durationDays} {language === "en" ? "Days" : "Jours"}</span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3 text-cyan-400" />
                      <span className="text-cyan-400 font-bold">
                        +{Math.round(((p.dailyEarnings * p.durationDays) / p.price) * 100)}% ROI
                      </span>
                    </div>
                  </div>

                  {/* Star Rating System (Functional click & display) */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                    <div className="flex items-center gap-0.5" id={`product_rating_${p.id}`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => handleRateProduct(p.id, star)}
                          className="focus:outline-none cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 transition-colors ${
                              star <= currentRating
                                ? "text-amber-400 fill-amber-400"
                                : "text-slate-600 hover:text-amber-400"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">
                      Rating: {currentRating.toFixed(1)}/5
                    </span>
                  </div>

                  {/* Toggle Button to Hide/Expand Long Product Details */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpandCard(p.id);
                      }}
                      className="w-full text-[10px] font-mono text-emerald-400 hover:text-emerald-300 bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-emerald-500/40 p-1.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer font-bold"
                    >
                      <span>{expandedCards[p.id] ? (language === "en" ? "Masquer détails" : "Masquer détails") : (language === "en" ? "Voir plus de détails" : "Voir plus de détails")}</span>
                      {expandedCards[p.id] ? <ChevronUp className="w-3 h-3 text-emerald-400" /> : <ChevronDown className="w-3 h-3 text-emerald-400" />}
                    </button>

                    {expandedCards[p.id] && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-2 p-2.5 bg-slate-950/90 border border-slate-800 rounded-xl space-y-2 text-[10px] text-slate-300 font-mono"
                      >
                        <p className="line-clamp-3 text-slate-300 leading-snug">{p.description}</p>
                        <div className="pt-1 border-t border-slate-800/80 grid grid-cols-2 gap-1 text-[9px]">
                          <div>
                            <span className="text-slate-500 block">Secteur:</span>
                            <span className="text-white font-bold">{p.category}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Garantie Xamos:</span>
                            <span className="text-emerald-400 font-bold">100% Couvert</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Primary Actions Grid */}
                <div className="grid grid-cols-4 gap-1.5 mt-4 pt-2.5 border-t border-slate-800">
                  <button
                    onClick={() => setActiveQrProduct(p)}
                    className="col-span-1 bg-slate-950 border border-slate-800 hover:bg-slate-800 hover:text-emerald-400 text-slate-400 p-2 rounded-xl transition flex items-center justify-center cursor-pointer"
                    title={language === "en" ? "Show QR Code" : "Afficher le QR Code"}
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setOpenedViaImage(false);
                      setSelectedProduct(p);
                    }}
                    className="col-span-3 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 rounded-xl text-xs transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{language === "en" ? "Invest" : "Investir"}</span>
                  </button>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`[ADMIN 694841595] Voulez-vous supprimer définitivement ce produit (${p.name}) du catalogue ?`)) {
                        handleDeleteProduct(p.id);
                      }
                    }}
                    className="w-full mt-2 bg-rose-600/90 hover:bg-rose-700 text-white font-mono text-[10px] py-1.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer font-bold shadow border border-rose-500/30"
                    title="Supprimer ce produit (Réservé Admin 694841595)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer ce Produit</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Load More Button */}
        {filteredProducts.length > visibleCount && (
          <div className="text-center pt-6" id="load_more_container">
            <button
              onClick={() => setVisibleCount((prev) => prev + 12)}
              className="bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium px-6 py-2.5 rounded-xl border border-slate-800 hover:border-slate-700 text-xs transition transition-all duration-150 cursor-pointer"
            >
              {language === "en" ? "Show more similar products (200+)" : "Afficher plus de produits similaires (200+)"}
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM SECTIONS: CATEGORIES, PORTAL BANNER, AND QR SCANNER */}
      <div className="space-y-6 pt-6 border-t border-slate-800/80" id="bottom_elements_container">
        {/* Category Filters at Bottom */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2" id="bottom_category_filters_section">
          <div className="text-[11px] text-slate-400 font-mono font-bold uppercase tracking-wider">
            {language === "en" ? "Filter by Sector / Category:" : "Filtrer par Secteur / Catégorie :"}
          </div>
          <div className="flex overflow-x-auto gap-2 pb-1 scrollbar-none" id="category_scroll_filters_bottom">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setVisibleCount(12);
                }}
                className={`text-xs px-4 py-2 rounded-xl border transition whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-emerald-600 border-emerald-500 text-white font-bold shadow-md shadow-emerald-900/30"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Xamos Portal Banner & Share App Button at Bottom */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden" id="marketplace_banner_bottom">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div>
              <span className="bg-emerald-500/10 text-emerald-400 text-xs font-mono px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-wider font-bold">
                {language === "en" ? "High Yield Investments" : "Investissements à Haut Rendement"}
              </span>
              <h2 className="font-display text-2xl font-bold text-white mt-2">
                Xamos Investment Portal
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-lg leading-relaxed">
                {language === "en"
                  ? "Grow your capital in key sectors of the African economy. Daily returns and secure encryption with our Flutterwave gateway."
                  : "Faites fructifier votre capital dans des secteurs clés de l'économie africaine. Retours quotidiens et sécurité chiffrée avec notre passerelle Flutterwave."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowShareAppModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs cursor-pointer shadow-lg shadow-indigo-900/30"
                id="btn_share_app_qr_bottom"
              >
                <Share2 className="w-4.5 h-4.5 text-indigo-100" />
                <span>{language === "en" ? "Share the Application" : "Partager l'Application"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ÉLÉMENT DE SCAN QR CODE À LA FIN D'AFFICHAGE DES PRODUITS */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl relative overflow-hidden" id="bottom_qr_scanner_section">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
            <div className="flex items-start gap-4">
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 shrink-0">
                <QrCode className="w-8 h-8 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono px-2.5 py-0.5 rounded uppercase font-bold">
                    {language === "en" ? "Product QR Scanner & Verifier" : "Scanner & Vérificateur QR Produit"}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {language === "en" ? "(Bottom Catalog Section)" : "(Section Bas du Catalogue)"}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white font-display">
                  {language === "en" ? "Scan a Product QR Code for Instant Authentic Details" : "Scanner QR Code Produit (Authentification & Achat Instantané)"}
                </h3>
                <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
                  {language === "en"
                    ? "Scan product certificates from brochures or physical cards to verify yields and invest directly."
                    : "Scannez un code QR sur un catalogue physique ou entrez l'ID d'un produit pour afficher sa fiche certifiée et investir instantanément."}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => setShowScannerModal(true)}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs shadow-lg shadow-emerald-900/30 cursor-pointer"
                id="btn_bottom_scan_product_qr"
              >
                <QrCode className="w-4.5 h-4.5" />
                <span>{language === "en" ? "Scan Product QR Code" : "Scanner QR Produit"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Information Detail Panel */}
      <AnimatePresence>
        {selectedProduct && (
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 z-50 overflow-y-auto animate-fade-in"
            id="product_detail_sheet"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedProduct(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800/90 rounded-3xl w-full max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden relative shadow-2xl"
            >
              {/* Top Banner Cover Image - Compact & Sleek */}
              <div className="relative h-28 sm:h-36 w-full bg-slate-950 overflow-hidden border-b border-slate-800 shrink-0 group">
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-black/50"></div>

                {isAdmin && (
                  <div className="absolute top-2.5 left-2.5 z-50 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`[ADMIN 694841595] Voulez-vous supprimer l'image de ${selectedProduct.name} ?`)) {
                          handleDeleteProductImage(selectedProduct.id);
                          setSelectedProduct(prev => prev ? { ...prev, image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80" } : null);
                        }
                      }}
                      className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-1.5 rounded-xl shadow-2xl cursor-pointer transition flex items-center gap-1 text-[10px] font-mono font-bold border border-white/20"
                      title="Supprimer l'image (Admin 694841595)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Suppr. Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`[ADMIN 694841595] Voulez-vous supprimer définitivement ce produit (${selectedProduct.name}) du catalogue ?`)) {
                          handleDeleteProduct(selectedProduct.id);
                        }
                      }}
                      className="bg-rose-700 hover:bg-rose-800 text-white px-2 py-1.5 rounded-xl shadow-2xl cursor-pointer transition flex items-center gap-1 text-[10px] font-mono font-bold border border-white/20"
                      title="Supprimer ce produit (Admin 694841595)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Suppr. Produit</span>
                    </button>
                  </div>
                )}
                
                {/* Prominent, 100% Functional Close 'X' Button on Top Right */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedProduct(null);
                  }}
                  className="absolute top-2.5 right-2.5 bg-slate-950/90 hover:bg-rose-600 text-white p-2 rounded-full transition cursor-pointer z-50 border border-white/20 shadow-2xl backdrop-blur-md active:scale-90 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9"
                  title="Fermer la page"
                  aria-label="Fermer la page"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </button>

                <div className="absolute bottom-2 left-3.5 right-12">
                  <span className="bg-emerald-500 text-slate-950 font-mono text-[8px] sm:text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider font-black shadow-md inline-block">
                    {language === "en" ? "Investment Product Details" : "Détail du Produit d'Investissement"}
                  </span>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-white mt-0.5 drop-shadow-md truncate">
                    {selectedProduct.name}
                  </h3>
                </div>
              </div>

              {/* Scrollable Main Info - Compact & Beautiful Spacing */}
              <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-4 overflow-y-auto custom-scrollbar flex-1">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono bg-slate-950/50 px-3 py-1.5 rounded-xl border border-slate-800/40">
                  <span className="truncate">
                    {language === "en" ? "Category" : "Catégorie"}: <strong className="text-slate-200">{selectedProduct.category}</strong>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <strong className="text-amber-300">{selectedProduct.rating} ({language === "en" ? "Xamos Score" : "Score Xamos"})</strong>
                  </span>
                </div>

                {/* Description info with expandable toggle button */}
                <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 sm:p-3.5 rounded-2xl border border-slate-800/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono">Spécifications & Description</span>
                    <button
                      type="button"
                      onClick={() => setShowAllModalSpecs(!showAllModalSpecs)}
                      className="text-[9px] sm:text-[10px] font-mono text-emerald-400 hover:text-emerald-300 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{showAllModalSpecs ? "Masquer détails" : "Voir clauses complets"}</span>
                      {showAllModalSpecs ? <ChevronUp className="w-3 h-3 text-emerald-400" /> : <ChevronDown className="w-3 h-3 text-emerald-400" />}
                    </button>
                  </div>

                  <p className={`text-slate-300 ${showAllModalSpecs ? "" : "line-clamp-2 text-[11px]"}`}>{selectedProduct.description}</p>

                  {showAllModalSpecs && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-1.5 pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-300"
                    >
                      <div className="grid grid-cols-2 gap-1.5 p-2 bg-slate-900/90 rounded-xl">
                        <div><span className="text-slate-500 block text-[9px]">ID Produit:</span><span className="text-white font-bold">#XAMS-{selectedProduct.id}</span></div>
                        <div><span className="text-slate-500 block text-[9px]">Fréquence Dividendes:</span><span className="text-emerald-400 font-bold">24H Auto</span></div>
                        <div><span className="text-slate-500 block text-[9px]">Niveau Risque:</span><span className="text-emerald-400 font-bold">Faible (A+)</span></div>
                        <div><span className="text-slate-500 block text-[9px]">Garantie Capital:</span><span className="text-cyan-400 font-bold">100% Assuré</span></div>
                      </div>
                      <p className="text-[9px] text-slate-400 italic">
                        Contrat certifié par la passerelle chiffrée Xamos. Dividendes quotidiennement crédités dans le solde.
                      </p>
                    </motion.div>
                  )}

                  <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] text-slate-500 font-mono">
                    <Info className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {language === "en"
                        ? "Xamos Tinoman active license. End-to-end encrypted deposit."
                        : "Licence Xamos Tinoman active. Dépôt chiffré de bout en bout."}
                    </span>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  <div className="p-2.5 bg-slate-950 rounded-2xl border border-slate-800/80 text-center">
                    <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-mono block">{language === "en" ? "Capital" : "Capital Investi"}</span>
                    <span className="font-display font-extrabold text-xs sm:text-sm text-emerald-400 mt-0.5 block">
                      {selectedProduct.price.toLocaleString()} CFA
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 rounded-2xl border border-slate-800/80 text-center">
                    <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-mono block">{language === "en" ? "Daily Bonus" : "Bonus / Jour"}</span>
                    <span className="font-display font-extrabold text-xs sm:text-sm text-amber-400 mt-0.5 block">
                      +{selectedProduct.dailyEarnings.toLocaleString()} CFA/j
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 rounded-2xl border border-slate-800/80 text-center">
                    <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-mono block">{language === "en" ? "Total Bonus" : "Bonus (30j)"}</span>
                    <span className="font-display font-extrabold text-xs sm:text-sm text-cyan-400 mt-0.5 block">
                      +{(selectedProduct.dailyEarnings * selectedProduct.durationDays).toLocaleString()} CFA
                    </span>
                  </div>
                </div>

                {/* Prominent Capital + Bonus Total Box */}
                <div className="p-3 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-indigo-950/80 border border-emerald-500/40 rounded-2xl flex items-center justify-between text-xs font-mono shadow-md">
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                      {language === "en" ? "Total Sum Returned (Capital + Bonus)" : "Somme Totale Reçue (Capital + Bonus)"}
                    </span>
                    <span className="text-[9px] sm:text-[10px] text-slate-400">
                      {selectedProduct.price.toLocaleString()} CFA + {(selectedProduct.dailyEarnings * selectedProduct.durationDays).toLocaleString()} CFA
                    </span>
                  </div>
                  <span className="text-emerald-400 font-extrabold text-sm sm:text-base drop-shadow">
                    {(selectedProduct.price + (selectedProduct.dailyEarnings * selectedProduct.durationDays)).toLocaleString()} CFA
                  </span>
                </div>

                {/* Similar products recommendation */}
                <div className="space-y-1.5">
                  <h4 className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">{language === "en" ? "Recommended Similar Products" : "Produits Similaires Recommandés"}</h4>
                  <div className="grid grid-cols-4 gap-1.5">
                    {getSimilarProducts(selectedProduct).map((sim) => (
                      <div
                        key={sim.id}
                        onClick={() => setSelectedProduct(sim)}
                        className="bg-slate-950 p-1.5 rounded-xl border border-slate-800/60 hover:border-slate-700 hover:bg-slate-900 cursor-pointer text-center text-[10px] transition"
                      >
                        <div className="h-8 rounded overflow-hidden mb-1">
                          <img 
                            src={sim.image} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getCategoryFallbackImage(sim.category, sim.name);
                            }}
                          />
                        </div>
                        <div className="font-medium text-slate-300 truncate">{sim.name}</div>
                        <div className="text-[9px] text-emerald-400 font-mono font-bold">{sim.price} CFA</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Direct Purchase & Close Buttons */}
                <div className="pt-2 border-t border-slate-800 grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPurchaseMethod("flutterwave");
                      setShowPurchaseModal(true);
                    }}
                    className="col-span-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black py-3 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer border border-amber-500/20 shadow-lg shadow-amber-950/40 uppercase tracking-wider active:scale-[0.98]"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Acheter cet Investissement</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="col-span-1 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white font-bold py-3 rounded-xl text-xs transition flex items-center justify-center border border-slate-800 cursor-pointer active:scale-[0.98]"
                    title="Fermer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Flutterwave / Wallet Purchase Modal overlay */}
      {showPurchaseModal && selectedProduct && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in"
          id="purchase_modal_overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPurchaseModal(false);
          }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPurchaseModal(false);
              }}
              className="absolute top-3.5 right-3.5 text-slate-300 hover:text-white hover:bg-rose-600 bg-slate-950/90 border border-white/20 p-2 rounded-full transition cursor-pointer z-50 flex items-center justify-center w-8 h-8 shadow-lg active:scale-90"
              title="Fermer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>

            {purchaseSuccess ? (
              <div className="text-center py-8 space-y-3 animate-fade-in" id="purchase_success_view">
                <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  {language === "en" ? "Investment Confirmed!" : "Investissement Confirmé !"}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {language === "en" ? (
                    <>
                      Congratulations, you have invested in <strong>{selectedProduct.name}</strong>.<br />
                      Your daily dividends will be automatically added to your balance.
                    </>
                  ) : (
                    <>
                      Félicitations, vous avez investi dans <strong>{selectedProduct.name}</strong>.<br />
                      Vos dividendes quotidiens s'ajouteront automatiquement à votre solde.
                    </>
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-4" id="purchase_form_view">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                  <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      {language === "en" ? "Confirm Investment" : "Confirmer l'Investissement"}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {language === "en" ? "Investment product purchase" : "Achat du produit d'investissement"}
                    </p>
                  </div>
                </div>

                {/* Currency Selection for Payment */}
                <div className="p-3 bg-indigo-950/60 border border-indigo-800/80 rounded-xl space-y-2" id="payment_currency_selector_card">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-mono font-bold text-indigo-300 uppercase flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{language === "en" ? "Payment Currency:" : "Devise de Paiement / Payment Currency:"}</span>
                    </label>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      {getCurrencyZone(selectedCurrencyCode).flag} {getCurrencyZone(selectedCurrencyCode).code}
                    </span>
                  </div>
                  <select
                    value={selectedCurrencyCode}
                    onChange={(e) => setSelectedCurrencyCode(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-700/60 focus:border-emerald-400 text-xs text-white rounded-xl p-2.5 outline-none font-medium cursor-pointer"
                  >
                    {SUPPORTED_CURRENCIES.map((curr) => (
                      <option key={curr.code} value={curr.code} className="bg-slate-900 text-white">
                        {curr.flag} {curr.code} - {curr.name} ({curr.symbol})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{language === "en" ? "Product:" : "Produit:"}</span>
                    <span className="font-bold text-white">{selectedProduct.name}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{language === "en" ? "Capital Invested:" : "Capital Investi:"}</span>
                    <span className="font-bold text-emerald-400 font-mono">
                      {selectedProduct.price.toLocaleString()} CFA
                      {selectedCurrencyCode !== "XAF" && (
                        <span className="text-indigo-300 font-bold ml-1.5">
                          ({formatCurrencyAmount(selectedProduct.price, selectedCurrencyCode)})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{language === "en" ? "Daily Bonus:" : "Bonus Quotidien:"}</span>
                    <span className="font-bold text-amber-400 font-mono">
                      +{selectedProduct.dailyEarnings.toLocaleString()} CFA/j
                      {selectedCurrencyCode !== "XAF" && (
                        <span className="text-amber-300/80 font-bold ml-1.5">
                          (+{formatCurrencyAmount(selectedProduct.dailyEarnings, selectedCurrencyCode)}/j)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-1.5 border-t border-slate-800/80">
                    <span className="text-slate-200 font-bold">{language === "en" ? "Total Sum (Capital + Bonus):" : "Somme Totale (Capital + Bonus):"}</span>
                    <span className="font-extrabold text-emerald-400 font-mono text-xs sm:text-sm text-right">
                      {(selectedProduct.price + (selectedProduct.dailyEarnings * selectedProduct.durationDays)).toLocaleString()} CFA
                      {selectedCurrencyCode !== "XAF" && (
                        <span className="text-emerald-300 block text-[11px] font-bold">
                          {formatCurrencyAmount(selectedProduct.price + (selectedProduct.dailyEarnings * selectedProduct.durationDays), selectedCurrencyCode)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-1 border-t border-slate-900">
                    <span className="text-slate-400">{language === "en" ? "Selected method:" : "Méthode choisie:"}</span>
                    <span className="font-bold text-slate-300 font-mono capitalize">
                      {purchaseMethod === "wallet" 
                        ? (language === "en" ? "Wallet Balance" : "Solde Portefeuille") 
                        : "Flutterwave Gateway"}
                    </span>
                  </div>
                </div>

                {purchaseMethod === "wallet" && (
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">{language === "en" ? "Your wallet balance:" : "Votre solde portefeuille:"}</span>
                      <div className="text-right font-mono">
                        <span className={`font-bold block ${walletBalance >= selectedProduct.price ? "text-emerald-400" : "text-rose-500"}`}>
                          {walletBalance.toLocaleString()} CFA
                        </span>
                        {selectedCurrencyCode !== "XAF" && (
                          <span className="text-[10px] text-indigo-300 block font-bold">
                            Équivalent: {formatCurrencyAmount(walletBalance, selectedCurrencyCode)}
                          </span>
                        )}
                      </div>
                    </div>
                    {walletBalance < selectedProduct.price && (
                      <div className="text-[10px] text-rose-400 bg-rose-500/5 border border-rose-500/10 p-2 rounded">
                        {language === "en" 
                          ? "Insufficient balance. Please reload via Deposit or choose Flutterwave gateway below."
                          : "Solde insuffisant. Veuillez recharger via Dépôt ou choisir la passerelle Flutterwave ci-dessous."}
                      </div>
                    )}
                  </div>
                )}

                {purchaseMethod === "flutterwave" && (
                  <div className="space-y-3" id="flw_purchase_fields">
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 rounded-lg font-mono flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <span className="font-bold">{language === "en" ? "Encrypted Server Payment Gateway" : "Passerelle Sécurisée Serveur Xamos"}</span>
                          <div className="text-[9px] text-slate-400 font-mono">Chiffrement SSL/TLS Côté Backend - Clés Protégées</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-bold text-amber-400 font-mono block">
                          {formatCurrencyAmount(selectedProduct.price, selectedCurrencyCode)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">{language === "en" ? "Payment Operator" : "Opérateur de Paiement"}</label>
                      <select
                        value={momoOperator}
                        onChange={(e) => setMomoOperator(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs text-white rounded-xl p-2.5 outline-none"
                      >
                        <option value="MTN">MTN MoMo (Cameroun, Bénin, Côte d'Ivoire)</option>
                        <option value="ORANGE">Orange Money (Cameroun, CI, Sénégal)</option>
                        <option value="WAVE">Wave (Sénégal, Côte d'Ivoire)</option>
                        <option value="MOOV">Moov Money (Afrique de l'Ouest)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">{language === "en" ? "Mobile Money Number (Debit)" : "Numéro Mobile Money (Débit)"}</label>
                      <input
                        type="text"
                        value={momoNumber}
                        onChange={(e) => setMomoNumber(e.target.value)}
                        placeholder="Ex: 692XXXXXX"
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl p-2.5 outline-none"
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={triggerPurchase}
                  disabled={isProcessingPurchase || (purchaseMethod === "wallet" && walletBalance < selectedProduct.price)}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-medium py-3 rounded-xl transition flex items-center justify-center gap-2 text-xs"
                >
                  {isProcessingPurchase ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>{language === "en" ? "Flutterwave v2 Transaction in progress..." : "Transaction Flutterwave v2 en cours..."}</span>
                    </>
                  ) : (
                    <span>{language === "en" ? "Validate & Proceed to Payment" : "Valider & Procéder au Paiement"}</span>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Code Product Preview Modal */}
      <AnimatePresence>
        {activeQrProduct && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 animate-fade-in" id="product_qr_modal">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-sm p-6 text-center relative"
            >
              <button
                onClick={() => setActiveQrProduct(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-display font-bold text-white text-base mb-1">
                {language === "en" ? "Product QR Code" : "QR Code du Produit"}
              </h3>
              <p className="text-xs text-slate-400 mb-5">{activeQrProduct.name}</p>

              {/* Vector QR Code */}
              <div className="bg-white p-4 rounded-2xl inline-block shadow-inner mb-4 relative group">
                <svg viewBox="0 0 100 100" className="w-40 h-40">
                  {/* Decorative QR code matrix */}
                  <rect x="5" y="5" width="25" height="25" fill="#0f172a" />
                  <rect x="10" y="10" width="15" height="15" fill="#ffffff" />
                  <rect x="12" y="12" width="11" height="11" fill="#0f172a" />

                  <rect x="70" y="5" width="25" height="25" fill="#0f172a" />
                  <rect x="75" y="10" width="15" height="15" fill="#ffffff" />
                  <rect x="77" y="12" width="11" height="11" fill="#0f172a" />

                  <rect x="5" y="70" width="25" height="25" fill="#0f172a" />
                  <rect x="10" y="75" width="15" height="15" fill="#ffffff" />
                  <rect x="12" y="77" width="11" height="11" fill="#0f172a" />

                  {/* Procedural dots based on product id */}
                  {Array.from({ length: 120 }).map((_, idx) => {
                    const row = 5 + (idx % 18) * 5;
                    const col = 5 + Math.floor(idx / 18) * 5;
                    // Keep corners empty
                    if ((row < 35 && col < 35) || (row > 65 && col < 35) || (row < 35 && col > 65)) {
                      return null;
                    }
                    const filled = (idx * activeQrProduct.id + 13) % 3 === 0 || (idx + 7) % 5 === 0;
                    return filled ? (
                      <rect key={idx} x={row} y={col} width="4.5" height="4.5" fill="#0f172a" rx="1" />
                    ) : null;
                  })}
                  {/* Center logo icon represent */}
                  <rect x="42" y="42" width="16" height="16" fill="#10b981" rx="4" />
                  <rect x="45" y="45" width="10" height="10" fill="#ffffff" rx="2" />
                </svg>
                <div className="absolute inset-0 bg-emerald-500/10 opacity-0 group-hover:opacity-100 transition duration-300 flex items-center justify-center rounded-2xl pointer-events-none">
                  <div className="bg-emerald-500 text-white font-mono text-[10px] py-1 px-2.5 rounded shadow">
                    SCAN OK
                  </div>
                </div>
              </div>

              {/* QR Metadata */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-left space-y-1 text-[11px] font-mono text-slate-400 mb-5">
                <div>PROD ID: <span className="text-white">XAM-PROD-{activeQrProduct.id}</span></div>
                <div>PRICE: <span className="text-emerald-400 font-bold">{activeQrProduct.price} CFA</span></div>
                <div>DAILY PAY: <span className="text-white">+{activeQrProduct.dailyEarnings} CFA</span></div>
                <div>EXPIRY: <span className="text-slate-300">{activeQrProduct.durationDays} {language === "en" ? "Days" : "Jours"}</span></div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    alert(language === "en" ? `QR Code for "${activeQrProduct.name}" downloaded successfully (XAM-PROD-${activeQrProduct.id}.png)` : `QR Code pour "${activeQrProduct.name}" téléchargé avec succès (XAM-PROD-${activeQrProduct.id}.png)`);
                    setActiveQrProduct(null);
                  }}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium py-2.5 rounded-xl border border-slate-700 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{language === "en" ? "Download" : "Télécharger"}</span>
                </button>
                <button
                  onClick={() => {
                    setScannedProductInfo(activeQrProduct);
                    setActiveQrProduct(null);
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{language === "en" ? "Buy (Scan)" : "Acheter (Scan)"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Camera Scanner Simulation Modal */}
      {showScannerModal && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 animate-fade-in" id="scanner_modal">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-6 text-center relative">
            <button
              onClick={() => setShowScannerModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display font-bold text-white text-base mb-1 flex items-center justify-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-400" />
              {language === "en" ? "Product Code Scanner" : "Scanner de Code Produit"}
            </h3>
            <p className="text-xs text-slate-400 mb-5">{language === "en" ? "Align the product QR code in the viewfinder" : "Alignez le QR code du produit dans le viseur"}</p>

            {/* Scanner Viewport with Real Camera */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl h-48 relative overflow-hidden flex items-center justify-center mb-5">
              {isCameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2">
                  <CameraOff className="w-8 h-8 text-slate-700" />
                  <span className="text-[10px] text-slate-600 font-mono uppercase">Camera inactive</span>
                </div>
              )}
              
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-32 h-32 border-2 border-emerald-500/60 rounded-xl relative">
                  {/* Glowing red scan line */}
                  <div className="absolute left-0 right-0 h-0.5 bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-bounce" style={{ top: '10%' }}></div>
                </div>
              </div>
              
              <div className="absolute inset-x-0 bottom-4 text-[10px] text-slate-500 font-mono bg-slate-950/80 backdrop-blur-sm py-1 px-2 mx-10 rounded">
                {language === "en" ? "REAL-TIME CAMERA STREAM" : "FLUX CAMÉRA TEMPS RÉEL"}
              </div>
            </div>

            {scannedProductInfo ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="bg-slate-950 p-4 rounded-xl border border-emerald-500/30 text-left flex gap-3 items-center">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-800">
                    <img 
                      src={scannedProductInfo.image} 
                      alt="" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&auto=format&fit=crop&q=80";
                      }}
                    />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-white">{scannedProductInfo.name}</div>
                    <div className="text-[10px] text-emerald-400 font-mono">{scannedProductInfo.price.toLocaleString()} CFA</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setScannedProductInfo(null)}
                    className="flex-1 bg-slate-800 text-slate-300 text-xs py-2.5 rounded-xl font-medium"
                  >
                    {language === "en" ? "Cancel" : "Annuler"}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProduct(scannedProductInfo);
                      setShowPurchaseModal(true);
                      setShowScannerModal(false);
                      setScannedProductInfo(null);
                    }}
                    className="flex-1 bg-emerald-600 text-white text-xs py-2.5 rounded-xl font-bold shadow-lg shadow-emerald-600/20"
                  >
                    {language === "en" ? "Finalize Purchase" : "Finaliser l'Achat"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase block text-left">
                  {language === "en" ? "Enter Product ID (Manual Input)" : "Saisir l'ID du Produit (Entrée Manuelle)"}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={scannerInput}
                    onChange={(e) => setScannerInput(e.target.value)}
                    placeholder={language === "en" ? "Product ID (e.g., 1 to 200)" : "ID du produit (Ex: 1 à 200)"}
                    className="flex-grow bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl px-3 py-2 outline-none"
                    id="scanner_input_id"
                  />
                  <button
                    onClick={handleSimulateScanner}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-xl font-medium transition"
                    id="scanner_submit_btn"
                  >
                    {language === "en" ? "Detect" : "Détecter"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Share Application Modal */}
      {showShareAppModal && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 animate-fade-in" id="share_app_modal">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm p-6 text-center relative">
            <button
              onClick={() => setShowShareAppModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display font-bold text-white text-base mb-1 flex items-center justify-center gap-2">
              <Share2 className="w-5 h-5 text-indigo-400" />
              {language === "en" ? "Share the Application" : "Partager l'Application"}
            </h3>
            <p className="text-xs text-slate-400 mb-5">{language === "en" ? "Scan the QR Code or copy the URL to invite your partners" : "Scannez le QR Code ou copiez l'URL pour inviter vos partenaires"}</p>

            {/* Custom Vector QR Code for App URL */}
            <div className="bg-white p-4 rounded-2xl inline-block shadow-inner mb-4 relative group">
              <svg viewBox="0 0 100 100" className="w-40 h-40">
                {/* Outer corners */}
                <rect x="5" y="5" width="25" height="25" fill="#4338ca" />
                <rect x="10" y="10" width="15" height="15" fill="#ffffff" />
                <rect x="12" y="12" width="11" height="11" fill="#4338ca" />

                <rect x="70" y="5" width="25" height="25" fill="#4338ca" />
                <rect x="75" y="10" width="15" height="15" fill="#ffffff" />
                <rect x="77" y="12" width="11" height="11" fill="#4338ca" />

                <rect x="5" y="70" width="25" height="25" fill="#4338ca" />
                <rect x="10" y="75" width="15" height="15" fill="#ffffff" />
                <rect x="12" y="77" width="11" height="11" fill="#4338ca" />

                {/* Procedural dots pattern for App Origin */}
                {Array.from({ length: 120 }).map((_, idx) => {
                  const row = 5 + (idx % 18) * 5;
                  const col = 5 + Math.floor(idx / 18) * 5;
                  if ((row < 35 && col < 35) || (row > 65 && col < 35) || (row < 35 && col > 65)) {
                    return null;
                  }
                  // App-specific design seed
                  const filled = (idx * 7 + 19) % 3 === 0 || (idx + 1) % 4 === 0;
                  return filled ? (
                    <rect key={idx} x={row} y={col} width="4.5" height="4.5" fill="#1e1b4b" rx="1" />
                  ) : null;
                })}

                {/* Inner brand emblem - replaced with Xamos Logo style */}
                <rect x="40" y="40" width="20" height="20" fill="#020617" rx="4" />
                <image href="/xamos_official_logo_v3.jpg" x="42" y="42" width="16" height="16" />
              </svg>
            </div>

            {/* URL Display and Action */}
            <div className="space-y-3">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-left">
                <span className="text-[9px] text-slate-500 uppercase font-mono block mb-1">{language === "en" ? "Share URL" : "URL de Partage"}</span>
                <div className="text-[11px] font-mono text-indigo-400 break-all select-all font-bold">
                  {"https://xamostinoman.com"}
                </div>
              </div>

              <button
                onClick={() => {
                  navigator.clipboard.writeText("https://xamostinoman.com");
                  alert(language === "en" ? "Application link copied to clipboard!" : "Lien de l'application copié dans le presse-papiers !");
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
              >
                {language === "en" ? "Copy URL" : "Copier l'URL"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUTO-TRADER MACHINE MODAL */}
      <AnimatePresence>
        {showAutoTraderModal && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in"
            id="autotrader_machine_modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAutoTraderModal(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-lg w-full p-3.5 sm:p-5 text-white relative shadow-2xl overflow-hidden space-y-3 max-h-[90vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAutoTraderModal(false);
                }}
                className="absolute top-3 right-3 text-slate-300 hover:text-white hover:bg-rose-600 transition p-1.5 rounded-full cursor-pointer bg-slate-950/90 border border-white/20 z-50 flex items-center justify-center w-7 h-7 shadow-lg active:scale-90"
                title="Fermer"
                aria-label="Fermer"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {autoTraderStep === "confirm" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5 pr-8">
                    <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/40 shrink-0">
                      <Bot className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                        <span>Machine d'Auto-Sélection Intelligente</span>
                        <span className="text-[8px] bg-amber-500/20 text-amber-300 font-mono px-1.5 py-0.5 rounded-full border border-amber-500/30">
                          IA Xamos
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Achetez automatiquement jusqu'à 100 produits rentables simultanément
                      </p>
                    </div>
                  </div>

                  {/* Quantity Selector: 1 to 100 products with input and slider */}
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="font-bold text-amber-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Nombre de Produits Automatiques :
                      </span>
                      <span className="font-mono text-white bg-amber-600 px-2 py-0.5 rounded text-[10px] font-bold">
                        {autoTraderQuantity} {autoTraderQuantity === 1 ? "Produit" : "Produits"}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="1"
                        max="100"
                        step="1"
                        value={autoTraderQuantity}
                        onChange={(e) => setAutoTraderQuantity(parseInt(e.target.value))}
                        className="flex-grow h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                      <div className="relative w-16">
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={autoTraderQuantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            if (!isNaN(val)) setAutoTraderQuantity(Math.min(100, Math.max(1, val)));
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1 px-2 text-xs font-mono font-bold text-center text-amber-300 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {[1, 4, 10, 50, 100].map((qty) => (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => setAutoTraderQuantity(qty)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold font-mono transition cursor-pointer border ${
                            autoTraderQuantity === qty
                              ? "bg-amber-500 text-slate-950 border-amber-400"
                              : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                          }`}
                        >
                          {qty}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Profitability Tier Selector for Auto-Trader */}
                  <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="font-bold text-cyan-300 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        Niveau de Rentabilité :
                      </span>
                      <span className="font-mono text-cyan-400 text-[10px] font-bold">
                        {autoProfitTier === "elevee" && "Plus Élevée (Max ROI)"}
                        {autoProfitTier === "moyen" && "Moyen (Équilibré)"}
                        {autoProfitTier === "faible" && "Faible (Stable/Sûr)"}
                        {autoProfitTier === "tous" && "Tous Niveaux"}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: "faible", label: "Faible", desc: "Stable & Sûr" },
                        { id: "moyen", label: "Moyen", desc: "Équilibré" },
                        { id: "elevee", label: "Plus Élevée", desc: "Max Rentabilité" }
                      ].map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setAutoProfitTier(tier.id as any)}
                          className={`py-1.5 px-1 rounded-lg text-[11px] font-bold font-mono transition cursor-pointer border flex flex-col items-center justify-center gap-0.5 ${
                            autoProfitTier === tier.id
                              ? "bg-cyan-500 text-slate-950 border-cyan-400 font-extrabold shadow-md shadow-cyan-500/20"
                              : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                          }`}
                        >
                          <span>{tier.label}</span>
                          <span className="text-[7px] uppercase tracking-tighter opacity-90 font-sans">{tier.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Selected Products Preview Swarm */}
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">
                      Sélection IA ({autoSelectedProductsList.length}) :
                    </span>
                    <div className="space-y-1">
                      {autoSelectedProductsList.map((p, idx) => (
                        <div key={p.id} className="p-1.5 bg-slate-950/80 border border-slate-800/80 rounded-lg flex items-center justify-between text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 text-[9px] font-mono font-bold flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="truncate">
                              <span className="font-bold text-slate-200 block truncate">{p.name}</span>
                              <span className="text-[9px] text-slate-400 font-mono">+{p.dailyEarnings.toLocaleString()} CFA/j</span>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-emerald-400 shrink-0 text-[11px] ml-2">
                            {p.price.toLocaleString()} CFA
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      Mode de Paiement de la Machine :
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAutoPurchaseMethod("wallet")}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer border flex items-center justify-center gap-2 ${
                          autoPurchaseMethod === "wallet"
                            ? "bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20"
                            : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Portefeuille</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAutoPurchaseMethod("flutterwave")}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer border flex items-center justify-center gap-2 ${
                          autoPurchaseMethod === "flutterwave"
                            ? "bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-md shadow-amber-500/20"
                            : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Mobile Money</span>
                      </button>
                    </div>

                    {autoPurchaseMethod === "flutterwave" && (
                      <div className="space-y-2 pt-2 border-t border-slate-800" id="auto_flw_fields">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Opérateur de Paiement</label>
                          <select
                            value={momoOperator}
                            onChange={(e) => setMomoOperator(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-xs text-white rounded-xl p-2 outline-none"
                          >
                            <option value="MTN">MTN MoMo (Cameroun, Bénin, Côte d'Ivoire)</option>
                            <option value="ORANGE">Orange Money (Cameroun, CI, Sénégal)</option>
                            <option value="WAVE">Wave (Sénégal, Côte d'Ivoire)</option>
                            <option value="MOOV">Moov Money (Afrique de l'Ouest)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Numéro Mobile Money (Débit)</label>
                          <input
                            type="text"
                            value={momoNumber}
                            onChange={(e) => setMomoNumber(e.target.value)}
                            placeholder="Ex: 692XXXXXX"
                            className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-xs font-mono text-white rounded-xl p-2 outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Financial Details */}
                  <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1 text-[11px]">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Total Prix Produits :</span>
                      <span className="font-bold font-mono text-emerald-400">{autoTotalProductsPrice.toLocaleString()} CFA</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Frais Machine (5%) :</span>
                      <span className="font-extrabold font-mono text-amber-400">{calcMachineFee.toLocaleString()} CFA</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Gains Quotidiens Totaux :</span>
                      <span className="font-bold font-mono text-emerald-400">+{autoTotalDailyEarnings.toLocaleString()} CFA/j</span>
                    </div>

                    <div className="flex justify-between items-center pt-1 border-t border-slate-800">
                      <span className="text-slate-200 font-bold">Total Requis :</span>
                      <span className="font-black font-mono text-cyan-400 text-xs">
                        {autoTotalCost.toLocaleString()} CFA
                      </span>
                    </div>

                    <div className="flex justify-between items-center pt-1 border-t border-slate-900 text-[10px]">
                      <span className="text-slate-400">Solde Portefeuille :</span>
                      <span className={`font-bold font-mono ${walletBalance >= autoTotalCost ? "text-emerald-400" : "text-rose-500"}`}>
                        {walletBalance.toLocaleString()} CFA
                      </span>
                    </div>
                  </div>

                  {autoPurchaseMethod === "wallet" && walletBalance < autoTotalCost && (
                    <div className="p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-[10px] text-rose-300">
                      ⚠️ Solde insuffisant ({walletBalance.toLocaleString()} CFA). Requis : {autoTotalCost.toLocaleString()} CFA.
                    </div>
                  )}

                  <button
                    onClick={handleExecuteAutoTrader}
                    disabled={autoPurchaseMethod === "wallet" && walletBalance < autoTotalCost}
                    className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 font-black py-3.5 rounded-2xl transition flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-amber-950/50"
                  >
                    <Cpu className="w-4.5 h-4.5 text-slate-950" />
                    <span>{autoPurchaseMethod === "flutterwave" ? `Payer ${autoTotalCost.toLocaleString()} CFA via Flutterwave` : `Acheter les ${autoSelectedProductsList.length} Produits avec l'IA`}</span>
                  </button>
                </div>
              )}

              {autoTraderStep === "scanning" && (
                <div className="py-8 text-center space-y-5">
                  <div className="w-16 h-16 bg-amber-500/20 border-2 border-amber-500 text-amber-400 rounded-2xl flex items-center justify-center mx-auto animate-pulse shadow-lg shadow-amber-500/20">
                    <Cpu className="w-8 h-8 animate-spin" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display font-bold text-base text-white">
                      Analyse & Achats Automatiques des Produits...
                    </h3>
                    <p className="text-xs text-amber-300 font-mono">
                      {autoTraderMessage}
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 p-0.5">
                    <motion.div
                      className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full"
                      initial={{ width: "0%" }}
                      animate={{ width: `${autoTraderProgress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {autoTraderStep === "success" && (
                <div className="space-y-5 text-center py-2 animate-fade-in">
                  <div className="w-16 h-16 bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-lg text-emerald-400">
                      {purchasedAutoProducts.length} Produit(s) Acquis avec Succès !
                    </h3>
                    <p className="text-xs text-slate-300 max-w-sm mx-auto">
                      La Machine d'Auto-Choix IA a activé vos contrats d'investissement automatiques dans votre portefeuille :
                    </p>
                  </div>

                  {/* Purchased list summary */}
                  <div className="p-3 bg-slate-950 rounded-2xl border border-emerald-500/40 text-left space-y-2 max-h-48 overflow-y-auto">
                    {purchasedAutoProducts.map((prod, idx) => (
                      <div key={prod.id + idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-1 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-white text-xs">#{idx + 1} {prod.name}</span>
                          <span className="font-bold font-mono text-emerald-400">{prod.price.toLocaleString()} CFA</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                          <span>Gains: <strong className="text-amber-400">+{prod.dailyEarnings.toLocaleString()} CFA/j</strong></span>
                          <span>Durée: {prod.durationDays} jours</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-300">Gains Quotidiens Combinés :</span>
                    <span className="font-extrabold text-emerald-400 text-sm">
                      +{(purchasedAutoProducts.reduce((s, p) => s + p.dailyEarnings, 0)).toLocaleString()} CFA/jour
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setShowAutoTraderModal(false);
                      setActiveMarketTab("catalog");
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-2xl transition text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-emerald-950/50"
                  >
                    Voir Mon Portefeuille d'Investissements
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mandatory Facial KYC Modal */}
      <BiometricSecurityModal
        isOpen={showKycModal}
        onClose={() => setShowKycModal(false)}
        onSuccess={() => {
          setIsKycDone(true);
          setShowKycModal(false);
          setShowPurchaseModal(true);
        }}
        title="Vérification KYC Visage Obligatoire"
        description="Conformément aux normes COSUMAF & Flutterwave, la vérification faciale biométrique par caméra est obligatoire avant tout achat d'investissement."
        transactionAmount={selectedProduct?.price}
        currencySymbol="CFA"
      />

      <SocialShareModal
        isOpen={!!shareProduct}
        onClose={() => setShareProduct(null)}
        shareUrl={window.location.href}
        shareTitle={shareProduct ? `Opportunité d'Investissement - ${shareProduct.name} | Xamos Tinoman (Profit: +${shareProduct.dailyEarnings} CFA/j)` : undefined}
        imageUrl={shareProduct?.image}
      />
    </div>
  );
}
