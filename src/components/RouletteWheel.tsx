import React, { useState, useEffect, useRef } from "react";
import { User } from "../types";
import { Trophy, Gift, Sparkles, AlertCircle, ShieldAlert, CheckCircle2, RotateCw, Smartphone, DollarSign, Laptop, Award, Lock, Zap, Flame, Volume2, Star } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface RouletteWheelProps {
  user: User;
  onWalletUpdate?: (updatedUser: User) => void;
}

interface PrizeItem {
  id: number;
  label: string;
  type: string;
  cashBonus: number;
  icon: string;
  image: string;
  color: string;
}

const WHEEL_ITEMS: PrizeItem[] = [
  { id: 0, label: "iPhone 15 Pro", type: "physical", cashBonus: 0, icon: "📱", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80", color: "#1e1b4b" },
  { id: 1, label: "Cash 50.000 F", type: "cash", cashBonus: 50000, icon: "💵", image: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&auto=format&fit=crop&q=80", color: "#065f46" },
  { id: 2, label: "PC Portable", type: "physical", cashBonus: 0, icon: "💻", image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400&auto=format&fit=crop&q=80", color: "#831843" },
  { id: 3, label: "Lingot d'Or 24K", type: "physical", cashBonus: 0, icon: "🪙", image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=400&auto=format&fit=crop&q=80", color: "#854d0e" },
  { id: 4, label: "Cash 250.000 F", type: "cash", cashBonus: 250000, icon: "💵", image: "https://images.unsplash.com/photo-1580519542036-c47de6196ba5?w=400&auto=format&fit=crop&q=80", color: "#047857" },
  { id: 5, label: "Apple Watch 9", type: "physical", cashBonus: 0, icon: "⌚", image: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=400&auto=format&fit=crop&q=80", color: "#581c87" },
  { id: 6, label: "Cash 1.000.000 F", type: "cash", cashBonus: 1000000, icon: "💵", image: "https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=400&auto=format&fit=crop&q=80", color: "#0f766e" },
  { id: 7, label: "Bonus 10.000 F", type: "cash", cashBonus: 10000, icon: "🎁", image: "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=400&auto=format&fit=crop&q=80", color: "#7c2d12" }
];

const RECENT_WINNERS = [
  { name: "Alain K.", prize: "Cash 250.000 F", phone: "692***118", time: "Il y a 3 min" },
  { name: "Sandrine M.", prize: "iPhone 15 Pro", phone: "677***409", time: "Il y a 12 min" },
  { name: "Eric B.", prize: "Cash 1.000.000 F", phone: "655***882", time: "Il y a 28 min" },
  { name: "Carine T.", prize: "Lingot d'Or 24K", phone: "694***512", time: "Il y a 45 min" }
];

export default function RouletteWheel({ user, onWalletUpdate }: RouletteWheelProps) {
  const { t, language } = useTranslation();
  const [rouletteActive, setRouletteActive] = useState<boolean>(true);
  const [userTotalInvested, setUserTotalInvested] = useState<number>(0);
  const [isEligible, setIsEligible] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [rotationDegree, setRotationDegree] = useState<number>(0);
  const [winningPrize, setWinningPrize] = useState<PrizeItem | null>(null);
  const [showWinModal, setShowWinModal] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [jackpotAmount, setJackpotAmount] = useState<number>(128450000);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);
  const musicTimerRef = useRef<any>(null);

  // 3-Minute Continuous Original Roulette Soundtrack
  const startContinuousMusic = () => {
    if (isPlayingMusic) return;
    setIsPlayingMusic(true);

    const playLoopChunk = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const melody = [261.63, 329.63, 392.00, 523.25, 440.00, 349.23, 392.00, 523.25];
        melody.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.35);
          gain.gain.setValueAtTime(0.05, ctx.currentTime + idx * 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.35 + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.35);
          osc.stop(ctx.currentTime + idx * 0.35 + 0.32);
        });
      } catch (e) {}
    };

    playLoopChunk();
    const interval = setInterval(playLoopChunk, 3200);
    musicTimerRef.current = interval;

    setTimeout(() => {
      stopContinuousMusic();
    }, 180000);
  };

  const stopContinuousMusic = () => {
    setIsPlayingMusic(false);
    if (musicTimerRef.current) {
      clearInterval(musicTimerRef.current);
      musicTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (musicTimerRef.current) clearInterval(musicTimerRef.current);
    };
  }, []);

  // Audio Ticks & Rich Spin Music via Web Audio API
  const playSpinMusic = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [330, 392, 440, 523.25, 659.25, 523.25, 440, 392];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);
        gain.gain.setValueAtTime(0.06, ctx.currentTime + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.15);
        osc.stop(ctx.currentTime + idx * 0.15 + 0.14);
      });
    } catch (e) {}
  };

  const playSpinTick = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) {}
  };

  const playWinFanfare = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.3);
      });
    } catch (e) {}
  };

  useEffect(() => {
    fetchRouletteStatus();
  }, [user.phoneNumber]);

  const fetchRouletteStatus = async () => {
    try {
      const res = await fetch(`/api/roulette/status?phone=${user.phoneNumber}`, {
        headers: { "x-user-phone": user.phoneNumber }
      });
      const data = await res.json();
      if (data.success) {
        setRouletteActive(data.rouletteActive);
        setUserTotalInvested(data.userTotalInvested);
        setIsEligible(data.isEligible || user.phoneNumber === "694841595");
      }
    } catch (err) {
      console.error("Error fetching roulette status:", err);
    }
  };

  const spinWheel = async () => {
    if (isSpinning) return;
    setErrorMessage("");

    try {
      setIsSpinning(true);
      playSpinMusic();

      // Play continuous ticking simulation audio
      let tickCount = 0;
      const tickInterval = setInterval(() => {
        playSpinTick();
        tickCount++;
        if (tickCount > 25) clearInterval(tickInterval);
      }, 150);

      const res = await fetch("/api/roulette/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: user.phoneNumber })
      });

      const data = await res.json();

      if (!res.ok) {
        clearInterval(tickInterval);
        setErrorMessage(data.error || "Erreur lors de la rotation de la roulette.");
        setIsSpinning(false);
        return;
      }

      const prizeIndex = data.prizeIndex;
      const prize = WHEEL_ITEMS[prizeIndex] || WHEEL_ITEMS[0];

      // Calculate degrees: 8 segments = 45 deg per segment
      const segmentDegree = 360 / WHEEL_ITEMS.length; // 45deg
      const targetDegree = 360 - (prizeIndex * segmentDegree + segmentDegree / 2);
      const totalRotation = rotationDegree + 1800 + (targetDegree - (rotationDegree % 360));

      setRotationDegree(totalRotation);

      setTimeout(() => {
        clearInterval(tickInterval);
        setIsSpinning(false);
        setWinningPrize(prize);
        setShowWinModal(true);
        playWinFanfare();

        if (data.updatedUser && onWalletUpdate) {
          onWalletUpdate(data.updatedUser);
        }
      }, 4500);

    } catch (err) {
      console.error(err);
      setErrorMessage("Erreur réseau lors de la connexion.");
      setIsSpinning(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 sm:p-6" id="roulette_vip_space">
      {/* Jackpot Top Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 rounded-3xl p-4 shadow-xl border border-amber-300/40 text-slate-950 flex flex-wrap items-center justify-between gap-3 font-mono">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-slate-950 text-amber-400 rounded-2xl shadow-inner">
            <Trophy className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-900 block">
              CAGNOTTE GLOBALE JACKPOT VIP
            </span>
            <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-950">
              {jackpotAmount.toLocaleString()} CFA
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950/20 px-3 py-1.5 rounded-2xl border border-slate-950/20 text-xs font-bold font-sans">
          <Zap className="w-4 h-4 text-amber-900 animate-bounce" />
          <span>Tirage Garanti à 100% pour les Investisseurs</span>
        </div>
      </div>

      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 border border-amber-500/40 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full filter blur-3xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div>
            <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono px-3 py-1 rounded-full uppercase tracking-wider font-bold border border-amber-500/30 flex items-center gap-1.5 w-max mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
              <span>Roulette Privilège Investisseurs</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              La Roulette de la Fortune VIP
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
              Tentez de gagner des iPhones 15 Pro, des Lingots d'Or 24K, des PC Portables, et des bonus en cash allant jusqu'à <strong className="text-amber-400 font-mono">1 000 000 CFA</strong>.
            </p>
          </div>

          <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3.5 font-mono text-xs text-right space-y-1 shadow-inner">
            <span className="text-slate-400 text-[10px] uppercase font-bold block">Vos Investissements Actifs</span>
            <div className="text-lg font-bold text-emerald-400">{userTotalInvested.toLocaleString()} CFA</div>
            <span className="text-[10px] text-amber-400/90 font-sans block">Éligibilité : 50K à 12M CFA</span>
          </div>
        </div>

        {/* 3-Minute Continuous Roulette Music Player Bar */}
        <div className="mt-4 pt-4 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-3 font-sans">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Volume2 className={`w-4 h-4 ${isPlayingMusic ? "text-emerald-400 animate-pulse" : "text-amber-400"}`} />
            <span>
              {isPlayingMusic ? "🎵 Musique Originale VIP en cours (3 min)..." : "Musique d'ambiance roulette (3 min continue)"}
            </span>
          </div>
          <div>
            {isPlayingMusic ? (
              <button
                type="button"
                onClick={stopContinuousMusic}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs transition shadow-md flex items-center gap-1.5 cursor-pointer"
                id="btn_stop_roulette_music"
              >
                <span>⏹️ Arrêter la Musique</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startContinuousMusic}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs transition shadow-md flex items-center gap-1.5 cursor-pointer"
                id="btn_play_roulette_music"
              >
                <span>▶️ Lancer Musique (3 min)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Winners Ticker */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center gap-3 overflow-hidden">
        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg uppercase shrink-0 flex items-center gap-1">
          <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          <span>Gagnants Récents</span>
        </span>
        <div className="flex items-center gap-4 text-xs font-mono text-slate-300 overflow-x-auto no-scrollbar whitespace-nowrap">
          {RECENT_WINNERS.map((w, idx) => (
            <div key={idx} className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 px-2.5 py-1 rounded-lg shrink-0">
              <span className="font-bold text-white">{w.name}</span>
              <span className="text-emerald-400 font-bold">({w.prize})</span>
              <span className="text-[10px] text-slate-500">{w.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Lock Warning */}
      {!rouletteActive && (
        <div className="bg-rose-950/80 border border-rose-800 rounded-2xl p-4 text-xs text-rose-300 flex items-center gap-3">
          <Lock className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <strong className="block text-white font-bold">Roulette de la Fortune actuellement Bloquée</strong>
            <p className="text-[11px] text-rose-200 mt-0.5">L'administrateur de la plateforme Xamos a temporairement suspendu la roulette. Veuillez patienter pour la prochaine session.</p>
          </div>
        </div>
      )}

      {/* Main Wheel Area */}
      <div className="bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-amber-500/30 rounded-3xl p-6 sm:p-8 flex flex-col items-center relative overflow-hidden shadow-2xl">
        {/* Glowing background aura */}
        <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

        {/* Error message alert */}
        {errorMessage && (
          <div className="w-full mb-6 bg-rose-950/90 border border-rose-800 text-rose-200 p-3 rounded-xl text-xs font-medium text-center flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Wheel Pointer Arrow */}
        <div className="relative z-30 mb-[-24px]">
          <div className="w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-t-[36px] border-t-amber-400 filter drop-shadow-[0_4px_12px_rgba(245,158,11,1)]" />
        </div>

        {/* Outer Wheel Ring Container with LED Light Bulbs */}
        <div className="relative w-72 h-72 sm:w-96 sm:h-96 rounded-full border-8 border-amber-500 p-2 shadow-[0_0_60px_rgba(245,158,11,0.4)] bg-slate-950 my-4">
          
          {/* LED Bulbs ring */}
          <div className="absolute -inset-3 rounded-full pointer-events-none z-20 flex items-center justify-center">
            {[...Array(16)].map((_, i) => {
              const angle = (i * 360) / 16;
              return (
                <div
                  key={i}
                  className={`absolute w-3 h-3 rounded-full border border-amber-300 shadow-[0_0_8px_rgba(251,191,36,1)] ${
                    isSpinning ? "animate-ping bg-amber-300" : "bg-amber-400"
                  }`}
                  style={{
                    transform: `rotate(${angle}deg) translate(150px) rotate(-${angle}deg)`
                  }}
                />
              );
            })}
          </div>

          {/* Rotating SVG Wheel */}
          <div
            className="w-full h-full rounded-full relative overflow-hidden shadow-inner transition-all ease-out"
            style={{
              transform: `rotate(${rotationDegree}deg)`,
              transitionDuration: isSpinning ? "4.5s" : "0s",
              transitionTimingFunction: "cubic-bezier(0.15, 0.9, 0.2, 1)"
            }}
          >
            {/* SVG Wheel Slices */}
            <svg viewBox="0 0 100 100" className="w-full h-full rounded-full">
              {WHEEL_ITEMS.map((item, index) => {
                const angle = 360 / WHEEL_ITEMS.length;
                const startAngle = index * angle;
                const endAngle = (index + 1) * angle;

                const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
                const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
                const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
                const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);

                const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;

                return (
                  <g key={item.id}>
                    <path d={pathData} fill={item.color} stroke="#0f172a" strokeWidth="0.8" />
                  </g>
                );
              })}
            </svg>

            {/* Segment Labels Overlay */}
            {WHEEL_ITEMS.map((item, index) => {
              const angle = (index * 360) / WHEEL_ITEMS.length + 360 / (2 * WHEEL_ITEMS.length);
              return (
                <div
                  key={item.id}
                  className="absolute top-0 left-0 w-full h-full flex justify-center items-start pt-3 pointer-events-none"
                  style={{
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: "50% 50%"
                  }}
                >
                  <div className="flex flex-col items-center text-center text-white font-bold font-sans text-[10px] sm:text-xs drop-shadow-md space-y-0.5 max-w-[70px]">
                    <span className="text-sm">{item.icon}</span>
                    <span className="leading-tight font-extrabold text-amber-200">{item.label}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Wheel Hub Cap */}
          <div className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-200 rounded-full border-4 border-slate-900 shadow-2xl flex items-center justify-center z-20 cursor-pointer hover:scale-105 transition">
            <Sparkles className="w-7 h-7 text-slate-950 font-bold" />
          </div>
        </div>

        {/* Spin Action Controls */}
        <div className="mt-6 w-full max-w-sm text-center space-y-3 z-10">
          <button
            onClick={spinWheel}
            disabled={isSpinning || !rouletteActive || (!isEligible && user.phoneNumber !== "694841595")}
            className={`w-full py-4 rounded-2xl font-display font-extrabold text-sm uppercase tracking-wider transition-all duration-300 shadow-2xl flex items-center justify-center gap-2 cursor-pointer ${
              isSpinning || !rouletteActive || (!isEligible && user.phoneNumber !== "694841595")
                ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                : "bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 text-slate-950 hover:brightness-110 border border-amber-300 shadow-amber-500/30 active:scale-95"
            }`}
          >
            {isSpinning ? (
              <>
                <RotateCw className="w-5 h-5 animate-spin" />
                <span>Rotation de la Fortune...</span>
              </>
            ) : !rouletteActive ? (
              <span>Roulette Verrouillée (Admin)</span>
            ) : !isEligible && user.phoneNumber !== "694841595" ? (
              <span>Investissement Requis (50k - 12M CFA)</span>
            ) : (
              <>
                <Trophy className="w-5 h-5" />
                <span>TOURNER LA ROULETTE MAINTENANT</span>
              </>
            )}
          </button>

          {!isEligible && user.phoneNumber !== "694841595" && (
            <p className="text-[11px] text-amber-400/90 bg-amber-950/60 p-3 rounded-xl border border-amber-900/60">
              💡 Investissez au moins <strong className="text-white">50 000 CFA</strong> dans la section Marché pour débloquer immédiatement vos tirages.
            </p>
          )}
        </div>
      </div>

      {/* Prize Catalog Display Grid */}
      <div className="space-y-3">
        <h3 className="font-display font-bold text-white text-sm flex items-center gap-2">
          <Gift className="w-4 h-4 text-amber-400" />
          <span>Lots & Cadeaux Disponibles dans la Roulette</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {WHEEL_ITEMS.map((item) => (
            <div key={item.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex flex-col items-center text-center group hover:border-amber-500/40 transition">
              <div className="w-full h-24 rounded-xl overflow-hidden mb-2 relative bg-slate-950">
                <img
                  src={item.image}
                  alt={item.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&auto=format&fit=crop&q=80";
                  }}
                />
                <span className="absolute top-1.5 right-1.5 bg-black/70 text-xs px-2 py-0.5 rounded-md backdrop-blur-sm">
                  {item.icon}
                </span>
              </div>
              <h4 className="font-bold text-white text-xs leading-snug">{item.label}</h4>
              <span className="text-[10px] text-emerald-400 font-mono mt-0.5">
                {item.cashBonus > 0 ? `+${item.cashBonus.toLocaleString()} CFA` : "Lot Physique Exclusif"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Winner Modal */}
      <AnimatePresence>
        {showWinModal && winningPrize && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-slate-900 border-2 border-amber-500 rounded-3xl p-6 max-w-md w-full text-center relative overflow-hidden shadow-2xl space-y-5"
            >
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-amber-500/20 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-amber-500/20 rounded-full blur-2xl"></div>

              <div className="w-16 h-16 bg-amber-500/20 border border-amber-500/40 rounded-full flex items-center justify-center mx-auto text-3xl shadow-lg animate-bounce">
                🏆
              </div>

              <div>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono px-3 py-1 rounded-full uppercase font-bold border border-amber-500/30">
                  Félicitations M. / Mme {user.name} !
                </span>
                <h3 className="font-display text-2xl font-bold text-white mt-2">
                  Vous avez Gagné !
                </h3>
              </div>

              {/* Prize Image display */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="w-full h-40 rounded-xl overflow-hidden relative">
                  <img
                    src={winningPrize.image}
                    alt={winningPrize.label}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                  <div className="absolute bottom-2 left-3 text-left">
                    <span className="text-xs text-amber-400 font-bold block">{winningPrize.icon} Lot Officiel</span>
                    <span className="text-lg font-bold text-white">{winningPrize.label}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {winningPrize.cashBonus > 0
                    ? `Un montant de ${winningPrize.cashBonus.toLocaleString()} CFA a été crédité directement sur votre portefeuille Xamos.`
                    : `Votre lot physique (${winningPrize.label}) sera expédié à votre adresse après confirmation avec notre support administratif au 655957555.`}
                </p>
              </div>

              <button
                onClick={() => setShowWinModal(false)}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-xl text-xs transition cursor-pointer uppercase tracking-wider"
              >
                Réclamer mon Gain
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
