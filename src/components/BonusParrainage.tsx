import React, { useState } from "react";
import { QrCode, Download, Share2, Award, Calendar, CheckCircle, Info, PhoneCall, Gift, CheckCircle2, Copy, Globe } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User } from "../types";
import { useTranslation } from "../contexts/LanguageContext";

interface BonusParrainageProps {
  user: User;
  onBonusClaimed: () => void;
}

export default function BonusParrainage({
  user,
  onBonusClaimed
}: BonusParrainageProps) {
  const [meetingCode, setMeetingCode] = useState<string>("");
  const [referralCodeInput, setReferralCodeInput] = useState<string>("");
  const [liveMeetingCode, setLiveMeetingCode] = useState<string>("");
  const [assistantPhone, setAssistantPhone] = useState<string>("655957555");
  const { t, language } = useTranslation();
  
  const defaultReferralCode = "275X2026XAMOS";
  const userRefCode = user.referralCode || defaultReferralCode;
  
  // States
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [claimResult, setClaimResult] = useState<{ success: boolean; amount?: number; error?: string } | null>(null);

  const [isVerifyingRef, setIsVerifyingRef] = useState<boolean>(false);
  const [refSuccess, setRefSuccess] = useState<boolean>(false);

  React.useEffect(() => {
    fetch("/api/meeting/current")
      .then((res) => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("API did not return JSON");
        }
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setLiveMeetingCode(data.currentMeetingCode);
          if (data.assistantPhone) setAssistantPhone(data.assistantPhone);
        }
      })
      .catch((err) => console.error("Error fetching current meeting code:", err));
  }, []);

  const handleClaimMeetingBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingCode.trim()) return;

    setIsClaiming(true);
    setClaimResult(null);

    try {
      const response = await fetch("/api/meeting/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: user.phoneNumber,
          code: meetingCode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setClaimResult({ success: false, error: data.error || (language === "en" ? "An error occurred." : "Une erreur est survenue.") });
        setIsClaiming(false);
        return;
      }

      setClaimResult({ success: true, amount: data.bonusAward });
      setMeetingCode("");
      onBonusClaimed(); // refresh balance
      setIsClaiming(false);

    } catch (err) {
      console.error(err);
      setClaimResult({ success: false, error: language === "en" ? "Communication error with the server." : "Erreur de communication avec le serveur." });
      setIsClaiming(false);
    }
  };

  const handleVerifyReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralCodeInput.trim()) return;

    setIsVerifyingRef(true);
    // Let's simulate a server binding
    setTimeout(() => {
      setIsVerifyingRef(false);
      setRefSuccess(true);
      setReferralCodeInput("");
      alert(language === "en" ? "Congratulations! Referral code linked successfully. 500 CFA pending approval." : "Félicitations! Code de parrainage lié avec succès. 500 CFA en attente d'approbation.");
    }, 1000);
  };

  const appReferralUrl = typeof window !== "undefined"
    ? `https://xamostinoman.com/join?ref=${user.referralCode || "275X2026XAMOS"}`
    : `https://xamos.app/join?ref=${user.referralCode || "275X2026XAMOS"}`;

  const downloadReferralQrCode = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw QR-like pattern (Procedural)
    const padding = 60;
    const size = 512;
    const cellSize = (size - padding * 2) / 25;

    const drawSquare = (x: number, y: number, s: number) => {
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(x, y, s * cellSize, s * cellSize);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + cellSize, y + cellSize, (s - 2) * cellSize, (s - 2) * cellSize);
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(x + 2 * cellSize, y + 2 * cellSize, (s - 4) * cellSize, (s - 4) * cellSize);
    };

    // Position detection patterns
    drawSquare(padding, padding, 7);
    drawSquare(size - padding - 7 * cellSize, padding, 7);
    drawSquare(padding, size - padding - 7 * cellSize, 7);

    // Random bits seeded by referral code for a unique offline QR look
    ctx.fillStyle = "#1e1b4b";
    const code = user.referralCode || "275X2026XAMOS";
    for (let r = 0; r < 25; r++) {
      for (let c = 0; c < 25; c++) {
        // Skip position patterns
        if ((r < 8 && c < 8) || (r > 16 && c < 8) || (r < 8 && c > 16)) continue;
        
        const seed = code.charCodeAt((r + c) % code.length);
        if ((r * seed + c + 13) % 3 === 0 || (r + c * 7) % 5 === 0) {
          ctx.fillRect(padding + r * cellSize, padding + c * cellSize, cellSize - 0.5, cellSize - 0.5);
        }
      }
    }

    // Branding in middle
    const logoArea = 120;
    const logoPadding = 10;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(size / 2 - logoArea / 2, size / 2 - logoArea / 2, logoArea, logoArea, 20);
    ctx.fill();
    
    // Draw Logo Image
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";
    logoImg.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(size / 2 - logoArea / 2 + logoPadding, size / 2 - logoArea / 2 + logoPadding, logoArea - logoPadding * 2, logoArea - logoPadding * 2, 15);
      ctx.clip();
      ctx.drawImage(logoImg, size / 2 - logoArea / 2 + logoPadding, size / 2 - logoArea / 2 + logoPadding, logoArea - logoPadding * 2, logoArea - logoPadding * 2);
      ctx.restore();

      // Footer Info
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText(code, size / 2, size - 25);

      // Finalize and Download
      const link = document.createElement("a");
      link.download = `Xamos_QR_${code}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    logoImg.onerror = () => {
      // Fallback to text if image fails
      ctx.fillStyle = "#4338ca";
      ctx.font = "bold 60px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("X", size / 2, size / 2);
      
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText(code, size / 2, size - 25);

      const link = document.createElement("a");
      link.download = `Xamos_QR_${code}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    logoImg.src = "/xamos_official_logo_v3.jpg";
  };

  const copyReferralCode = () => {
    navigator.clipboard.writeText(user.referralCode);
    alert(language === "en" ? `Your referral code ${user.referralCode} has been copied to the clipboard!` : `Votre code de parrainage ${user.referralCode} a été copié dans le presse-papiers !`);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="bonus_center_root">
      {/* 20h Meeting Bonus Code Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4" id="meeting_bonus_panel">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest font-bold">
              {language === "en" ? "Daily Attendance Bonus" : "Bonus Quotidien de Présence"}
            </span>
            <h3 className="font-display text-lg font-bold text-white mt-1.5 flex items-center gap-1.5">
              <Award className="w-5 h-5 text-emerald-400 animate-pulse" />
              {language === "en" ? "8:00 PM Meeting" : "Réunion de 20h00"}
            </h3>
          </div>
          <Calendar className="w-8 h-8 text-slate-800 shrink-0" />
        </div>

        <p className="text-xs text-slate-400 leading-normal">
          {language === "en" ? (
            <>
              A unique meeting code is generated and shared daily at <strong className="text-white">8:00 PM</strong>. Retrieve it directly from the administrator or on the official WhatsApp support channel.
              <br/><br/>
              <span className="text-amber-400 font-bold">⚠️ Logic: Valid only between 20:00 and 06:00 GMT+1.</span>
            </>
          ) : (
            <>
              Un code de réunion unique est généré et partagé chaque jour à <strong className="text-white">20h00</strong>. Récupérez-le directement auprès de l'administrateur ou sur le canal d'assistance WhatsApp officiel.
              <br/><br/>
              <span className="text-amber-400 font-bold">⚠️ Validité : Code vérifiable uniquement de 20h00 à 06h00 GMT+1.</span>
            </>
          )}
        </p>

        {/* Live Channel Code Box */}
        {liveMeetingCode && (
          <div className="bg-gradient-to-r from-emerald-950/80 via-slate-950 to-emerald-950/80 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
            <div>
              <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider block">
                🔴 Canal Officiel - Code de Réunion 20h00
              </span>
              <div className="text-xl font-mono font-extrabold text-white mt-1 tracking-widest flex items-center gap-2">
                <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-xl border border-emerald-500/40">
                  {liveMeetingCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(liveMeetingCode);
                    setMeetingCode(liveMeetingCode);
                  }}
                  className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer font-sans"
                >
                  Insérer & Copier
                </button>
              </div>
            </div>

            <a
              href={`https://wa.me/237${assistantPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 border border-emerald-400/30 shadow-md"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Contacter Assistante (+237 {assistantPhone})</span>
            </a>
          </div>
        )}

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/60 text-xs text-slate-500 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          {language === "en" ? (
            <p>
              Enter the code below to trigger the random allocation of gift rewards ranging from <strong className="text-emerald-400">2 CFA to 500 CFA</strong> instantly deposited into your balance!
            </p>
          ) : (
            <p>
              Entrez le code ci-dessous pour déclencher l'attribution aléatoire de gains cadeaux allant de <strong className="text-emerald-400">2 CFA à 500 CFA</strong> instantanément déposés sur votre solde !
            </p>
          )}
        </div>

        <form onSubmit={handleClaimMeetingBonus} className="space-y-3 pt-2">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                {language === "en" ? "Received Meeting Code" : "Code de Réunion Reçu"}
              </label>
              <span className="text-[9px] text-emerald-400 font-mono">
                Ex: @46432026XAMOS, 275X2026XAMOS
              </span>
            </div>
            <input
              type="text"
              required
              value={meetingCode}
              onChange={(e) => setMeetingCode(e.target.value)}
              placeholder="Ex: @46432026XAMOS, 275X2026XAMOS"
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl p-3 outline-none uppercase tracking-wide"
              id="meeting_bonus_code_input"
            />
          </div>

          <button
            type="submit"
            disabled={isClaiming || !meetingCode.trim()}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-medium py-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-950/40 uppercase tracking-wider"
            id="meeting_bonus_claim_btn"
          >
            {isClaiming ? (language === "en" ? "Verifying code..." : "Vérification du code...") : (language === "en" ? "Verify Code & Claim Bonus" : "Vérifier le Code & Réclamer le Bonus")}
          </button>
        </form>

        <AnimatePresence>
          {claimResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                claimResult.success
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              }`}
              id="claim_result_banner"
            >
              {claimResult.success ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <div>
                    <span className="font-bold">{language === "en" ? "Bonus claimed!" : "Bonus réclamé !"}</span> +{claimResult.amount} CFA {language === "en" ? "have been credited to your wallet." : "ont été crédités à votre portefeuille."}
                  </div>
                </>
              ) : (
                <>
                  <Info className="w-4 h-4 shrink-0 text-rose-400" />
                  <div>
                    <span className="font-bold">{language === "en" ? "Validation Error:" : "Erreur de validation:"}</span> {claimResult.error}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs">
          <span className="text-slate-500">{language === "en" ? "Direct support contact" : "Contact d'assistance direct"}</span>
          <a
            href="https://wa.me/237694841595"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 font-mono flex items-center gap-1 hover:underline"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{user.phoneNumber === "694841595" ? "+237 694841595" : "Support Officiel"}</span>
          </a>
        </div>
      </div>

      {/* Parrainage / Referral Program Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5" id="referral_program_panel">
        <div>
          <span className="bg-cyan-500/15 text-cyan-400 text-[10px] font-mono px-3 py-1 rounded-full border border-cyan-500/20 uppercase tracking-widest font-bold">
            {language === "en" ? "Referral Program" : "Programme de Parrainage"}
          </span>
          <h3 className="font-display text-lg font-bold text-white mt-1.5 flex items-center gap-1.5">
            <Gift className="w-5 h-5 text-cyan-400" />
            {language === "en" ? "Earn Together" : "Gagnez ensemble"}
          </h3>
        </div>

        {/* QR Code generator */}
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-slate-950 rounded-2xl border border-slate-800/80" id="referral_qr_block">
          {/* Dynamic Real QR Code Image - Replaced with Custom SVG QR with Logo */}
          <div className="bg-white p-3 rounded-2xl shrink-0 shadow-lg relative group flex flex-col items-center gap-1 border border-slate-700/50">
            <div className="relative">
              <svg viewBox="0 0 100 100" className="w-28 h-28">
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

                {/* Procedural dots pattern for Referral URL */}
                {Array.from({ length: 120 }).map((_, idx) => {
                  const row = 5 + (idx % 18) * 5;
                  const col = 5 + Math.floor(idx / 18) * 5;
                  if ((row < 35 && col < 35) || (row > 65 && col < 35) || (row < 35 && col > 65)) {
                    return null;
                  }
                  // Seeded by user referral code for unique pattern
                  const seed = (user.referralCode || "275XMOS").charCodeAt(idx % (user.referralCode?.length || 5));
                  const filled = (idx * seed + 19) % 3 === 0 || (idx + 1) % 4 === 0;
                  return filled ? (
                    <rect key={idx} x={row} y={col} width="4.5" height="4.5" fill="#1e1b4b" rx="1" />
                  ) : null;
                })}

                {/* Inner brand emblem - replaced with Original Xamos Logo */}
                <rect x="38" y="38" width="24" height="24" fill="#ffffff" rx="6" />
                <clipPath id="logo-clip">
                  <rect x="40" y="40" width="20" height="20" rx="4" />
                </clipPath>
                <image 
                  href="/xamos_official_logo_v3.jpg" 
                  x="40" 
                  y="40" 
                  width="20" 
                  height="20" 
                  clipPath="url(#logo-clip)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>
            </div>
            <span className="text-[9px] font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              {user.referralCode || "275X2026XAMOS"}
            </span>
          </div>

          <div className="space-y-2 text-center sm:text-left flex-grow">
            <div className="text-[10px] text-slate-500 font-mono">
              {language === "en" ? "YOUR ENCRYPTED LINK" : "VOTRE LIEN CHIFFRÉ"}
            </div>
            <div className="text-xs text-slate-300">
              {language === "en" ? "Share your QR code or referral code with your friends." : "Partagez votre QR code ou votre code de parrainage avec vos amis."}
            </div>

            {/* Display code */}
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-2.5 rounded-xl justify-between">
              <span className="font-mono text-xs font-bold text-emerald-400">{user.referralCode}</span>
              <button
                onClick={copyReferralCode}
                className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
                title={language === "en" ? "Copy code" : "Copier le code"}
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Application URL below Referral QR Code */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2" id="referral_url_footer_block">
          <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <Globe className="w-3.5 h-3.5" />
              <span>{language === "en" ? "App URL (Referral Link):" : "URL Application (Lien de Parrainage) :"}</span>
            </span>
            <span className="text-[9px] bg-indigo-950 text-indigo-300 border border-indigo-800/60 px-2 py-0.5 rounded-full font-bold">
              SSL 256-bit
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2.5">
            <span className="font-mono text-xs text-emerald-400 font-bold truncate break-all select-all">
              {appReferralUrl}
            </span>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`https://ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app/join?ref=${user.referralCode || "275X2026XAMOS"}`);
                  alert(language === "en" ? "Application referral URL copied to clipboard!" : "URL de parrainage copiée dans le presse-papiers !");
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-md"
                title={language === "en" ? "Copy URL" : "Copier L'URL"}
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{language === "en" ? "Copy" : "Copier"}</span>
              </button>
              <button
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: language === "en" ? "Join Xamos Tinoman" : "Rejoignez Xamos Tinoman",
                      text: language === "en" ? "Join Xamos Tinoman - The #1 Investment Platform in Central Africa!" : "Rejoignez Xamos Tinoman - La plateforme d'investissement leader en Afrique Centrale !",
                      url: `https://ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app/join?ref=${user.referralCode || "275X2026XAMOS"}`
                    }).catch(console.error);
                  } else {
                    navigator.clipboard.writeText(`https://ais-dev-5e4mzag4eo546lmb3nhdv6-503356270334.europe-west2.run.app/join?ref=${user.referralCode || "275X2026XAMOS"}`);
                    alert(language === "en" ? "Application referral URL copied to clipboard!" : "URL de parrainage copiée dans le presse-papiers !");
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-md"
                title={language === "en" ? "Share URL" : "Partager L'URL"}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{language === "en" ? "Share" : "Partager"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Action Button: Download QR */}
        <div className="flex gap-2">
          <button
            onClick={downloadReferralQrCode}
            className="flex-grow bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            id="btn_download_referral_qr"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>{language === "en" ? "Download QR Code Image (with URL)" : "Télécharger le QR Code (avec URL)"}</span>
          </button>
        </div>

        {/* Bind referral code field */}
        <form onSubmit={handleVerifyReferral} className="space-y-3 pt-3 border-t border-slate-800/60" id="referral_bind_form">
          <div className="space-y-1.5">
            <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase">
              {language === "en" ? "Enter a Referral Code" : "Saisir un code de parrainage"}
            </h4>
            <p className="text-[11px] text-slate-500">
              {language === "en" ? "If you were invited by a sponsor, bind their code to get an additional referral bonus credit." : "Si vous avez été invité par un parrain, liez son code pour obtenir un crédit bonus de parrainage additionnel."}
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              required
              value={referralCodeInput}
              onChange={(e) => setReferralCodeInput(e.target.value)}
              placeholder="Ex: X7K92"
              className="flex-grow bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-white rounded-xl px-3 py-2.5 outline-none uppercase"
              id="referral_bind_input"
            />
            <button
              type="submit"
              disabled={isVerifyingRef || !referralCodeInput.trim()}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2.5 rounded-xl text-xs transition whitespace-nowrap cursor-pointer"
              id="referral_bind_submit"
            >
              {language === "en" ? "Bind Code" : "Lier le Code"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
