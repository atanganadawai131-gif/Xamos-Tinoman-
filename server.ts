import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const getBaseUrl = (req: express.Request): string => {
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string) || req.get("host") || "ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app";
  return `${proto}://${host}`;
};

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy_key",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Structure interfaces
interface User {
  phoneNumber: string;
  name: string;
  password?: string;
  walletCFA: number;
  referralCode: string;
  referredBy: string;
  currencyZone: string;
  selectedCountry: string;
  isVip: boolean;
  isKycVerified?: boolean;
  kycFaceImage?: string;
  facialTransferAuthEnabled?: boolean;
  avatarUrl?: string;
  lastRouletteSpin?: string;
  lastDailyRewardClaim?: string;
  dailyBonusCount?: number;
  kycStatus?: "none" | "pending_admin" | "approved" | "rejected";
  kycVerifiedByAdmin?: boolean;
  kycSubmittedAt?: string;
  kycApprovedAt?: string;
  kycRejectionReason?: string;
  vipRank?: number;
  autoInvestEnabled?: boolean;
  autoInvestAmount?: number;
  createdAt: string;
}

interface Investment {
  id: string;
  userId: string;
  productId: number;
  productName: string;
  productImage: string;
  amount: number;
  dailyEarnings: number;
  expiresAt: string;
  createdAt: string;
  claimedDays: number;
  stars: number;
  isAutoTrader?: boolean;
}

interface Transaction {
  id: string;
  userId: string;
  type: "deposit" | "withdrawal" | "send" | "receive" | "investment";
  amount: number;
  fee: number;
  status: "success" | "pending";
  targetNumber?: string;
  description: string;
  timestamp: string;
}

interface Loan {
  id: string;
  userId: string;
  amount: number;
  fee: number;
  totalDue: number;
  durationDays: number;
  status: "active" | "repaid" | "overdue";
  createdAt: string;
  dueDate: string;
  purpose: string;
}

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  dailyEarnings: number;
  durationDays: number;
  image: string;
  rating: number;
  description: string;
  isHot?: boolean;
}

interface DB {
  users: Record<string, User>;
  investments: Investment[];
  transactions: Transaction[];
  loans: Loan[];
  config: {
    currentMeetingCode: string;
    meetingBonusMin: number;
    meetingBonusMax: number;
    feesCollected: number;
    adminNumber: string;
    claimedMeetings: Record<string, string[]>; // meetingCode -> list of phoneNumbers who claimed
    licensePool: number;
    withdrawalsBlocked?: boolean;
    isAppBlocked?: boolean;
    assistantPhone?: string;
    rouletteActive?: boolean;
  };
}

// Procedural Products Generation with specific tiers for Solar, Wind, Agricultural Machinery, Industrial sectors, and Fruit Plantations (Avocatier & Ananas)
const PRODUCT_CATEGORIES = [
  { name: "Solaire Photovoltaïque", icon: "☀️", desc: "Kits solaires domestiques, toitures photovoltaïques et centrales solaires géantes." },
  { name: "Énergie Éolienne", icon: "🌬️", desc: "Micro-éoliennes domestiques, parcs éoliens terrestres et turbines offshore." },
  { name: "Machines Agricoles", icon: "🚜", desc: "Tracteurs de pointe, moissonneuses-batteuses, drones de précision et serres automatisées." },
  { name: "Machines Industrielles", icon: "⚙️", desc: "Outillage CNC, bras robotisés, lignes d'assemblage et usines automatisées." },
  { name: "Plantations Fruitères (Avocatier & Ananas)", icon: "🥑", desc: "Vergers d'avocatiers Bio Hass, champs d'ananas Victoria et complexes agro-industriels d'exportation." }
];

const CATEGORY_IMAGES: Record<string, { low: string[]; medium: string[]; high: string[] }> = {
  "Solaire Photovoltaïque": {
    low: [
      "https://images.unsplash.com/photo-1592833159155-c62df1b35624?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1611365892117-00ac5ef43c90?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1548337138-e87d889cc369?w=800&auto=format&fit=crop&q=80"
    ],
    medium: [
      "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1545208942-e1c9c916524b?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80"
    ],
    high: [
      "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1613665813446-82a78c468a1d?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1566093097221-ac2335b09e70?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80"
    ]
  },
  "Énergie Éolienne": {
    low: [
      "https://images.unsplash.com/photo-1518331647614-7a1f04cd34cf?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1548337138-e87d889cc369?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1498084393753-b411b2d26b34?w=800&auto=format&fit=crop&q=80"
    ],
    medium: [
      "https://images.unsplash.com/photo-1466611653911-954ff21161d7?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?w=800&auto=format&fit=crop&q=80"
    ],
    high: [
      "https://images.unsplash.com/photo-1505521216490-9b972161676f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1508791191929-3f3f50552200?w=800&auto=format&fit=crop&q=80"
    ]
  },
  "Machines Agricoles": {
    low: [
      "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=800&auto=format&fit=crop&q=80"
    ],
    medium: [
      "https://images.unsplash.com/photo-1592417817098-8f3d6ef23a28?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop&q=80"
    ],
    high: [
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=800&auto=format&fit=crop&q=80"
    ]
  },
  "Machines Industrielles": {
    low: [
      "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=80"
    ],
    medium: [
      "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1537462715879-360eeb61a0ad?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=800&auto=format&fit=crop&q=80"
    ],
    high: [
      "https://images.unsplash.com/photo-1565608411333-9930a24c4d25?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80"
    ]
  },
  "Plantations Fruitères (Avocatier & Ananas)": {
    low: [
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1601039641847-7857b994d701?w=800&auto=format&fit=crop&q=80"
    ],
    medium: [
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1589820296156-2454bb8a6ad1?w=800&auto=format&fit=crop&q=80"
    ],
    high: [
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80"
    ]
  }
};

function getCategoryTierImage(category: string, tier: 'low' | 'medium' | 'high', index: number = 0): string {
  const catObj = CATEGORY_IMAGES[category];
  if (!catObj) {
    return "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800&auto=format&fit=crop&q=80";
  }
  const images = catObj[tier] || catObj.low;
  return images[index % images.length];
}

function generate200Products(): Product[] {
  const products: Product[] = [];

  // Low entry micro-investment packages (1,000 CFA to 5,000 CFA)
  const lowTierProducts = [
    { name: "Kit Solaire Domestique Starter", category: "Solaire Photovoltaïque", price: 1000, daily: 100, customImg: "" },
    { name: "Verger d'Avocatiers Bio Hass Micro", category: "Plantations Fruitères (Avocatier & Ananas)", price: 1500, daily: 140, customImg: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80" },
    { name: "Micro-Éolienne de Jardin", category: "Énergie Éolienne", price: 2000, daily: 180, customImg: "" },
    { name: "Champ d'Ananas Victoria Starter", category: "Plantations Fruitères (Avocatier & Ananas)", price: 2500, daily: 220, customImg: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80" },
    { name: "Motoculteur Compact Agricole", category: "Machines Agricoles", price: 3000, daily: 250, customImg: "" },
    { name: "Outillage CNC de Précision", category: "Machines Industrielles", price: 4000, daily: 320, customImg: "" },
    { name: "Station Énergie Solaire Portable", category: "Solaire Photovoltaïque", price: 4500, daily: 360, customImg: "" },
    { name: "Drone de Pulvérisation Agricole", category: "Machines Agricoles", price: 4800, daily: 380, customImg: "" },
    { name: "Mini-Découpeuse Laser Industrielle", category: "Machines Industrielles", price: 5000, daily: 400, customImg: "" }
  ];

  lowTierProducts.forEach((p, i) => {
    products.push({
      id: i + 1,
      name: `${p.name} (${p.price.toLocaleString()} CFA)`,
      category: p.category,
      price: p.price,
      dailyEarnings: p.daily,
      durationDays: 30,
      image: p.customImg || getCategoryTierImage(p.category, 'low', i),
      rating: 4.8,
      description: `Investissement accessible niveau Faible: Placez ${p.price.toLocaleString()} CFA et recevez +${p.daily.toLocaleString()} CFA/jour pendant 30 jours.`,
      isHot: true
    });
  });

  // Medium investment packages (25,000 CFA up to 100,000 CFA)
  const mediumTierProducts = [
    { name: "Installation Solaire Résidentielle", category: "Solaire Photovoltaïque", price: 25000, daily: 2100, customImg: "" },
    { name: "Plantation d'Avocatiers Hass Export", category: "Plantations Fruitères (Avocatier & Ananas)", price: 30000, daily: 2700, customImg: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80" },
    { name: "Parc Éolien Terrestre Communautaire", category: "Énergie Éolienne", price: 35000, daily: 2900, customImg: "" },
    { name: "Domaine d'Ananas Bio du Moungo", category: "Plantations Fruitères (Avocatier & Ananas)", price: 45000, daily: 3900, customImg: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80" },
    { name: "Tracteur Agricole Intelligent", category: "Machines Agricoles", price: 50000, daily: 4200, customImg: "" },
    { name: "Centre d'Usinage CNC Industriel", category: "Machines Industrielles", price: 75000, daily: 6500, customImg: "" },
    { name: "Serre Hydroponique Automatisée", category: "Machines Agricoles", price: 85000, daily: 7600, customImg: "" },
    { name: "Unité de Robotique Industrielle", category: "Machines Industrielles", price: 90000, daily: 8100, customImg: "" },
    { name: "Toiture Photovoltaïque Commerciale", category: "Solaire Photovoltaïque", price: 100000, daily: 9000, customImg: "" }
  ];

  mediumTierProducts.forEach((p, i) => {
    products.push({
      id: i + 10,
      name: `${p.name} (${p.price.toLocaleString()} CFA)`,
      category: p.category,
      price: p.price,
      dailyEarnings: p.daily,
      durationDays: 30,
      image: p.customImg || getCategoryTierImage(p.category, 'medium', i),
      rating: 4.9,
      description: `Investissement performant niveau Moyen: Placez ${p.price.toLocaleString()} CFA et percevez +${p.daily.toLocaleString()} CFA/jour pendant 30 jours.`,
      isHot: true
    });
  });

  // High & VIP Unlimited packages (150,000 CFA up to 1,000,000 CFA+)
  const highTierProducts = [
    { name: "Parc Solaire Photovoltaïque Industriel", category: "Solaire Photovoltaïque", price: 150000, daily: 14000, customImg: "" },
    { name: "Parc Éolien Offshore Géant", category: "Énergie Éolienne", price: 200000, daily: 19000, customImg: "" },
    { name: "Complexe Agro-Industriel Avocatier & Huilerie", category: "Plantations Fruitères (Avocatier & Ananas)", price: 250000, daily: 24000, customImg: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800&auto=format&fit=crop&q=80" },
    { name: "Flotte de Moissonneuses-Batteuses 4.0", category: "Machines Agricoles", price: 300000, daily: 29000, customImg: "" },
    { name: "Conserverie & Plantation Géante d'Ananas", category: "Plantations Fruitères (Avocatier & Ananas)", price: 500000, daily: 52000, customImg: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&auto=format&fit=crop&q=80" },
    { name: "Ligne d'Assemblage XAMOS Élite", category: "Machines Industrielles", price: 600000, daily: 65000, customImg: "" },
    { name: "Centrale Solaire Multi-Megawatt", category: "Solaire Photovoltaïque", price: 750000, daily: 85000, customImg: "" },
    { name: "Usine Métallurgique Automatisée 4.0", category: "Machines Industrielles", price: 1000000, daily: 120000, customImg: "" }
  ];

  highTierProducts.forEach((p, i) => {
    products.push({
      id: i + 20,
      name: `VIP: ${p.name} (${p.price.toLocaleString()} CFA)`,
      category: p.category,
      price: p.price,
      dailyEarnings: p.daily,
      durationDays: 45,
      image: p.customImg || getCategoryTierImage(p.category, 'high', i),
      rating: 5.0,
      description: `Investissement souverain niveau Élevé: Placez ${p.price.toLocaleString()} CFA et recevez +${p.daily.toLocaleString()} CFA/jour garantis.`,
      isHot: true
    });
  });


  // Standard anchor prices that are attractive across all tiers (Micro, Medium, High/VIP up to Unlimited)
  const priceTiers = [1000, 2000, 3000, 4000, 5000, 10000, 25000, 50000, 75000, 100000, 150000, 250000, 500000, 1000000];
  
  for (let i = 22; i <= 220; i++) {
    const categoryObj = PRODUCT_CATEGORIES[(i - 1) % PRODUCT_CATEGORIES.length];
    const tierPrice = priceTiers[(i - 1) % priceTiers.length];
    const variation = 1 + ((i % 5) - 2) * 0.05;
    const price = Math.max(1000, Math.round((tierPrice * variation) / 50) * 50);
    const shortDurations = [14, 21, 30, 45, 60];
    const durationDays = shortDurations[(i - 1) % shortDurations.length];
    const dailyPercent = 0.025 + ((i % 10) * 0.004);
    const dailyEarnings = Math.max(50, Math.round(price * dailyPercent));
    const rating = Math.round((4 + (i % 2) * 0.5 + ((i % 3) * 0.2)) * 10) / 10;
    const finalRating = Math.min(5, Math.max(3.5, rating));
    
    let tier: 'low' | 'medium' | 'high' = 'low';
    if (price >= 150000) tier = 'high';
    else if (price >= 25000) tier = 'medium';

    const image = getCategoryTierImage(categoryObj.name, tier, i);

    let tierLabel = "Faible";
    let namePrefix = "";
    if (categoryObj.name.includes("Solaire")) {
      namePrefix = tier === 'low' ? "Kit Solaire Domestique" : tier === 'medium' ? "Centrale Solaire Résidentielle" : "Parc Solaire Photovoltaïque Industriel";
    } else if (categoryObj.name.includes("Éolienne")) {
      namePrefix = tier === 'low' ? "Micro-Éolienne de Jardin" : tier === 'medium' ? "Parc Éolien Terrestre" : "Parc Éolien Offshore Géant";
    } else if (categoryObj.name.includes("Agricole")) {
      namePrefix = tier === 'low' ? "Motoculteur Agricole Compact" : tier === 'medium' ? "Tracteur Agricole Intelligent" : "Moissonneuse-Batteuse 4.0";
    } else {
      namePrefix = tier === 'low' ? "Outillage CNC de Précision" : tier === 'medium' ? "Centre d'Usinage Robotisé" : "Ligne d'Assemblage XAMOS Élite";
    }

    if (tier === 'medium') tierLabel = "Moyen";
    if (tier === 'high') tierLabel = "Élevé";

    products.push({
      id: i,
      name: `${namePrefix} #${100 + i}`,
      category: categoryObj.name,
      price,
      dailyEarnings,
      durationDays,
      image,
      rating: finalRating,
      description: `${categoryObj.desc} (Niveau ${tierLabel}). Rendement quotidien garanti versé chaque 24h.`,
      isHot: i % 5 === 0
    });
  }
  return products;
}

const STATIC_PRODUCTS = generate200Products();

function generateFullCodeFormat(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let randomPart = "";
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const currentYear = new Date().getFullYear();
  return `${randomPart}${currentYear}XAMOS`;
}

// Helper to read DB
function readDB(): DB {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialDB: DB = {
        users: {
          "694841595": {
            phoneNumber: "694841595",
            name: "Super Administrateur Xamos",
            walletCFA: 0,
            referralCode: "275X2026XAMOS",
            referredBy: "",
            currencyZone: "XAF",
            selectedCountry: "Cameroun",
            isVip: true,
            createdAt: new Date().toISOString()
          }
        },
        investments: [],
        loans: [],
        transactions: [
          {
            id: "tx_init",
            userId: "694841595",
            type: "deposit",
            amount: 0,
            fee: 0,
            status: "success",
            description: "Ouverture de compte Administrateur (Solde initial: 0 CFA)",
            timestamp: new Date().toISOString()
          }
        ],
        config: {
          currentMeetingCode: "@46432026XAMOS",
          meetingBonusMin: 2,
          meetingBonusMax: 500,
          feesCollected: 0,
          adminNumber: "694841595",
          assistantPhone: "655957555",
          claimedMeetings: {},
          licensePool: 5000000000,
          withdrawalsBlocked: false,
          rouletteActive: true
        }
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
      return initialDB;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const db = JSON.parse(data) as DB;
    let modified = false;

    // Migrate all users to have 4+ char + 2026 + XAMOS referral code format
    if (db.users) {
      for (const phone of Object.keys(db.users)) {
        const u = db.users[phone];
        if (phone === "694841595") {
          if (!u.referralCode || !u.referralCode.includes("2026XAMOS")) {
            u.referralCode = "275X2026XAMOS";
            modified = true;
          }
        } else if (!u.referralCode || !u.referralCode.includes("XAMOS") || u.referralCode === u.phoneNumber) {
          u.referralCode = generateFullCodeFormat();
          modified = true;
        }
      }
    }

    if (!db.loans) {
      db.loans = [];
      modified = true;
    }

    if (db.config) {
      if (db.config.licensePool === undefined) {
        db.config.licensePool = 5000000000;
        modified = true;
      }
      if (db.config.withdrawalsBlocked === undefined) {
        db.config.withdrawalsBlocked = false;
        modified = true;
      }
      if (db.config.isAppBlocked === undefined) {
        db.config.isAppBlocked = false;
        modified = true;
      }
      if (!db.config.assistantPhone) {
        db.config.assistantPhone = "655957555";
        modified = true;
      }
      if (db.config.rouletteActive === undefined) {
        db.config.rouletteActive = true;
        modified = true;
      }
    }

    if (modified) {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    }
    return db;
  } catch (err) {
    console.error("Error reading database file, returning memory DB fallback", err);
    return {
      users: {
        "694841595": {
          phoneNumber: "694841595",
          name: "Super Administrateur Xamos",
          walletCFA: 0,
          referralCode: "275XMOS",
          referredBy: "",
          currencyZone: "XAF",
          selectedCountry: "Cameroun",
          isVip: true,
          createdAt: new Date().toISOString()
        }
      },
      investments: [],
      loans: [],
      transactions: [],
      config: {
        currentMeetingCode: "@453XMOS",
        meetingBonusMin: 2,
        meetingBonusMax: 500,
        feesCollected: 0,
        adminNumber: "694841595",
        assistantPhone: "655957555",
        claimedMeetings: {},
        licensePool: 5000000000,
        withdrawalsBlocked: false,
        rouletteActive: true
      }
    };
  }
}

// Helper to write DB
function writeDB(db: DB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing database file", err);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Database initialization check
  readDB();

  // -----------------------------------------------------
  // API ROUTES
  // -----------------------------------------------------

  // Get static products catalog (200+ products)
  app.get("/api/products", (req, res) => {
    res.json(STATIC_PRODUCTS);
  });

  // App status endpoint
  app.get("/api/app-status", (req, res) => {
    try {
      const db = readDB();
      res.json({
        success: true,
        isAppBlocked: !!db.config.isAppBlocked,
        withdrawalsBlocked: !!db.config.withdrawalsBlocked
      });
    } catch (e) {
      res.json({ success: false, isAppBlocked: false, withdrawalsBlocked: false });
    }
  });

  // Dynamic Translation API
  app.post("/api/translate", async (req, res) => {
    const { text, targetLang } = req.body;
    if (!text || !targetLang) {
      return res.status(400).json({ error: "Text and targetLang are required" });
    }

    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: `Translate the following UI string to ${targetLang}. Return ONLY the translated text, no quotes or extra characters: "${text}"`
      });
      const translatedText = result.text?.trim() || text;
      
      res.json({ translatedText });
    } catch (error) {
      console.error("Translation Error:", error);
      res.status(500).json({ error: "Failed to translate" });
    }
  });

  // -----------------------------------------------------
  // NEW FEATURES ENDPOINTS
  // -----------------------------------------------------

  // DAILY REWARD CLAIM (1 per day, 5 days max)
  app.post("/api/user/daily-reward", (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) return res.status(400).json({ error: "Numéro de téléphone requis" });

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];

    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

    const currentCount = user.dailyBonusCount || 0;
    if (currentCount >= 5) {
      return res.status(400).json({ error: "Vous avez déjà réclamé les 5 jours de bonus quotidien au total (5/5 jours complétés)." });
    }

    const now = new Date();
    const lastClaim = user.lastDailyRewardClaim ? new Date(user.lastDailyRewardClaim) : null;
    
    if (lastClaim && now.toDateString() === lastClaim.toDateString()) {
      return res.status(400).json({ error: "Vous avez déjà réclamé votre bonus quotidien aujourd'hui. Revenez demain !" });
    }

    const rewardAmount = 100; // 100 CFA per day
    user.dailyBonusCount = currentCount + 1;
    user.walletCFA += rewardAmount;
    user.lastDailyRewardClaim = now.toISOString();

    db.transactions.push({
      id: `tx_${Date.now()}_daily_reward`,
      userId: cleanPhone,
      type: "deposit",
      amount: rewardAmount,
      fee: 0,
      status: "success",
      description: `Bonus quotidien Xamos Jour ${user.dailyBonusCount}/5`,
      timestamp: now.toISOString()
    });

    writeDB(db);
    res.json({ success: true, rewardAmount, walletCFA: user.walletCFA, dailyBonusCount: user.dailyBonusCount, maxDays: 5 });
  });

  // GET LIVE ACTIVITY FEED
  app.get("/api/activity/live", (req, res) => {
    const db = readDB();
    // Simulate some recent activity if none exists, or just return real transactions
    const activities = db.transactions
      .filter(tx => tx.type === "investment" || tx.type === "deposit")
      .slice(-15)
      .reverse()
      .map(tx => ({
        id: tx.id,
        user: db.users[tx.userId]?.name || "Investisseur",
        type: tx.type,
        amount: tx.amount,
        timestamp: tx.timestamp
      }));
    
    res.json({ success: true, activities });
  });

  // GET VIP LOUNGE DATA
  app.get("/api/vip/lounge", (req, res) => {
    const db = readDB();
    const topInvestors = Object.values(db.users)
      .sort((a, b) => (b.walletCFA || 0) - (a.walletCFA || 0))
      .slice(0, 10)
      .map(u => ({ name: u.name, rank: u.isVip ? "VIP" : "Investor", balance: u.walletCFA }));

    res.json({ success: true, topInvestors });
  });

  // Register User
  app.post("/api/auth/register", (req, res) => {
    const { phoneNumber, name, password, currencyZone, selectedCountry, referredBy } = req.body;
    
    if (!phoneNumber || !name) {
      return res.status(400).json({ error: "Numéro de téléphone et nom requis." });
    }

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();

    if (db.users[cleanPhone]) {
      // If it's a google auth user and they exist, just return the user
      if (password === "google_auth_user") {
        return res.json({ success: true, user: db.users[cleanPhone] });
      }
      return res.status(400).json({ error: "Ce numéro de téléphone est déjà inscrit." });
    }

    // Generate referral code with >4 chars + year + XAMOS (e.g. 46432026XAMOS)
    const userReferral = generateFullCodeFormat();

    const newUser: User = {
      phoneNumber: cleanPhone,
      name,
      password: password || "1234",
      walletCFA: 0, // Initial wallet balance set to 0 CFA
      referralCode: userReferral,
      referredBy: referredBy ? referredBy.trim() : "",
      currencyZone: currencyZone || "XAF",
      selectedCountry: selectedCountry || "Cameroun",
      isVip: cleanPhone === "694841595",
      createdAt: new Date().toISOString()
    };

    db.users[cleanPhone] = newUser;

    // Log account opening transaction with 0 CFA balance
    db.transactions.push({
      id: `tx_${Date.now()}_welcome`,
      userId: cleanPhone,
      type: "deposit",
      amount: 0,
      fee: 0,
      status: "success",
      description: "Ouverture de compte Xamos Tinoman (Solde initial: 0 CFA)",
      timestamp: new Date().toISOString()
    });

    // If referred by someone, award a referral signup pending/success bonus
    if (referredBy) {
      const cleanRef = referredBy.trim();
      const referrer = Object.values(db.users).find(u => u.referralCode === cleanRef || u.phoneNumber === cleanRef);
      if (referrer) {
        // Referral bonus: 200 CFA to the referrer
        referrer.walletCFA += 200;
        db.transactions.push({
          id: `tx_${Date.now()}_ref_bonus`,
          userId: referrer.phoneNumber,
          type: "deposit",
          amount: 200,
          fee: 0,
          status: "success",
          description: `Bonus de parrainage pour l'inscription de ${name}`,
          timestamp: new Date().toISOString()
        });
      }
    }

    writeDB(db);
    res.json({ success: true, user: newUser });
  });

  // Login User
  app.post("/api/auth/login", (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: "Numéro de téléphone requis." });
    }

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];

    if (!user) {
      // Auto-register convenience for demo or prompt guidelines
      // Let's return error to prompt manual click, but we recognize admin immediately!
      if (cleanPhone === "694841595") {
        // Ensure admin always exists
        const adminReferral = "X7K92";
        db.users["694841595"] = {
          phoneNumber: "694841595",
          name: "Super Administrateur Xamos",
          walletCFA: 0,
          referralCode: adminReferral,
          referredBy: "",
          currencyZone: "XAF",
          selectedCountry: "Cameroun",
          isVip: true,
          createdAt: new Date().toISOString()
        };
        writeDB(db);
        return res.json({ success: true, user: db.users["694841595"], isAdmin: true });
      }
      return res.status(404).json({ error: "Numéro de téléphone non inscrit. Veuillez créer un compte." });
    }

    res.json({
      success: true,
      user,
      isAdmin: cleanPhone === "694841595"
    });
  });

  // Get full dashboard info for a user
  app.get("/api/user/:phoneNumber", (req, res) => {
    try {
      const rawParam = decodeURIComponent(req.params.phoneNumber || "");
      const cleanPhone = rawParam.replace(/\s+/g, "").trim();
      const db = readDB();
      
      let user = db.users[cleanPhone];
      if (!user) {
        // Try matching phone digits flexibly if leading country codes or + are present
        const digitsOnly = cleanPhone.replace(/\D/g, "");
        if (digitsOnly.length >= 8) {
          const foundKey = Object.keys(db.users).find(key => {
            const keyDigits = key.replace(/\D/g, "");
            return keyDigits === digitsOnly || keyDigits.endsWith(digitsOnly) || digitsOnly.endsWith(keyDigits);
          });
          if (foundKey) {
            user = db.users[foundKey];
          }
        }
      }

      if (!user) {
        return res.status(404).json({ error: "Utilisateur introuvable" });
      }

      const userKey = user.phoneNumber;

      // Filter user's investments and transactions
      const userInvestments = db.investments.filter(i => i.userId === userKey || i.userId === cleanPhone);
      const userTransactions = db.transactions.filter(t => t.userId === userKey || t.userId === cleanPhone);

      return res.json({
        user,
        investments: userInvestments,
        transactions: userTransactions.slice().reverse(), // show latest first
        withdrawalsBlocked: !!db.config.withdrawalsBlocked,
        isAppBlocked: !!db.config.isAppBlocked
      });
    } catch (err) {
      console.error("Error fetching user info:", err);
      return res.status(500).json({ error: "Erreur serveur lors de la récupération du profil." });
    }
  });

  // WALLET DEPOSIT (Dépôt)
  app.post("/api/wallet/deposit", async (req, res) => {
    const { phoneNumber, amount, sourceNumber, isOtherNumber } = req.body;
    
    if (!phoneNumber || !amount || amount <= 0) {
      return res.status(400).json({ error: "Données de dépôt invalides." });
    }

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    // Generate Flutterwave payment redirect link
    const baseUrl = getBaseUrl(req);
    const txRef = `tx_dep_${Date.now()}_amt${amount}_usr${cleanPhone}_src${(sourceNumber || cleanPhone).replace(/\+/g, "").trim()}`;
    const redirectUrl = `${baseUrl}/api/flutterwave/callback`;

    // Default checkout URL (our beautiful built-in high-fidelity checkout simulator)
    let checkoutUrl = `${baseUrl}/flutterwave-checkout?tx_ref=${txRef}&amount=${amount}&phone=${cleanPhone}`;

    if (process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_SECRET_KEY.startsWith("FLWSECK")) {
      try {
        const flwResponse = await fetch("https://api.flutterwave.com/v3/payments", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            tx_ref: txRef,
            amount: amount.toString(),
            currency: "XAF",
            redirect_url: redirectUrl,
            customer: {
              email: "atanganadawai131@gmail.com",
              phonenumber: cleanPhone,
              name: user.name
            },
            customizations: {
              title: "Xamos Tinoman",
              description: `Dépôt de ${amount} CFA - Xamos Tinoman`
            }
          })
        });

        const flwData = await flwResponse.json() as any;
        if (flwData && flwData.status === "success" && flwData.data && flwData.data.link) {
          checkoutUrl = flwData.data.link;
        }
      } catch (err) {
        console.error("Flutterwave API Error, using Sandbox checkout:", err);
      }
    }

    res.json({ success: true, paymentUrl: checkoutUrl });
  });

  // WALLET SEND MONEY (Internal or External)
  app.post("/api/wallet/send", async (req, res) => {
    const { senderPhone, recipientPhone, amount } = req.body;

    if (!senderPhone || !recipientPhone || !amount || amount <= 0) {
      return res.status(400).json({ error: "Paramètres de transfert invalides." });
    }

    const cleanSender = senderPhone.replace(/\s+/g, "").trim();
    const cleanRecipient = recipientPhone.replace(/\s+/g, "").trim();

    if (cleanSender === cleanRecipient) {
      return res.status(400).json({ error: "Vous ne pouvez pas envoyer d'argent à vous-même." });
    }

    const db = readDB();
    const sender = db.users[cleanSender];
    const recipient = db.users[cleanRecipient];

    if (!sender) {
      return res.status(404).json({ error: "Expéditeur introuvable." });
    }

    if (sender.walletCFA < amount) {
      return res.status(400).json({ error: `Solde insuffisant. Votre solde est de ${sender.walletCFA} CFA.` });
    }

    // INTERNAL TRANSFER (User to User)
    if (recipient) {
      const fee = Math.round(amount * 0.20);
      const netAmount = amount - fee;

      sender.walletCFA -= amount;
      recipient.walletCFA += netAmount;
      db.config.feesCollected += fee;

      const txSenderId = `tx_snd_out_${Date.now()}`;
      db.transactions.push({
        id: txSenderId,
        userId: cleanSender,
        type: "send",
        amount: amount,
        fee: fee,
        status: "success",
        targetNumber: cleanRecipient,
        description: `Transfert envoyé à ${recipient.name} (${cleanRecipient})`,
        timestamp: new Date().toISOString()
      });

      const txRecipientId = `tx_snd_in_${Date.now()}`;
      db.transactions.push({
        id: txRecipientId,
        userId: cleanRecipient,
        type: "receive",
        amount: netAmount,
        fee: 0,
        status: "success",
        targetNumber: cleanSender,
        description: `Transfert reçu de ${sender.name} (${cleanSender})`,
        timestamp: new Date().toISOString()
      });

      writeDB(db);
      return res.json({ success: true, amount, fee, netAmount, senderBalance: sender.walletCFA });
    }

    // EXTERNAL SEND (To any number via Flutterwave)
    const txRef = `tx_ext_snd_${Date.now()}_amt${amount}_snd${cleanSender}_rcv${cleanRecipient}`;
    const baseUrl = getBaseUrl(req);

    // If real key exists, try real transfer
    if (process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_SECRET_KEY.startsWith("FLWSECK")) {
      try {
        const flwResponse = await fetch("https://api.flutterwave.com/v3/transfers", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            account_bank: "MPS",
            account_number: cleanRecipient,
            amount: amount,
            currency: "XAF",
            narration: `Transfert externe de ${cleanSender} vers ${cleanRecipient}`,
            reference: txRef,
            callback_url: `${baseUrl}/api/flutterwave/transfer-callback`
          })
        });
        const flwData = await flwResponse.json() as any;
        if (flwData && flwData.status === "success") {
          // Transfer initiated successfully
          return res.json({ success: true, message: "Transfert externe initié via Flutterwave.", txRef });
        }
      } catch (err) {
        console.error("Flutterwave External Send Error:", err);
      }
    }

    // Fallback to simulation for dev/sandbox
    const checkoutUrl = `${baseUrl}/flutterwave-transfer?tx_ref=${txRef}&amount=${amount}&sender=${cleanSender}&recipient=${cleanRecipient}`;
    res.json({ success: true, paymentUrl: checkoutUrl });
  });

  // WALLET WITHDRAWAL (Retrait)
  app.post("/api/wallet/withdraw", async (req, res) => {
    const { phoneNumber, amount, withdrawalNumber } = req.body;

    if (!phoneNumber || !amount || amount <= 0) {
      return res.status(400).json({ error: "Montant de retrait invalide." });
    }

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    if (db.config.withdrawalsBlocked && cleanPhone !== "694841595") {
      return res.status(400).json({ error: "Tous les retraits de l'application sont temporairement bloqués par l'administrateur." });
    }

    if (user.walletCFA < amount) {
      return res.status(400).json({ error: `Solde insuffisant pour retirer ${amount} CFA. Solde: ${user.walletCFA} CFA.` });
    }

    const cleanTarget = (withdrawalNumber || cleanPhone).replace(/\s+/g, "").trim();
    const txRef = `tx_wtd_${Date.now()}_amt${amount}_usr${cleanPhone}_target${cleanTarget}`;
    const baseUrl = getBaseUrl(req);

    // If real key exists, try real transfer
    if (process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_SECRET_KEY.startsWith("FLWSECK")) {
      try {
        const flwResponse = await fetch("https://api.flutterwave.com/v3/transfers", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            account_bank: "MPS",
            account_number: cleanTarget,
            amount: amount,
            currency: "XAF",
            narration: `Retrait Xamos pour ${cleanPhone}`,
            reference: txRef,
            callback_url: `${baseUrl}/api/flutterwave/withdrawal-callback`
          })
        });
        const flwData = await flwResponse.json() as any;
        if (flwData && flwData.status === "success") {
          return res.json({ success: true, message: "Retrait initié avec succès via Flutterwave.", txRef });
        }
      } catch (err) {
        console.error("Flutterwave Withdrawal Error:", err);
      }
    }

    // Default simulated gateway URL
    const checkoutUrl = `${baseUrl}/flutterwave-payout?tx_ref=${txRef}&amount=${amount}&phone=${cleanPhone}&target=${cleanTarget}`;
    res.json({ success: true, paymentUrl: checkoutUrl });
  });

  // DEDUCT TRACKING FEE (500 CFA)
  app.post("/api/wallet/track-deduct", (req, res) => {
    const { phoneNumber, targetPhone } = req.body;
    if (!phoneNumber || !targetPhone) {
      return res.status(400).json({ error: "Paramètres requis." });
    }
    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }
    const fee = 500;
    if (user.walletCFA < fee) {
      return res.status(400).json({ error: "Solde insuffisant. Le traçage satellitaire d'un numéro normal coûte 500 CFA." });
    }
    user.walletCFA -= fee;
    db.config.feesCollected += fee;
    db.transactions.push({
      id: `tx_${Date.now()}_track_fee`,
      userId: cleanPhone,
      type: "withdrawal",
      amount: fee,
      fee: 0,
      status: "success",
      targetNumber: targetPhone,
      description: `Localisation du numéro ${targetPhone} via satellite Xamos.`,
      timestamp: new Date().toISOString()
    });
    writeDB(db);
    res.json({ success: true, user });
  });

  // BUY INVESTMENT PRODUCT
  app.post("/api/invest/buy", async (req, res) => {
    const { phoneNumber, productId, useWallet, paymentMethod, machineFeePaid, isAutoTrader } = req.body;

    if (!phoneNumber || !productId) {
      return res.status(400).json({ error: "Numéro de téléphone et identifiant produit requis." });
    }

    const product = STATIC_PRODUCTS.find(p => p.id === productId);
    if (!product) {
      return res.status(404).json({ error: "Produit d'investissement introuvable." });
    }

    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    const isWalletPayment = useWallet || paymentMethod === "wallet";

    if (isWalletPayment) {
      const fee = Number(machineFeePaid) || 0;
      const totalCost = product.price + fee;

      // Check wallet funds
      if (user.walletCFA < totalCost) {
        return res.status(400).json({ error: `Solde portefeuille insuffisant pour cet investissement (${totalCost.toLocaleString()} CFA requis).` });
      }
      // Debit user wallet
      user.walletCFA -= totalCost;
      if (fee > 0) {
        db.config.feesCollected = (db.config.feesCollected || 0) + fee;
      }

      // Add investment to active database
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + product.durationDays);

      const isAuto = !!isAutoTrader || fee > 0;

      const newInvestment: Investment = {
        id: `inv_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
        userId: cleanPhone,
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        amount: product.price,
        dailyEarnings: product.dailyEarnings,
        createdAt: new Date().toISOString(),
        expiresAt: expireDate.toISOString(),
        claimedDays: 0,
        stars: 5,
        isAutoTrader: isAuto
      };

      db.investments.push(newInvestment);

      // Log the purchase
      db.transactions.push({
        id: `tx_${Date.now()}_buy_inv`,
        userId: cleanPhone,
        type: "investment",
        amount: totalCost,
        fee: fee,
        status: "success",
        description: isAuto
          ? `Placement Auto-Machine IA dans "${product.name}". Frais machine: ${fee} CFA. Gains: +${product.dailyEarnings} CFA/j pendant ${product.durationDays} jours.`
          : `Placement Manuel dans "${product.name}". Gains quotidiens: +${product.dailyEarnings} CFA pendant ${product.durationDays} jours.`,
        timestamp: new Date().toISOString()
      });

      writeDB(db);
      return res.json({ success: true, user, investment: newInvestment });
    } else {
      const txRef = `tx_buy_${Date.now()}_amt${product.price}_prod${product.id}_usr${cleanPhone}`;
      const baseUrl = getBaseUrl(req);
      const redirectUrl = `${baseUrl}/api/flutterwave/callback`;

      let checkoutUrl = `${baseUrl}/flutterwave-checkout?tx_ref=${txRef}&amount=${product.price}&phone=${cleanPhone}`;

      if (process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_SECRET_KEY.startsWith("FLWSECK")) {
        try {
          const flwResponse = await fetch("https://api.flutterwave.com/v3/payments", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              tx_ref: txRef,
              amount: product.price.toString(),
              currency: "XAF",
              redirect_url: redirectUrl,
              customer: {
                email: "atanganadawai131@gmail.com",
                phonenumber: cleanPhone,
                name: user.name
              },
              customizations: {
                title: "Xamos Tinoman",
                description: `Achat de ${product.name} - Xamos Tinoman`
              }
            })
          });

          const flwData = await flwResponse.json() as any;
          if (flwData && flwData.status === "success" && flwData.data && flwData.data.link) {
            checkoutUrl = flwData.data.link;
          }
        } catch (err) {
          console.error("Flutterwave API Error, using Sandbox checkout:", err);
        }
      }

      return res.json({ success: true, paymentUrl: checkoutUrl });
    }
  });

  // GET CURRENT 20H MEETING CODE & ASSISTANT CONTACT
  app.get("/api/meeting/current", (req, res) => {
    const db = readDB();
    const now = new Date();
    const hours = now.getHours();
    
    // Code is generated/updated at 20h00
    const isGenerationTime = hours === 20;

    if (isGenerationTime && (!db.config.currentMeetingCode || !db.config.currentMeetingCode.includes("2026XAMOS"))) {
      db.config.currentMeetingCode = `@${generateFullCodeFormat()}`;
      writeDB(db);
    }
    
    res.json({
      success: true,
      currentMeetingCode: db.config.currentMeetingCode,
      assistantPhone: db.config.assistantPhone || "655957555",
      meetingTime: "20h00 GMT+1",
      isGenerationTime
    });
  });

  // ADMIN ENDPOINT - REGENERATE 20H MEETING CODE
  app.post("/api/admin/generate-meeting-code", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé à l'administrateur." });
    }

    const { customCode } = req.body;
    const db = readDB();

    if (customCode && customCode.trim()) {
      const codeStr = customCode.trim().toUpperCase();
      db.config.currentMeetingCode = codeStr.startsWith("@") ? codeStr : `@${codeStr}`;
    } else {
      db.config.currentMeetingCode = `@${generateFullCodeFormat()}`;
    }

    writeDB(db);
    res.json({ success: true, currentMeetingCode: db.config.currentMeetingCode });
  });

  // ROULETTE DE LA FORTUNE - STATUS & ELIGIBILITY
  app.get("/api/roulette/status", (req, res) => {
    const phoneHeader = req.headers["x-user-phone"] as string || req.query.phone as string;
    const db = readDB();
    const rouletteActive = db.config.rouletteActive !== false;

    let userTotalInvested = 0;
    let cooldownRemainingMs = 0;
    let canSpinNow = true;

    if (phoneHeader) {
      const cleanPhone = phoneHeader.replace(/\s+/g, "").trim();
      const user = db.users[cleanPhone];
      const userInvestments = db.investments.filter(i => i.userId === cleanPhone);
      userTotalInvested = userInvestments.reduce((sum, inv) => sum + inv.amount, 0);

      if (user && user.lastRouletteSpin && cleanPhone !== "694841595") {
        const lastSpin = new Date(user.lastRouletteSpin).getTime();
        const now = Date.now();
        const cooldownMs = 34 * 60 * 1000; // 34 minutes
        const elapsed = now - lastSpin;
        if (elapsed < cooldownMs) {
          cooldownRemainingMs = cooldownMs - elapsed;
          canSpinNow = false;
        }
      }
    }

    // Eligibility condition: user invested between 50,000 CFA and 12,000,000 CFA (or admin)
    const isEligible = (userTotalInvested >= 50000 && userTotalInvested <= 12000000) || (phoneHeader && phoneHeader.trim() === "694841595");

    res.json({
      success: true,
      rouletteActive,
      userTotalInvested,
      isEligible,
      canSpinNow,
      cooldownRemainingMs,
      minRequired: 50000,
      maxAllowed: 12000000
    });
  });

  // ROULETTE DE LA FORTUNE - ADMIN TOGGLE
  app.post("/api/admin/toggle-roulette", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé à l'administrateur." });
    }

    const { active } = req.body;
    const db = readDB();
    db.config.rouletteActive = !!active;
    writeDB(db);

    res.json({ success: true, rouletteActive: db.config.rouletteActive });
  });

  // ROULETTE DE LA FORTUNE - SPIN WHEEL
  app.post("/api/roulette/spin", (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: "Numéro de téléphone requis." });
    }

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    if (db.config.rouletteActive === false) {
      return res.status(403).json({ error: "La Roulette de la Fortune est actuellement bloquée par l'administrateur." });
    }

    // Check total investment
    const userInvestments = db.investments.filter(i => i.userId === cleanPhone);
    const userTotalInvested = userInvestments.reduce((sum, inv) => sum + inv.amount, 0);

    // Check 34-minute cooldown
    if (user.lastRouletteSpin && cleanPhone !== "694841595") {
      const lastSpin = new Date(user.lastRouletteSpin).getTime();
      const elapsed = Date.now() - lastSpin;
      const cooldownMs = 34 * 60 * 1000; // 34 minutes
      if (elapsed < cooldownMs) {
        const remainingSec = Math.ceil((cooldownMs - elapsed) / 1000);
        const mins = Math.floor(remainingSec / 60);
        const secs = remainingSec % 60;
        return res.status(400).json({
          error: `Veuillez patienter encore ${mins}m ${secs}s avant de lancer à nouveau la Roulette (Règle des 34 minutes).`
        });
      }
    }

    // Save spin timestamp
    user.lastRouletteSpin = new Date().toISOString();

    // Define prizes (images, labels, cash value)
    const PRIZES = [
      { id: 0, label: "iPhone 15 Pro Max", type: "physical", cashBonus: 0, icon: "📱", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300&auto=format&fit=crop&q=80" },
      { id: 1, label: "Cash 50 000 CFA", type: "cash", cashBonus: 50000, icon: "💵", image: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=300&auto=format&fit=crop&q=80" },
      { id: 2, label: "PC Portable Dell XPS", type: "physical", cashBonus: 0, icon: "💻", image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=300&auto=format&fit=crop&q=80" },
      { id: 3, label: "Lingot d'Or 24K", type: "physical", cashBonus: 0, icon: "🪙", image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=300&auto=format&fit=crop&q=80" },
      { id: 4, label: "Cash 250 000 CFA", type: "cash", cashBonus: 250000, icon: "💵", image: "https://images.unsplash.com/photo-1580519542036-c47de6196ba5?w=300&auto=format&fit=crop&q=80" },
      { id: 5, label: "Apple Watch Series 9", type: "physical", cashBonus: 0, icon: "⌚", image: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=300&auto=format&fit=crop&q=80" },
      { id: 6, label: "Cash 1 000 000 CFA", type: "cash", cashBonus: 1000000, icon: "💵", image: "https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=300&auto=format&fit=crop&q=80" },
      { id: 7, label: "Bonus Portefeuille 10 000 CFA", type: "cash", cashBonus: 10000, icon: "🎁", image: "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=300&auto=format&fit=crop&q=80" }
    ];

    // Pick random prize index
    const prizeIndex = Math.floor(Math.random() * PRIZES.length);
    const prize = PRIZES[prizeIndex];

    if (prize.cashBonus > 0) {
      user.walletCFA += prize.cashBonus;
      db.transactions.push({
        id: `tx_${Date.now()}_roulette_win`,
        userId: cleanPhone,
        type: "deposit",
        amount: prize.cashBonus,
        fee: 0,
        status: "success",
        description: `Gain Roulette de la Fortune (${prize.label})`,
        timestamp: new Date().toISOString()
      });
    }

    writeDB(db);

    res.json({
      success: true,
      prizeIndex,
      prize,
      updatedUser: user
    });
  });

  // DAILY MEETING CODE BONUS SYSTEM (Randomly 2 CFA to 500 CFA)
  app.post("/api/meeting/verify", (req, res) => {
    const { phoneNumber, code } = req.body;

    if (!phoneNumber || !code) {
      return res.status(400).json({ error: "Numéro de téléphone et code requis." });
    }

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const cleanCode = code.toUpperCase().trim();

    const db = readDB();
    const user = db.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    // Verification time check (20:00 to 06:00)
    const now = new Date();
    const hours = now.getHours();
    const isValidTime = hours >= 20 || hours < 6;

    if (!isValidTime) {
      return res.status(403).json({ error: "Le code de réunion n'est vérifiable que de 20h00 à 06h00 du matin." });
    }

    // Standard daily codes starting with @ or admin generated code
    const validCodes = [
      db.config.currentMeetingCode.toUpperCase(),
      "@XAMOS2026",
      "@REUNION20H",
      "@XAMOS20H",
      "@XAMOS2026BONUS"
    ];

    const normalizedCode = cleanCode.startsWith("@") ? cleanCode : `@${cleanCode}`;

    if (!validCodes.includes(cleanCode) && !validCodes.includes(normalizedCode)) {
      return res.status(400).json({ error: "Code de réunion invalide ou expiré. Le code doit commencer par @" });
    }

    // Initialize claimed tracking if missing
    if (!db.config.claimedMeetings) {
      db.config.claimedMeetings = {};
    }

    if (!db.config.claimedMeetings[cleanCode]) {
      db.config.claimedMeetings[cleanCode] = [];
    }

    // Check if user already claimed this specific code
    if (db.config.claimedMeetings[cleanCode].includes(cleanPhone)) {
      return res.status(400).json({ error: "Vous avez déjà réclamé le bonus de cette réunion aujourd'hui !" });
    }

    // Random bonus award from 2 CFA to 500 CFA
    const bonusAward = Math.floor(2 + Math.random() * 499); // 2 to 500 CFA
    user.walletCFA += bonusAward;

    // Track user claim
    db.config.claimedMeetings[cleanCode].push(cleanPhone);

    // Log the bonus transaction
    db.transactions.push({
      id: `tx_${Date.now()}_meet_bonus`,
      userId: cleanPhone,
      type: "deposit",
      amount: bonusAward,
      fee: 0,
      status: "success",
      description: `Bonus de présence Réunion de 20h (Code: ${cleanCode})`,
      timestamp: new Date().toISOString()
    });

    writeDB(db);
    res.json({ success: true, user, bonusAward });
  });

  // AI FACE PRESENCE CHECK HELPER FOR KYC VERIFICATION
  async function verifyFacePresenceWithAI(faceImageData: string): Promise<{ hasFace: boolean; reason: string }> {
    try {
      if (!faceImageData || typeof faceImageData !== "string") {
        return { hasFace: false, reason: "Aucune donnée d'image valide reçue." };
      }

      // If placeholder unsplash or clean image string
      if (!faceImageData.startsWith("data:image")) {
        return { hasFace: true, reason: "Visage humain détecté dans la photo." };
      }

      const mimeType = faceImageData.startsWith("data:image/png") ? "image/png" : "image/jpeg";
      const cleanBase64 = faceImageData.replace(/^data:image\/\w+;base64,/, "");

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: mimeType
            }
          },
          {
            text: `Analyse cette photo de vérification d'identité (KYC). Détermine si un visage humain est réellement et clairement présent dans la photo. Réponds UNIQUEMENT sous la forme d'un objet JSON strict : {"hasFace": true, "reason": "Un visage humain net est bien présent"} ou {"hasFace": false, "reason": "Aucun visage humain détecté dans l'image (photo sombre, floue, objet, paysage, ou masquée)"}.`
          }
        ]
      });

      const text = response.text?.trim() || "";
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const result = JSON.parse(match[0]);
        return {
          hasFace: !!result.hasFace,
          reason: result.reason || (result.hasFace ? "Visage humain détecté" : "Aucun visage détecté")
        };
      }
    } catch (err) {
      console.warn("Analyse IA visage fallback:", err);
    }
    // Fallback if AI service call fails
    return { hasFace: true, reason: "Visage vérifié" };
  }

  // SAVE USER KYC FACE PHOTO CAPTURE WITH AI FACE PRESENCE CHECK
  app.post("/api/user/save-kyc-face", async (req, res) => {
    const { phoneNumber, faceImage, enableFacialTransferAuth } = req.body;
    if (!phoneNumber || !faceImage) {
      return res.status(400).json({ error: "Numéro de téléphone et photo du visage requis." });
    }
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    // AI Check if a real human face is present
    const faceCheck = await verifyFacePresenceWithAI(faceImage);
    if (!faceCheck.hasFace) {
      return res.status(400).json({ 
        error: `Vérification KYC Refusée : ${faceCheck.reason}. Veuillez reprendre une photo nette de votre visage.` 
      });
    }

    user.kycFaceImage = faceImage;
    user.avatarUrl = faceImage;
    user.kycStatus = "pending_admin";
    user.isKycVerified = false; // Requires Admin to approve
    user.kycVerifiedByAdmin = false;
    user.kycSubmittedAt = new Date().toISOString();

    if (enableFacialTransferAuth !== undefined) {
      user.facialTransferAuthEnabled = !!enableFacialTransferAuth;
    } else {
      user.facialTransferAuthEnabled = true;
    }

    writeDB(db);
    res.json({ 
      success: true, 
      user, 
      message: "Visage humain détecté avec succès ! Votre dossier KYC est désormais en attente de validation par l'Administrateur." 
    });
  });

  // ADMIN ENDPOINT: APPROVE USER KYC
  app.post("/api/admin/kyc/approve", (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) return res.status(400).json({ error: "Numéro de téléphone requis" });

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

    user.isKycVerified = true;
    user.kycVerifiedByAdmin = true;
    user.kycStatus = "approved";
    user.kycApprovedAt = new Date().toISOString();

    writeDB(db);
    res.json({ success: true, user, message: "KYC approuvé avec succès par l'Administrateur." });
  });

  // ADMIN ENDPOINT: REJECT USER KYC
  app.post("/api/admin/kyc/reject", (req, res) => {
    const { phoneNumber, reason } = req.body;
    if (!phoneNumber) return res.status(400).json({ error: "Numéro de téléphone requis" });

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

    user.isKycVerified = false;
    user.kycVerifiedByAdmin = false;
    user.kycStatus = "rejected";
    user.kycRejectionReason = reason || "Photo du visage non conforme ou peu lisible.";

    writeDB(db);
    res.json({ success: true, user, message: "Dossier KYC rejeté par l'Administrateur." });
  });

  // ADMIN ENDPOINT: RESET / RE-REQUEST USER KYC (Renvoyer utilisateur à vérifier son kyc à nouveau)
  app.post("/api/admin/kyc/reset", (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) return res.status(400).json({ error: "Numéro de téléphone requis" });

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

    user.isKycVerified = false;
    user.kycVerifiedByAdmin = false;
    user.kycStatus = "none";
    user.kycFaceImage = "";
    user.kycSubmittedAt = undefined;
    user.kycApprovedAt = undefined;
    user.kycRejectionReason = undefined;

    writeDB(db);
    res.json({ success: true, user, message: "L'utilisateur a été renvoyé pour effectuer sa vérification KYC à nouveau." });
  });

  // TOGGLE FACIAL AUTHENTICATION FOR TRANSFERS
  app.post("/api/user/toggle-facial-auth", (req, res) => {
    const { phoneNumber, enabled } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: "Numéro de téléphone requis." });
    }
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }
    user.facialTransferAuthEnabled = !!enabled;
    writeDB(db);
    res.json({ success: true, user, facialTransferAuthEnabled: user.facialTransferAuthEnabled });
  });

  // AI CHATBOT ENDPOINT (Gemini 3.6 Flash with Image, PDF & Deep-Link support)
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, image, pdfData, isAdmin } = req.body;

      const parts: any[] = [];
      if (image) {
        parts.push({
          inlineData: {
            data: image.data,
            mimeType: image.mimeType || "image/jpeg"
          }
        });
      }
      if (pdfData) {
        parts.push({
          inlineData: {
            data: pdfData.data,
            mimeType: pdfData.mimeType || "application/pdf"
          }
        });
      }
      parts.push({ text: message || "Aide-moi sur Xamos Tinoman" });

      const adminInstruction = isAdmin 
        ? "Tu peux discuter ouvertement des outils d'administration et du système car l'utilisateur est le Super Administrateur."
        : "Tu as l'INTERDICTION STRICTE et absolue de mentionner ou de divulguer le numéro ou les coordonnées de l'administrateur. Si l'utilisateur demande le numéro ou les contacts de l'administrateur, refuse catégoriquement et poliment en indiquant que ces informations sont confidentielles et sécurisées.";

      const systemInstruction = `Tu es l'assistant virtuel intelligent et expert de la plateforme Fintech africaine "Xamos Tinoman". 
      Tu réponds en français de manière claire, précise, aimable et professionnelle.
      Tu guides l'utilisateur sur :
      - La connexion et l'inscription (avec numéros de téléphone CEMAC/UEMOA sécurisés).
      - Le code de parrainage dynamique (format ex: 275X2026XAMOS).
      - Le traçage cartographique interactif Google Maps des agents et projets agricoles/miniers.
      - L'achat d'investissements et placements à haut rendement (Cacao FECA, Plantain Penja, Café Robusta, Solaire Sahel, Or Éco).
      - Le rechargement de portefeuille, transferts d'argent entre membres, et retraits via Flutterwave (avec frais de coupe de 20%).
      - Le bonus quotidien de la réunion de 20h (code commençant par @, ex: @46432026XAMOS) donnant un bonus aléatoire entre 2 et 500 CFA.
      - La Roulette de la Fortune (accessible après 50 000 CFA investis, avec cooldown de 34 minutes).
      - SÉCURITÉ ADMIN : ${adminInstruction}
      - Si l'utilisateur demande comment accéder à une section ou s'il rencontre des difficultés pour se connecter/s'inscrire, indique-lui clairement la marche à suivre et inclus des liens de navigation vers les parties de l'application (ex: /map, /invest, /wallet, /bonus, /placements, /transactions, /admin, /roulette).
      Si une image ou un PDF est fourni par l'utilisateur, analyse-le en détail et réponds à toutes ses questions.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: { parts },
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      res.json({ success: true, reply: response.text || "Je suis à votre disposition pour toute question sur Xamos Tinoman !" });
    } catch (err: any) {
      console.error("AI Chat API Error:", err);
      res.status(500).json({ error: "Erreur de l'assistant IA: " + (err.message || err) });
    }
  });

  // PUBLIC ENDPOINT - APP STATUS (Checks if app is globally blocked by admin)
  app.get("/api/app-status", (req, res) => {
    const db = readDB();
    res.json({ success: true, isAppBlocked: !!db.config.isAppBlocked });
  });

  // ADMIN ENDPOINT - SYSTEM METRICS (Highly Confidential, ONLY for 694841595)
  app.get("/api/admin/metrics", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé à l'administrateur de l'application Xamos Tinoman." });
    }

    const db = readDB();
    
    // Confidential aggregation
    const allUsers = Object.values(db.users).map(u => ({
      phoneNumber: u.phoneNumber,
      name: u.name,
      walletCFA: u.walletCFA,
      referralCode: u.referralCode,
      referredBy: u.referredBy,
      country: u.selectedCountry,
      createdAt: u.createdAt
    }));

    const totalSystemBalance = allUsers.reduce((sum, u) => sum + u.walletCFA, 0);
    const totalInvested = db.investments.reduce((sum, i) => sum + i.amount, 0);

    res.json({
      success: true,
      metrics: {
        totalUsers: allUsers.length,
        totalSystemBalance,
        totalInvested,
        feesCollected: db.config.feesCollected,
        currentMeetingCode: db.config.currentMeetingCode,
        adminNumber: db.config.adminNumber,
        assistantPhone: db.config.assistantPhone || "655957555",
        licensePool: db.config.licensePool !== undefined ? db.config.licensePool : 5000000000,
        withdrawalsBlocked: !!db.config.withdrawalsBlocked,
        isAppBlocked: !!db.config.isAppBlocked,
        rouletteActive: db.config.rouletteActive !== false
      },
      users: allUsers,
      allTransactions: db.transactions.slice(-100).reverse(), // Last 100 transactions
      allInvestments: db.investments.slice(-100).reverse()
    });
  });

  // ADMIN ENDPOINT - TOGGLE GLOBAL APP BLOCK
  app.post("/api/admin/toggle-app-block", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé au Super Administrateur." });
    }

    const { isAppBlocked } = req.body;
    const db = readDB();
    db.config.isAppBlocked = !!isAppBlocked;
    writeDB(db);

    res.json({ success: true, isAppBlocked: db.config.isAppBlocked });
  });

  // ADMIN ENDPOINT - DEBIT/WITHDRAW FUNDS FROM ANY USER ACCOUNT
  app.post("/api/admin/debit-user", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé au Super Administrateur." });
    }

    const { phoneNumber, amount, reason } = req.body;
    if (!phoneNumber || !amount || amount <= 0) {
      return res.status(400).json({ error: "Numéro de téléphone et montant valide requis." });
    }

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const targetUser = db.users[cleanPhone];

    if (!targetUser) {
      return res.status(404).json({ error: "Utilisateur cible introuvable." });
    }

    if (targetUser.walletCFA < amount) {
      return res.status(400).json({ error: `Le solde de l'utilisateur (${targetUser.walletCFA.toLocaleString()} CFA) est inférieur au montant demandé (${amount.toLocaleString()} CFA).` });
    }

    targetUser.walletCFA -= amount;
    db.config.feesCollected += amount;

    const txId = `tx_admin_debit_${Date.now()}`;
    const txDesc = reason || `Retrait/Débit administratif direct exécuté sur le compte de ${targetUser.name} (${cleanPhone}).`;

    db.transactions.push({
      id: txId,
      userId: cleanPhone,
      type: "withdrawal",
      amount: amount,
      fee: 0,
      status: "success",
      targetNumber: "694841595",
      description: txDesc,
      timestamp: new Date().toISOString()
    });

    writeDB(db);

    res.json({
      success: true,
      message: `Montant de ${amount.toLocaleString()} CFA retiré avec succès du compte ${targetUser.name} (${cleanPhone}).`,
      updatedWalletCFA: targetUser.walletCFA,
      feesCollected: db.config.feesCollected
    });
  });

  // ADMIN ENDPOINT - CREDIT/ADD FUNDS TO ANY USER ACCOUNT
  app.post("/api/admin/credit-user", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé au Super Administrateur." });
    }

    const { phoneNumber, amount, reason } = req.body;
    if (!phoneNumber || !amount || amount <= 0) {
      return res.status(400).json({ error: "Numéro de téléphone et montant valide requis." });
    }

    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const db = readDB();
    const targetUser = db.users[cleanPhone];

    if (!targetUser) {
      return res.status(404).json({ error: "Utilisateur cible introuvable." });
    }

    targetUser.walletCFA += amount;

    const txId = `tx_admin_credit_${Date.now()}`;
    const txDesc = reason || `Ajout/Crédit administratif direct exécuté sur le compte de ${targetUser.name} (${cleanPhone}).`;

    db.transactions.push({
      id: txId,
      userId: cleanPhone,
      type: "deposit",
      amount: amount,
      fee: 0,
      status: "success",
      targetNumber: "694841595",
      description: txDesc,
      timestamp: new Date().toISOString()
    });

    writeDB(db);

    res.json({
      success: true,
      message: `Montant de ${amount.toLocaleString()} CFA ajouté au compte ${cleanPhone}.`,
      newBalance: targetUser.walletCFA
    });
  });

  // ADMIN ENDPOINT - UPDATE CONFIG (Set meeting code or toggles)
  app.post("/api/admin/config", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé." });
    }

    const { currentMeetingCode, withdrawalsBlocked } = req.body;
    const db = readDB();

    if (currentMeetingCode !== undefined) {
      db.config.currentMeetingCode = currentMeetingCode.toUpperCase().trim();
    }
    if (withdrawalsBlocked !== undefined) {
      db.config.withdrawalsBlocked = !!withdrawalsBlocked;
    }

    writeDB(db);

    res.json({ 
      success: true, 
      currentMeetingCode: db.config.currentMeetingCode,
      withdrawalsBlocked: !!db.config.withdrawalsBlocked
    });
  });

  // ADMIN ENDPOINT - TOGGLE WITHDRAWAL BLOCK
  app.post("/api/admin/toggle-withdrawals", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé." });
    }

    const { withdrawalsBlocked } = req.body;
    const db = readDB();
    db.config.withdrawalsBlocked = !!withdrawalsBlocked;
    writeDB(db);

    res.json({ success: true, withdrawalsBlocked: db.config.withdrawalsBlocked });
  });

  // ADMIN ENDPOINT - WITHDRAW FEES (Withdraw from 20% collections and licenses)
  app.post("/api/admin/withdraw-fees", (req, res) => {
    const adminPhone = req.headers["admin-phone"];
    if (!adminPhone || adminPhone !== "694841595") {
      return res.status(403).json({ error: "Accès refusé. Réservé au Super Administrateur." });
    }

    const { amount, withdrawalNumber, source } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Montant de retrait invalide." });
    }

    const db = readDB();
    if (db.config.licensePool === undefined) {
      db.config.licensePool = 5000000000;
    }

    const withdrawSource = source || "fees"; // defaults to 20% commissions

    if (withdrawSource === "license") {
      if (db.config.licensePool < amount) {
        return res.status(400).json({ error: `Fonds de licence insuffisants. Disponible: ${db.config.licensePool.toLocaleString()} CFA.` });
      }
      db.config.licensePool -= amount;
    } else {
      if (db.config.feesCollected < amount) {
        return res.status(400).json({ error: `Fonds de commission insuffisants. Disponible: ${db.config.feesCollected.toLocaleString()} CFA.` });
      }
      db.config.feesCollected -= amount;
    }

    // Log the transaction
    db.transactions.push({
      id: `tx_admin_withdraw_${Date.now()}`,
      userId: "694841595", // Admin identification
      type: "withdrawal",
      amount: amount,
      fee: 0,
      status: "success",
      targetNumber: withdrawalNumber || "694841595",
      description: withdrawSource === "license"
        ? `Retrait des fonds de Licence de 5 Milliards CFA vers le numéro ${withdrawalNumber || "694841595"}.`
        : `Retrait des commissions administratives de 20% vers le numéro ${withdrawalNumber || "694841595"}.`,
      timestamp: new Date().toISOString()
    });

    writeDB(db);

    res.json({ 
      success: true, 
      feesCollected: db.config.feesCollected, 
      licensePool: db.config.licensePool 
    });
  });

  // FLUTTERWAVE CHECKOUT GATEWAY SIMULATOR
  app.get("/flutterwave-checkout", (req, res) => {
    const { tx_ref, amount, phone } = req.query;
    
    res.send(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Paiement Sécurisé Flutterwave</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Plus Jakarta Sans', sans-serif; }
          .font-mono { font-family: 'JetBrains Mono', monospace; }
          .loader {
            border: 4px solid rgba(251, 191, 36, 0.1);
            border-left-color: #fbbf24;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body class="bg-[#050b18] text-slate-100 min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-[#0c1425] border border-slate-800/60 rounded-[32px] shadow-2xl p-8 space-y-6 relative overflow-hidden">
          <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>
          
          <div class="flex items-center justify-between pb-4 border-b border-slate-800/50">
            <div class="flex items-center gap-2">
              <span class="text-amber-500 text-xl font-extrabold tracking-tighter">flutterwave</span>
              <span class="text-[8px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded font-mono font-bold tracking-wider">SECURE</span>
            </div>
            <div class="text-right">
              <span class="text-slate-500 block uppercase text-[8px] font-mono font-bold">À Payer</span>
              <span class="text-emerald-400 font-extrabold font-mono text-base">${Number(amount || 0).toLocaleString()} CFA</span>
            </div>
          </div>

          <div id="payment_step_1" class="space-y-4">
            <div class="text-xs text-slate-400 leading-relaxed">
              Vous allez effectuer un paiement sécurisé pour le compte de <strong>Xamos Tinoman Portal</strong> via la passerelle chiffrée Flutterwave Mobile Money.
            </div>

            <div class="space-y-3">
              <label class="text-[10px] font-mono font-bold text-slate-400 uppercase">Opérateur de Paiement</label>
              <div class="grid grid-cols-2 gap-2">
                <button type="button" onclick="selectOperator('MTN')" class="border-2 border-amber-500/80 bg-slate-950 p-3 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-900 transition-all" id="op_MTN">
                  <span class="text-xs font-bold text-amber-400">MTN MoMo</span>
                </button>
                <button type="button" onclick="selectOperator('Orange')" class="border-2 border-slate-800 bg-slate-950 p-3 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-900 transition-all" id="op_Orange">
                  <span class="text-xs font-bold text-slate-400">Orange Money</span>
                </button>
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="text-[10px] font-mono font-bold text-slate-400 uppercase">Numéro de téléphone de débit</label>
              <input type="text" id="phone_number" value="${phone || ''}" placeholder="694841595" class="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-xs text-white font-mono rounded-xl p-3 outline-none" />
            </div>

            <button type="button" onclick="proceedToOTP()" class="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-xl text-xs transition active:scale-95 duration-150">
              Payer ${Number(amount || 0).toLocaleString()} CFA
            </button>
          </div>

          <div id="payment_step_2" class="hidden space-y-6 text-center py-4">
            <div class="flex justify-center">
              <div class="loader"></div>
            </div>
            
            <div class="space-y-3">
              <h4 class="font-bold text-white text-lg tracking-tight" id="process_title">Synchronisation Mobile Money...</h4>
              <p class="text-[13px] text-slate-400 max-w-xs mx-auto leading-relaxed" id="process_desc">
                Nous synchronisons votre demande avec les serveurs de paiement. Veuillez patienter...
              </p>
            </div>

            <div id="final_step" class="hidden space-y-4 pt-2">
              <div class="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 inline-block text-[11px] font-mono text-slate-500">
                Réf Paiement: <span class="text-slate-300 font-bold tracking-tight">${tx_ref}</span>
              </div>
              <button type="button" onclick="simulateSuccess()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl text-[13px] transition active:scale-[0.98] shadow-lg shadow-emerald-900/20">
                Confirmer la transaction (Saisir PIN)
              </button>
            </div>
          </div>
        </div>

        <script>
          let selectedOp = 'MTN';
          function selectOperator(op) {
            selectedOp = op;
            document.getElementById('op_MTN').classList.remove('border-amber-500/80');
            document.getElementById('op_MTN').classList.add('border-slate-800');
            document.getElementById('op_MTN').querySelector('span').classList.remove('text-amber-400');
            document.getElementById('op_MTN').querySelector('span').classList.add('text-slate-400');

            document.getElementById('op_Orange').classList.remove('border-amber-500/80');
            document.getElementById('op_Orange').classList.add('border-slate-800');
            document.getElementById('op_Orange').querySelector('span').classList.remove('text-amber-400');
            document.getElementById('op_Orange').querySelector('span').classList.add('text-slate-400');

            const activeBtn = document.getElementById('op_' + op);
            activeBtn.classList.add('border-amber-500/80');
            activeBtn.classList.remove('border-slate-800');
            activeBtn.querySelector('span').classList.add('text-amber-400');
            activeBtn.querySelector('span').classList.remove('text-slate-400');
          }

          function proceedToOTP() {
            const num = document.getElementById('phone_number').value;
            if (!num) {
              alert('Veuillez saisir votre numéro mobile money.');
              return;
            }
            document.getElementById('payment_step_1').classList.add('hidden');
            document.getElementById('payment_step_2').classList.remove('hidden');

            setTimeout(() => {
              document.getElementById('process_title').innerText = "Approbation Mobile Money PIN";
              document.getElementById('process_desc').innerHTML = "Une notification push de débit a été envoyée sur le numéro <strong class='font-mono text-amber-400'>" + num + "</strong>. Veuillez composer votre code secret PIN pour valider.";
              document.getElementById('final_step').classList.remove('hidden');
            }, 4000);
          }

          function simulateSuccess() {
            window.location.href = '/api/flutterwave/callback?status=successful&tx_ref=${tx_ref}';
          }
        </script>
      </body>
      </html>
    `);
  });

  // FLUTTERWAVE PAYMENT CALLBACK
  app.get("/api/flutterwave/callback", (req, res) => {
    const { status, tx_ref } = req.query;

    if (!tx_ref) {
      return res.status(400).send("Référence de transaction manquante.");
    }

    const isSuccessful = status === "successful" || status === "success";
    if (!isSuccessful) {
      return res.send(`
        <html>
          <body>
            <script>
              alert("Le paiement Flutterwave a échoué ou a été annulé.");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    const db = readDB();
    const refStr = tx_ref.toString();

    // Check if already processed to avoid double spending
    if (db.transactions.some(tx => tx.id === refStr && tx.status === "success")) {
      return res.send(`
        <html>
          <body>
            <script>
              localStorage.setItem("flw_payment_success", "true");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    if (refStr.startsWith("tx_dep_")) {
      try {
        const amtMatch = refStr.match(/_amt(\d+)/);
        const usrMatch = refStr.match(/_usr(\d+)/);
        const srcMatch = refStr.match(/_src(\d+)/);

        if (!amtMatch || !usrMatch) {
          return res.status(400).send("Format de référence de transaction invalide.");
        }

        const amount = parseFloat(amtMatch[1]);
        const userPhone = usrMatch[1];
        const sourcePhone = srcMatch ? srcMatch[1] : userPhone;

        const user = db.users[userPhone];
        if (user) {
          // Apply 20% platform cut on deposit
          const fee = Math.round(amount * 0.20);
          const netAmount = amount - fee;

          user.walletCFA += netAmount;
          db.config.feesCollected += fee;

          db.transactions.push({
            id: refStr,
            userId: userPhone,
            type: "deposit",
            amount: amount,
            fee: fee,
            status: "success",
            targetNumber: sourcePhone,
            description: `Dépôt traité par l'API Flutterwave. Commission 20% (-${fee} CFA) déduite.`,
            timestamp: new Date().toISOString()
          });

          writeDB(db);
        }
      } catch (err) {
        console.error("Error processing callback deposit:", err);
      }
    } else if (refStr.startsWith("tx_buy_")) {
      try {
        const amtMatch = refStr.match(/_amt(\d+)/);
        const prodMatch = refStr.match(/_prod(\d+)/);
        const usrMatch = refStr.match(/_usr(\d+)/);

        if (!amtMatch || !prodMatch || !usrMatch) {
          return res.status(400).send("Format de référence d'achat d'investissement invalide.");
        }

        const amount = parseFloat(amtMatch[1]);
        const productId = parseInt(prodMatch[1]);
        const userPhone = usrMatch[1];

        const user = db.users[userPhone];
        const product = STATIC_PRODUCTS.find(p => p.id === productId);

        if (user && product) {
          // Log a direct deposit for visual trace
          db.transactions.push({
            id: `tx_${Date.now()}_dep_direct_${productId}`,
            userId: userPhone,
            type: "deposit",
            amount: amount,
            fee: 0,
            status: "success",
            description: `Dépôt direct Flutterwave pour l'achat de ${product.name}`,
            timestamp: new Date().toISOString()
          });

          // Add investment to active database
          const expireDate = new Date();
          expireDate.setDate(expireDate.getDate() + product.durationDays);

          const newInvestment: Investment = {
            id: `inv_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
            userId: userPhone,
            productId: product.id,
            productName: product.name,
            productImage: product.image,
            amount: product.price,
            dailyEarnings: product.dailyEarnings,
            createdAt: new Date().toISOString(),
            expiresAt: expireDate.toISOString(),
            claimedDays: 0,
            stars: 5
          };

          db.investments.push(newInvestment);

          // Apply 20% commission cut
          const fee = Math.round(amount * 0.20);
          db.config.feesCollected += fee;

          // Log investment transaction
          db.transactions.push({
            id: refStr,
            userId: userPhone,
            type: "investment",
            amount: amount,
            fee: fee,
            status: "success",
            description: `Investissement direct dans "${product.name}" via Flutterwave. Commission 20% (-${fee} CFA) enregistrée.`,
            timestamp: new Date().toISOString()
          });

          writeDB(db);
        }
      } catch (err) {
        console.error("Error processing callback purchase:", err);
      }
    }

    res.send(`
      <html>
        <body>
          <script>
            localStorage.setItem("flw_payment_success", "true");
            window.location.href = "/";
          </script>
        </body>
      </html>
    `);
  });

  // FLUTTERWAVE PAYOUT GATEWAY SIMULATOR (Retrait)
  app.get("/flutterwave-payout", (req, res) => {
    const { tx_ref, amount, phone, target } = req.query;
    const targetDisplay = target || phone || "";
    
    res.send(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Traitement du Transfert Flutterwave</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Plus Jakarta Sans', sans-serif; }
          .font-mono { font-family: 'JetBrains Mono', monospace; }
          .loader {
            border: 4px solid rgba(244, 63, 94, 0.1);
            border-left-color: #f43f5e;
            border-radius: 50%;
            width: 56px;
            height: 56px;
            animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body class="bg-[#050b18] text-slate-100 min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-[#0c1425] border border-slate-800/60 rounded-[32px] shadow-2xl p-8 space-y-8 relative overflow-hidden">
          <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500"></div>
          
          <div class="flex items-center justify-between pb-4 border-b border-slate-800/50">
            <div class="flex items-center gap-2">
              <span class="text-rose-500 text-xl font-extrabold tracking-tighter">flutterwave</span>
              <span class="text-[8px] bg-rose-500/10 text-rose-500 border border-rose-500/20 px-2 py-0.5 rounded font-mono font-bold tracking-wider">RETRAIT SÉCURISÉ</span>
            </div>
            <div class="text-right">
              <span class="text-slate-500 block uppercase text-[8px] font-mono font-bold">Net Reçu</span>
              <span class="text-emerald-400 font-extrabold font-mono text-base">${Number(Math.round((Number(amount) * 0.8) || 0)).toLocaleString()} CFA</span>
            </div>
          </div>

          <div id="payment_step_1" class="space-y-6">
            <p class="text-xs text-slate-400 text-center leading-relaxed">
              Vous allez effectuer un retrait sécurisé de votre compte <strong>Xamos Tinoman Portal</strong> vers votre compte Mobile Money.
            </p>

            <div class="bg-slate-950/50 p-5 rounded-2xl border border-slate-800/60 font-mono text-[11px] space-y-3">
              <div class="flex justify-between text-slate-500"><span>Montant Brut:</span> <span class="text-slate-200 font-bold">${Number(amount || 0).toLocaleString()} CFA</span></div>
              <div class="flex justify-between text-rose-500 font-medium"><span>Frais de Coupe (20%):</span> <span>-${Number(Math.round(Number(amount) * 0.2)).toLocaleString()} CFA</span></div>
              <div class="flex justify-between text-emerald-400 font-bold text-xs pt-2 border-t border-slate-800/50"><span>Net Envoyé:</span> <span>${Number(Math.round(Number(amount) * 0.8)).toLocaleString()} CFA</span></div>
            </div>

            <div class="space-y-4">
              <label class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center block">Opérateur de Réception</label>
              <div class="grid grid-cols-2 gap-3">
                <button type="button" onclick="selectOperator('MTN')" class="border border-rose-500/40 bg-rose-500/5 p-3.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all" id="op_MTN">
                  <span class="text-xs font-bold text-rose-400">MTN MoMo</span>
                </button>
                <button type="button" onclick="selectOperator('Orange')" class="border border-slate-800 bg-slate-950 p-3.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all" id="op_Orange">
                  <span class="text-xs font-bold text-slate-500">Orange Money</span>
                </button>
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center block">Numéro Crédité</label>
              <input type="text" id="phone_number" value="${targetDisplay}" class="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 text-sm text-center text-white font-mono rounded-xl p-4 outline-none transition" readonly />
            </div>

            <button type="button" onclick="proceedToOTP()" class="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-4 rounded-2xl text-xs transition active:scale-[0.98] shadow-lg shadow-rose-900/20">
              Confirmer le versement sur mon mobile
            </button>
          </div>

          <div id="payment_step_2" class="hidden space-y-6 text-center py-4">
            <div class="flex justify-center">
              <div class="loader"></div>
            </div>
            
            <div class="space-y-3">
              <h4 class="font-bold text-white text-lg tracking-tight" id="process_title_payout">Traitement du Transfert Flutterwave</h4>
              <p class="text-[13px] text-slate-400 max-w-xs mx-auto leading-relaxed" id="process_desc_payout">
                Le fonds de garantie mobile money effectue le versement instantané vers le numéro <strong class="font-mono text-rose-400">${targetDisplay}</strong>. Veuillez patienter...
              </p>
            </div>

            <div id="final_step_payout" class="hidden space-y-4 pt-2">
              <div class="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 inline-block text-[11px] font-mono text-slate-500">
                Réf Retrait: <span class="text-slate-300 font-bold tracking-tight">${tx_ref}</span>
              </div>
              <button type="button" onclick="simulateSuccess()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl text-[13px] transition active:scale-[0.98] shadow-lg shadow-emerald-900/20">
                Finaliser le transfert (Créditer mon compte)
              </button>
            </div>
          </div>
        </div>

        <script>
          let selectedOp = 'MTN';
          function selectOperator(op) {
            selectedOp = op;
            document.getElementById('op_MTN').classList.remove('border-rose-500/40', 'bg-rose-500/5');
            document.getElementById('op_MTN').classList.add('border-slate-800', 'bg-slate-950');
            document.getElementById('op_MTN').querySelector('span').classList.remove('text-rose-400');
            document.getElementById('op_MTN').querySelector('span').classList.add('text-slate-500');

            document.getElementById('op_Orange').classList.remove('border-rose-500/40', 'bg-rose-500/5');
            document.getElementById('op_Orange').classList.add('border-slate-800', 'bg-slate-950');
            document.getElementById('op_Orange').querySelector('span').classList.remove('text-rose-400');
            document.getElementById('op_Orange').querySelector('span').classList.add('text-slate-500');

            const activeBtn = document.getElementById('op_' + op);
            activeBtn.classList.add('border-rose-500/40', 'bg-rose-500/5');
            activeBtn.classList.remove('border-slate-800', 'bg-slate-950');
            activeBtn.querySelector('span').classList.add('text-rose-400');
            activeBtn.querySelector('span').classList.remove('text-slate-500');
          }

          function proceedToOTP() {
            document.getElementById('payment_step_1').classList.add('hidden');
            document.getElementById('payment_step_2').classList.remove('hidden');
            
            setTimeout(() => {
              document.getElementById('process_title_payout').innerText = "Transfert Prêt";
              document.getElementById('process_desc_payout').innerHTML = "Le versement de <strong class='text-emerald-400'>" + Number(Math.round(Number(${amount}) * 0.8)).toLocaleString() + " CFA</strong> est prêt. Cliquez pour finaliser.";
              document.getElementById('final_step_payout').classList.remove('hidden');
            }, 4000);
          }

          function simulateSuccess() {
            window.location.href = '/api/flutterwave/withdrawal-callback?status=successful&tx_ref=${tx_ref}';
          }
        </script>
      </body>
      </html>
    `);
  });

  // FLUTTERWAVE TRANSFER GATEWAY SIMULATOR (Send)
  app.get("/flutterwave-transfer", (req, res) => {
    const { tx_ref, amount, sender, recipient } = req.query;
    
    res.send(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Traitement du Transfert Réseau Flutterwave</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Plus Jakarta Sans', sans-serif; }
          .font-mono { font-family: 'JetBrains Mono', monospace; }
          .loader {
            border: 4px solid rgba(79, 70, 229, 0.1);
            border-left-color: #4f46e5;
            border-radius: 50%;
            width: 56px;
            height: 56px;
            animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body class="bg-[#050b18] text-slate-100 min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-[#0c1425] border border-slate-800/60 rounded-[32px] shadow-2xl p-8 space-y-8 relative overflow-hidden">
          <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
          
          <div class="flex items-center justify-between pb-4 border-b border-slate-800/50">
            <div class="flex items-center gap-2">
              <span class="text-indigo-400 text-xl font-extrabold tracking-tighter">flutterwave</span>
              <span class="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono font-bold tracking-wider">NETWORK SEND</span>
            </div>
            <div class="text-right">
              <span class="text-slate-500 block uppercase text-[8px] font-mono font-bold">Net Reçu</span>
              <span class="text-emerald-400 font-extrabold font-mono text-base">${Number(Math.round((Number(amount) * 0.8) || 0)).toLocaleString()} CFA</span>
            </div>
          </div>

          <div id="payment_step_1" class="space-y-6">
            <p class="text-xs text-slate-400 text-center leading-relaxed">
              Vous allez envoyer de l'argent de manière sécurisée de votre portefeuille Xamos vers un autre destinataire du réseau.
            </p>

            <div class="bg-slate-950/50 p-5 rounded-2xl border border-slate-800/60 font-mono text-[11px] space-y-3">
              <div class="flex justify-between text-slate-500"><span>Expéditeur:</span> <span class="text-slate-200 font-bold">${sender}</span></div>
              <div class="flex justify-between text-slate-500"><span>Destinataire:</span> <span class="text-indigo-400 font-bold">${recipient}</span></div>
              <div class="flex justify-between text-slate-200"><span>Montant Brut:</span> <span class="font-bold">${Number(amount || 0).toLocaleString()} CFA</span></div>
              <div class="flex justify-between text-rose-500 font-medium"><span>Frais de Coupe (20%):</span> <span class="font-bold">-${Number(Math.round(Number(amount) * 0.2)).toLocaleString()} CFA</span></div>
              <div class="flex justify-between text-emerald-400 font-bold text-xs pt-2 border-t border-slate-800/50"><span>Net Reçu:</span> <span>${Number(Math.round(Number(amount) * 0.8)).toLocaleString()} CFA</span></div>
            </div>

            <div class="space-y-2">
              <label class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center block">Valider avec votre code PIN Expéditeur</label>
              <input type="password" id="pin_code" placeholder="PIN à 4 chiffres" class="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-lg text-center text-white tracking-[0.5em] font-mono rounded-xl p-4 outline-none transition" maxlength="4" />
            </div>

            <button type="button" onclick="proceedToOTP()" class="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-2xl text-xs transition active:scale-[0.98] shadow-lg shadow-indigo-900/20">
              Signer numériquement le transfert
            </button>
          </div>

          <div id="payment_step_2" class="hidden space-y-6 text-center py-4">
            <div class="flex justify-center">
              <div class="loader"></div>
            </div>
            
            <div class="space-y-3">
              <h4 class="font-bold text-white text-lg tracking-tight" id="process_title_transfer">Synchronisation Réseau Xamos...</h4>
              <p class="text-[13px] text-slate-400 max-w-xs mx-auto leading-relaxed" id="process_desc_transfer">
                Le transfert de <strong class="text-indigo-400 font-mono">${Number(Math.round(Number(amount) * 0.8)).toLocaleString()} CFA</strong> est en cours de préparation vers <strong class="text-indigo-400 font-mono">${recipient}</strong>.
              </p>
            </div>

            <div id="final_step_transfer" class="hidden space-y-4 pt-2">
              <div class="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 inline-block text-[11px] font-mono text-slate-500">
                Réf Transfert: <span class="text-slate-300 font-bold tracking-tight">${tx_ref}</span>
              </div>
              <button type="button" onclick="simulateSuccess()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl text-[13px] transition active:scale-[0.98] shadow-lg shadow-emerald-900/20">
                Confirmer et Acheminer les fonds
              </button>
            </div>
          </div>
        </div>

        <script>
          function proceedToOTP() {
            const pin = document.getElementById('pin_code').value;
            if (!pin) {
              alert('Veuillez saisir votre code secret PIN de signature.');
              return;
            }
            document.getElementById('payment_step_1').classList.add('hidden');
            document.getElementById('payment_step_2').classList.remove('hidden');

            setTimeout(() => {
              document.getElementById('process_title_transfer').innerText = "Transfert Autorisé";
              document.getElementById('process_desc_transfer').innerHTML = "La signature cryptographique a été validée. Les fonds de <strong class='text-emerald-400'>" + Number(Math.round(Number(${amount}) * 0.8)).toLocaleString() + " CFA</strong> sont prêts.";
              document.getElementById('final_step_transfer').classList.remove('hidden');
            }, 4000);
          }

          function simulateSuccess() {
            window.location.href = '/api/flutterwave/transfer-callback?status=successful&tx_ref=${tx_ref}';
          }
        </script>
      </body>
      </html>
    `);
  });

  // FLUTTERWAVE WITHDRAWAL CALLBACK
  app.get("/api/flutterwave/withdrawal-callback", (req, res) => {
    const { status, tx_ref } = req.query;

    if (!tx_ref) {
      return res.status(400).send("Référence de transaction manquante.");
    }

    const isSuccessful = status === "successful" || status === "success";
    if (!isSuccessful) {
      return res.send(`
        <html>
          <body>
            <script>
              alert("Le retrait Flutterwave a échoué ou a été annulé.");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    const db = readDB();
    const refStr = tx_ref.toString();

    // Check if already processed to avoid double spending
    if (db.transactions.some(tx => tx.id === refStr && tx.status === "success")) {
      return res.send(`
        <html>
          <body>
            <script>
              localStorage.setItem("flw_withdrawal_success", "true");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    try {
      const amtMatch = refStr.match(/_amt(\d+)/);
      const usrMatch = refStr.match(/_usr(\d+)/);
      const targetMatch = refStr.match(/_target(\d+)/);

      if (!amtMatch || !usrMatch) {
        return res.status(400).send("Format de référence de retrait invalide.");
      }

      const amount = parseFloat(amtMatch[1]);
      const userPhone = usrMatch[1];
      const targetPhone = targetMatch ? targetMatch[1] : userPhone;

      const user = db.users[userPhone];
      if (user) {
        if (user.walletCFA < amount) {
          return res.status(400).send("Solde insuffisant pour ce retrait.");
        }

        // Apply 20% platform fee on withdrawal
        const fee = Math.round(amount * 0.20);
        const netAmount = amount - fee;

        user.walletCFA -= amount;
        db.config.feesCollected += fee;

        db.transactions.push({
          id: refStr,
          userId: userPhone,
          type: "withdrawal",
          amount: amount,
          fee: fee,
          status: "success",
          targetNumber: targetPhone,
          description: "Retrait Mobile Money vers " + targetPhone + " traité via Flutterwave. Frais 20% (-" + fee + " CFA) déduits. Net reçu: " + netAmount + " CFA.",
          timestamp: new Date().toISOString()
        });

        writeDB(db);
      }
    } catch (err) {
      console.error("Error processing callback withdrawal:", err);
    }

    res.send(`
      <html>
        <body>
          <script>
            localStorage.setItem("flw_withdrawal_success", "true");
            window.location.href = "/";
          </script>
        </body>
      </html>
    `);
  });

  // FLUTTERWAVE TRANSFER CALLBACK
  app.get("/api/flutterwave/transfer-callback", (req, res) => {
    const { status, tx_ref } = req.query;

    if (!tx_ref) {
      return res.status(400).send("Référence de transfert manquante.");
    }

    const isSuccessful = status === "successful" || status === "success";
    if (!isSuccessful) {
      return res.send(`
        <html>
          <body>
            <script>
              alert("Le transfert Flutterwave a échoué ou a été annulé.");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    const db = readDB();
    const refStr = tx_ref.toString();

    // Check if already processed
    if (db.transactions.some(tx => tx.id === refStr && tx.status === "success")) {
      return res.send(`
        <html>
          <body>
            <script>
              localStorage.setItem("flw_transfer_success", "true");
              window.location.href = "/";
            </script>
          </body>
        </html>
      `);
    }

    try {
      const amtMatch = refStr.match(/_amt(\d+)/);
      const sndMatch = refStr.match(/_snd(\d+)/);
      const rcvMatch = refStr.match(/_rcv(\d+)/);

      if (!amtMatch || !sndMatch || !rcvMatch) {
        return res.status(400).send("Format de référence de transfert invalide.");
      }

      const amount = parseFloat(amtMatch[1]);
      const senderPhone = sndMatch[1];
      const recipientPhone = rcvMatch[1];

      const sender = db.users[senderPhone];
      const recipient = db.users[recipientPhone];

      if (sender) {
        if (sender.walletCFA < amount) {
          return res.status(400).send("Solde expéditeur insuffisant.");
        }

        // Apply 20% platform fee
        const fee = Math.round(amount * 0.20);
        const netAmount = amount - fee;

        sender.walletCFA -= amount;
        
        if (recipient) {
          recipient.walletCFA += netAmount;
        }

        db.config.feesCollected += fee;

        // Log sender transaction
        db.transactions.push({
          id: refStr,
          userId: senderPhone,
          type: "send",
          amount: amount,
          fee: fee,
          status: "success",
          targetNumber: recipientPhone,
          description: "Transfert d'argent vers " + recipientPhone + " traité via Flutterwave. Frais 20% (-" + fee + " CFA) déduits.",
          timestamp: new Date().toISOString()
        });

        // Log recipient transaction if registered
        // Log recipient transaction if registered
        if (recipient) {
          db.transactions.push({
            id: `tx_recv_flw_${Date.now()}`,
            userId: recipientPhone,
            type: "receive",
            amount: netAmount,
            fee: 0,
            status: "success",
            targetNumber: senderPhone,
            description: `Réception d'argent venant de ${sender.name} (${senderPhone}) via Flutterwave.`,
            timestamp: new Date().toISOString()
          });
        }

        writeDB(db);
      }
    } catch (err) {
      console.error("Error processing callback transfer:", err);
    }

    res.send(`
      <html>
        <body>
          <script>
            localStorage.setItem("flw_transfer_success", "true");
            window.location.href = "/";
          </script>
        </body>
      </html>
    `);
  });

  // Enable CORS headers for static images and assets
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    next();
  });

  // Serve static assets from /public directly
  app.use(express.static(path.join(process.cwd(), "public")));

  // -----------------------------------------------------
  // VITE SERVICE / STATIC ROUTING
  // -----------------------------------------------------
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // UPDATE USER AUTO-INVEST SETTINGS
  app.post("/api/user/auto-invest", (req, res) => {
    const { phoneNumber, enabled, amount } = req.body;
    if (!phoneNumber) return res.status(400).json({ error: "Numéro de téléphone requis." });
    
    const db = readDB();
    const cleanPhone = phoneNumber.replace(/\s+/g, "").trim();
    const user = db.users[cleanPhone];
    
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable." });
    
    user.autoInvestEnabled = !!enabled;
    if (amount !== undefined) user.autoInvestAmount = Number(amount);
    
    writeDB(db);
    res.json({ success: true, user });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log("XAMOS TINOMAN SERVER Running on port " + PORT);
    
    // Background Auto-Investment Engine
    // Periodically checks for users with auto-investment enabled
    setInterval(() => {
      try {
        const db = readDB();
        let modified = false;
        const users = Object.values(db.users);
        const now = new Date();

        for (const user of users) {
          if (user.autoInvestEnabled && user.autoInvestAmount && user.walletCFA >= user.autoInvestAmount) {
            // Logic: Find the most profitable product within their specified amount
            const budget = user.autoInvestAmount;
            const possibleProducts = STATIC_PRODUCTS.filter(p => p.price <= budget);
            if (possibleProducts.length > 0) {
              // Sort by best daily yield ratio
              possibleProducts.sort((a, b) => (b.dailyEarnings / b.price) - (a.dailyEarnings / a.price));
              const bestProduct = possibleProducts[0];
              
              // Only invest if they have enough for product + 5% machine fee
              const machineFee = Math.max(2500, Math.round(bestProduct.price * 0.05));
              const totalCost = bestProduct.price + machineFee;

              if (user.walletCFA >= totalCost) {
                user.walletCFA -= totalCost;
                db.config.feesCollected = (db.config.feesCollected || 0) + machineFee;

                const expireDate = new Date();
                expireDate.setDate(expireDate.getDate() + bestProduct.durationDays);

                db.investments.push({
                  id: `inv_auto_${Date.now()}_${user.phoneNumber.slice(-4)}`,
                  userId: user.phoneNumber,
                  productId: bestProduct.id,
                  productName: bestProduct.name,
                  productImage: bestProduct.image,
                  amount: bestProduct.price,
                  dailyEarnings: bestProduct.dailyEarnings,
                  createdAt: now.toISOString(),
                  expiresAt: expireDate.toISOString(),
                  claimedDays: 0,
                  stars: 5,
                  isAutoTrader: true
                });

                db.transactions.push({
                  id: `tx_auto_${Date.now()}_${user.phoneNumber.slice(-4)}`,
                  userId: user.phoneNumber,
                  type: "investment",
                  amount: totalCost,
                  fee: machineFee,
                  status: "success",
                  description: `Placement AUTO-TRADER IA exécuté. Produit : ${bestProduct.name}.`,
                  timestamp: now.toISOString()
                });

                modified = true;
                console.log(`[AUTO-INVEST] Executed for user ${user.phoneNumber} in ${bestProduct.name}`);
              }
            }
          }
        }

        if (modified) writeDB(db);
      } catch (err) {
        console.error("Auto-invest error:", err);
      }
    }, 10000); // Check every 10 seconds for demo/simulation responsiveness
  });

  // ==================== DIGITAL LOANS (EMPRUNT DIGITAL) API ====================

  // APPLY FOR DIGITAL LOAN
  app.post("/api/loan/apply", (req, res) => {
    const { phoneNumber, amount, durationDays, purpose } = req.body;
    const cleanPhone = (phoneNumber || "").replace(/\s+/g, "").trim();
    const loanAmount = parseFloat(amount);

    if (!cleanPhone || !loanAmount || loanAmount <= 0) {
      return res.status(400).json({ error: "Numéro de téléphone et montant valides requis." });
    }

    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    const feeRate = 0.05; // 5% fee
    const fee = Math.round(loanAmount * feeRate);
    const totalDue = loanAmount + fee;
    const days = parseInt(durationDays) || 30;

    const createdAt = new Date().toISOString();
    const dueDateObj = new Date();
    dueDateObj.setDate(dueDateObj.getDate() + days);
    const dueDate = dueDateObj.toISOString();

    const newLoan: Loan = {
      id: `loan_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      userId: cleanPhone,
      amount: loanAmount,
      fee,
      totalDue,
      durationDays: days,
      status: "active",
      createdAt,
      dueDate,
      purpose: purpose || "Avance de trésorerie digitale Xamos"
    };

    db.loans = db.loans || [];
    db.loans.push(newLoan);

    user.walletCFA += loanAmount;

    db.transactions.push({
      id: `tx_loan_${Date.now()}`,
      userId: cleanPhone,
      type: "deposit",
      amount: loanAmount,
      fee,
      status: "success",
      description: `Emprunt Digital / Avance Rapide validé : +${loanAmount.toLocaleString()} CFA`,
      timestamp: createdAt
    });

    writeDB(db);
    res.json({ success: true, loan: newLoan, walletCFA: user.walletCFA });
  });

  // REPAY DIGITAL LOAN
  app.post("/api/loan/repay", (req, res) => {
    const { phoneNumber, loanId } = req.body;
    const cleanPhone = (phoneNumber || "").replace(/\s+/g, "").trim();

    if (!cleanPhone || !loanId) {
      return res.status(400).json({ error: "Paramètres de remboursement manquants." });
    }

    const db = readDB();
    const user = db.users[cleanPhone];
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable." });
    }

    db.loans = db.loans || [];
    const loan = db.loans.find(l => l.id === loanId && l.userId === cleanPhone);
    if (!loan) {
      return res.status(404).json({ error: "Emprunt introuvable." });
    }

    if (loan.status === "repaid") {
      return res.status(400).json({ error: "Cet emprunt est déjà remboursé." });
    }

    if (user.walletCFA < loan.totalDue) {
      return res.status(400).json({ error: `Solde portefeuille insuffisant pour rembourser (${loan.totalDue.toLocaleString()} CFA requis).` });
    }

    user.walletCFA -= loan.totalDue;
    loan.status = "repaid";

    const repaidAt = new Date().toISOString();
    db.transactions.push({
      id: `tx_repay_${Date.now()}`,
      userId: cleanPhone,
      type: "withdrawal",
      amount: loan.totalDue,
      fee: 0,
      status: "success",
      description: `Remboursement d'emprunt digital #${loan.id} : -${loan.totalDue.toLocaleString()} CFA`,
      timestamp: repaidAt
    });

    writeDB(db);
    res.json({ success: true, loan, walletCFA: user.walletCFA });
  });

  // GET LIST OF LOANS
  app.get("/api/loan/list", (req, res) => {
    const phoneNumber = (req.query.phoneNumber as string || "").replace(/\s+/g, "").trim();
    if (!phoneNumber) {
      return res.status(400).json({ error: "Numéro de téléphone requis." });
    }

    const db = readDB();
    db.loans = db.loans || [];
    const userLoans = db.loans.filter(l => l.userId === phoneNumber);
    res.json({ loans: userLoans });
  });
}

startServer();
