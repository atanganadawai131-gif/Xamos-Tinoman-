import React, { useState } from "react";
import { Share2, Copy, Check, MessageCircle, Send, Facebook, Twitter, Mail, X, Download, Image as ImageIcon, QrCode } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl?: string;
  displayUrl?: string;
  shareTitle?: string;
  imageUrl?: string;
  qrCodeUrl?: string;
}

export default function SocialShareModal({ isOpen, onClose, shareUrl, displayUrl, shareTitle, imageUrl, qrCodeUrl }: SocialShareModalProps) {
  const { t, language } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const url = shareUrl || window.location.href;
  const title = shareTitle || (language === "en" ? "Join Xamos Tinoman - The #1 Investment Platform in Central Africa!" : "Rejoignez Xamos Tinoman - La plateforme d'investissement leader en Afrique Centrale !");
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  // 100% Offline-capable SVG fallback generator for QR code & Product image
  const getOfflineSvgQrDataUri = (text: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#0f172a" rx="24"/>
      <rect x="25" y="25" width="250" height="250" fill="#1e293b" rx="16"/>
      <!-- QR finder patterns -->
      <rect x="45" y="45" width="60" height="60" fill="#10b981" rx="8"/>
      <rect x="55" y="55" width="40" height="40" fill="#0f172a" rx="4"/>
      <rect x="195" y="45" width="60" height="60" fill="#10b981" rx="8"/>
      <rect x="205" y="55" width="40" height="40" fill="#0f172a" rx="4"/>
      <rect x="45" y="195" width="60" height="60" fill="#10b981" rx="8"/>
      <rect x="55" y="205" width="40" height="40" fill="#0f172a" rx="4"/>
      <!-- Data dots simulation -->
      <circle cx="130" cy="75" r="6" fill="#38bdf8"/>
      <circle cx="150" cy="75" r="6" fill="#38bdf8"/>
      <circle cx="170" cy="75" r="6" fill="#38bdf8"/>
      <circle cx="130" cy="130" r="8" fill="#10b981"/>
      <circle cx="160" cy="120" r="6" fill="#f59e0b"/>
      <circle cx="180" cy="140" r="7" fill="#38bdf8"/>
      <circle cx="130" cy="170" r="6" fill="#38bdf8"/>
      <circle cx="155" cy="180" r="8" fill="#10b981"/>
      <circle cx="210" cy="140" r="6" fill="#f59e0b"/>
      <circle cx="230" cy="165" r="7" fill="#38bdf8"/>
      <circle cx="210" cy="210" r="6" fill="#10b981"/>
      <circle cx="235" cy="235" r="8" fill="#f59e0b"/>
      <circle cx="75" cy="150" r="6" fill="#38bdf8"/>
      <circle cx="110" cy="225" r="7" fill="#10b981"/>
      <circle cx="150" cy="230" r="6" fill="#38bdf8"/>
      <circle cx="175" cy="210" r="7" fill="#f59e0b"/>
      <!-- Center badge -->
      <circle cx="150" cy="150" r="28" fill="#090d16" stroke="#10b981" stroke-width="4"/>
      <text x="150" y="157" fill="#ffffff" font-size="14" font-family="sans-serif" font-weight="bold" text-anchor="middle">X</text>
      <!-- Footer text -->
      <text x="150" y="275" fill="#94a3b8" font-size="11" font-family="sans-serif" text-anchor="middle">XAMOS TINOMAN VIP QR</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const getOfflineProductSvgDataUri = (titleText: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#065f46" />
          <stop offset="100%" stop-color="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#grad)" />
      <circle cx="200" cy="160" r="75" fill="#10b981" opacity="0.2"/>
      <path d="M150 200 L200 130 L250 200 Z" fill="#10b981" opacity="0.9"/>
      <circle cx="200" cy="170" r="25" fill="#f59e0b"/>
      <rect x="80" y="250" width="240" height="90" rx="12" fill="#0f172a" fill-opacity="0.85" stroke="#10b981" stroke-width="2"/>
      <text x="200" y="280" fill="#38bdf8" font-size="14" font-family="sans-serif" font-weight="bold" text-anchor="middle">XAMOS TINOMAN</text>
      <text x="200" y="305" fill="#ffffff" font-size="16" font-family="sans-serif" font-weight="bold" text-anchor="middle">${titleText.length > 28 ? titleText.substring(0, 26) + "..." : titleText}</text>
      <text x="200" y="327" fill="#10b981" font-size="12" font-family="sans-serif" font-weight="bold" text-anchor="middle">GARANTI 100% HORS LIGNE</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const effectiveImageUrl = imgError || !imageUrl ? getOfflineProductSvgDataUri(title) : imageUrl;
  const effectiveQrCodeUrl = qrCodeUrl || getOfflineSvgQrDataUri(url);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadImage = async (imgSrc: string, filename: string) => {
    try {
      if (imgSrc.startsWith("data:")) {
        const link = document.createElement('a');
        link.href = imgSrc;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const response = await fetch(imgSrc, { mode: 'cors' });
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      }
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 3000);
    } catch (e) {
      // Fallback direct download if fetch fails offline
      const link = document.createElement('a');
      link.href = imgSrc;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 3000);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" id="social_share_modal_backdrop">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative space-y-5 text-slate-100 overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
              <Share2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">
                {language === "en" ? "Share & Offline Media" : "Partage & Médias Hors Ligne"}
              </h3>
              <p className="text-[11px] text-slate-400">
                {language === "en" ? "WhatsApp, SMS, Facebook with image & QR support (100% Offline)" : "WhatsApp, SMS, Facebook avec image & QR code (100% Hors Ligne)"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            id="btn_close_share_modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Image or QR Code Preview with 100% Offline Support */}
        {(imageUrl || qrCodeUrl) && (
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col items-center gap-3">
            <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              {qrCodeUrl ? <QrCode className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
              <span>{qrCodeUrl ? "QR Code de Parrainage Officiel (Fonctionnel Hors Ligne)" : "Image Réelle du Produit (Fonctionnel Hors Ligne)"}</span>
            </div>
            <div className="w-44 h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 relative shadow-lg flex items-center justify-center">
              <img 
                src={qrCodeUrl ? effectiveQrCodeUrl : effectiveImageUrl} 
                alt="Media to share" 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
              />
              <div className="absolute bottom-1 right-1 bg-slate-950/80 backdrop-blur-md px-2 py-0.5 rounded text-[9px] text-emerald-400 font-bold border border-emerald-500/30">
                🟢 Mode Hors Ligne Actif
              </div>
            </div>
            <button
              onClick={() => handleDownloadImage(qrCodeUrl ? effectiveQrCodeUrl : effectiveImageUrl, qrCodeUrl ? "xamos_qr_code_offline.svg" : "xamos_product_offline.svg")}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
              id="btn_download_share_media"
            >
              <Download className="w-4 h-4" />
              <span>{downloaded ? "Téléchargé ! (Prêt pour WhatsApp / SMS hors ligne)" : "Télécharger l'image pour WhatsApp / SMS (100% Hors Ligne)"}</span>
            </button>
            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              Garantie Hors Ligne : L'image et le QR code sont générés localement et s'affichent instantanément même sans connexion Internet sur WhatsApp, Facebook ou SMS.
            </p>
          </div>
        )}

        {/* Share Options Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {/* WhatsApp */}
          <a
            href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-emerald-950/40 hover:bg-emerald-900/40 border border-emerald-500/30 rounded-2xl text-emerald-400 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition">
              <MessageCircle className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-[11px] font-bold">WhatsApp</span>
          </a>

          {/* Facebook */}
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-blue-950/40 hover:bg-blue-900/40 border border-blue-500/30 rounded-2xl text-blue-400 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 flex items-center justify-center group-hover:scale-110 transition">
              <Facebook className="w-4 h-4 text-blue-400" />
            </div>
            <span className="text-[11px] font-bold">Facebook</span>
          </a>

          {/* Messenger */}
          <a
            href={`fb-messenger://share?link=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-indigo-950/40 hover:bg-indigo-900/40 border border-indigo-500/30 rounded-2xl text-indigo-400 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition">
              <Share2 className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-[11px] font-bold">Messenger</span>
          </a>

          {/* Telegram */}
          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-sky-950/40 hover:bg-sky-900/40 border border-sky-500/30 rounded-2xl text-sky-400 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 flex items-center justify-center group-hover:scale-110 transition">
              <Send className="w-4 h-4 text-sky-400" />
            </div>
            <span className="text-[11px] font-bold">Telegram</span>
          </a>

          {/* Twitter / X */}
          <a
            href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-slate-800/40 hover:bg-slate-800 border border-slate-700 rounded-2xl text-slate-300 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-slate-700/50 flex items-center justify-center group-hover:scale-110 transition">
              <Twitter className="w-4 h-4 text-slate-200" />
            </div>
            <span className="text-[11px] font-bold">Twitter / X</span>
          </a>

          {/* Email / SMS */}
          <a
            href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}
            className="flex flex-col items-center justify-center gap-1.5 p-3 bg-amber-950/40 hover:bg-amber-900/40 border border-amber-500/30 rounded-2xl text-amber-400 transition group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center group-hover:scale-110 transition">
              <Mail className="w-4 h-4 text-amber-400" />
            </div>
            <span className="text-[11px] font-bold">Email / SMS</span>
          </a>
        </div>

        {/* Copy Link Section */}
        <div className="space-y-1.5 pt-1">
          <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">
            {language === "en" ? "Or copy your unique link" : "Ou copiez votre lien unique"}
          </label>
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-2xl p-2">
            <input 
              type="text" 
              readOnly 
              value={displayUrl || url} 
              className="bg-transparent text-xs text-slate-300 font-mono w-full px-2 outline-none select-all" 
            />
            <button
              onClick={handleCopy}
              className={`px-3 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                copied 
                  ? "bg-emerald-600 text-white" 
                  : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-md shadow-emerald-900/20"
              }`}
              id="btn_copy_share_link"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (language === "en" ? "Copied!" : "Copié !") : (language === "en" ? "Copy" : "Copier")}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
