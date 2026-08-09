export interface CurrencyZone {
  code: string;
  name: string;
  symbol: string;
  rate: number; // 1 CFA = rate in target currency
  flag: string;
  countries: string[];
}

export const SUPPORTED_CURRENCIES: CurrencyZone[] = [
  { code: "XAF", name: "FCFA CEMAC (Cameroun, Gabon, Congo...)", symbol: "FCFA", rate: 1.0, flag: "🇨🇲", countries: ["Cameroun", "Gabon", "Congo", "Tchad", "RCA", "Guinée Équatoriale"] },
  { code: "XOF", name: "F.CFA UEMOA (Sénégal, CI, Bénin...)", symbol: "F.CFA", rate: 1.0, flag: "🇨🇮", countries: ["Sénégal", "Côte d'Ivoire", "Togo", "Bénin", "Mali", "Burkina Faso", "Niger"] },
  { code: "EUR", name: "Euro (€ Eurozone / France)", symbol: "€", rate: 0.001524, flag: "🇪🇺", countries: ["France", "Allemagne", "Diaspora Europe"] },
  { code: "USD", name: "US Dollar ($ International)", symbol: "$", rate: 0.00165, flag: "🇺🇸", countries: ["États-Unis", "International"] },
  { code: "NGN", name: "Naira (🇳🇬 Nigeria)", symbol: "₦", rate: 2.25, flag: "🇳🇬", countries: ["Nigeria"] },
  { code: "GHS", name: "Cedi (🇬🇭 Ghana)", symbol: "GH₵", rate: 0.022, flag: "🇬🇭", countries: ["Ghana"] },
  { code: "CDF", name: "Franc Congolais (🇨🇩 RDC)", symbol: "FC", rate: 4.60, flag: "🇨🇩", countries: ["RD Congo"] },
  { code: "GNF", name: "Franc Guinéen (🇬🇳 Guinée)", symbol: "FG", rate: 14.2, flag: "🇬🇳", countries: ["Guinée"] },
  { code: "KES", name: "Shilling Kényan (🇰🇪 Kenya)", symbol: "KSh", rate: 0.21, flag: "🇰🇪", countries: ["Kenya"] }
];

export function getCurrencyZone(code: string): CurrencyZone {
  return SUPPORTED_CURRENCIES.find((c) => c.code === code) || SUPPORTED_CURRENCIES[0];
}

export function convertFromCFA(amountCFA: number, currencyCode: string): number {
  const zone = getCurrencyZone(currencyCode);
  return amountCFA * zone.rate;
}

export function formatCurrencyAmount(amountCFA: number, currencyCode: string, includeSymbol: boolean = true): string {
  const zone = getCurrencyZone(currencyCode);
  const converted = amountCFA * zone.rate;
  
  let formatted = "";
  if (zone.code === "EUR" || zone.code === "USD" || zone.code === "GHS") {
    formatted = converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } else {
    formatted = Math.round(converted).toLocaleString();
  }

  if (!includeSymbol) return formatted;

  if (zone.code === "USD" || zone.code === "EUR" || zone.code === "NGN" || zone.code === "GHS") {
    return `${zone.symbol} ${formatted}`;
  }
  return `${formatted} ${zone.symbol}`;
}
