export interface User {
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
  dailyBonusCount?: number; // Total daily bonus claims (max 5 days)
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

export interface Investment {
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

export interface Transaction {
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

export interface Product {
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

export interface Loan {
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

export interface AdminMetrics {
  totalUsers: number;
  totalSystemBalance: number;
  totalInvested: number;
  feesCollected: number;
  currentMeetingCode: string;
  adminNumber: string;
  assistantPhone?: string;
  licensePool?: number;
  withdrawalsBlocked?: boolean;
  rouletteActive?: boolean;
}

export function maskPhoneNumber(phone: string): string {
  if (!phone) return "";
  const clean = phone.replace(/\s+/g, "").trim();
  if (clean === "694841595") return "694841595 (Admin Principal)";
  return "N° Masqué / Chiffré SSL";
}

