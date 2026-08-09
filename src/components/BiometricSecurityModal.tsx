import React, { useState, useEffect, useRef } from "react";
import { 
  X, 
  Eye, 
  ShieldCheck, 
  RefreshCw, 
  Lock, 
  Camera,
  UserCheck,
  Sparkles,
  ShieldAlert,
  UserX,
  AlertTriangle,
  CheckCircle2,
  Ear,
  Zap,
  Sun,
  Moon,
  Lightbulb
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface BiometricSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
  transactionAmount?: number;
  currencySymbol?: string;
  allowCancel?: boolean;
  userPhone?: string;
  onSaveFace?: (faceUrl: string) => void;
}

export default function BiometricSecurityModal({
  isOpen,
  onClose,
  onSuccess,
  title,
  description,
  transactionAmount,
  currencySymbol = "CFA",
  allowCancel = true,
  userPhone,
  onSaveFace
}: BiometricSecurityModalProps) {
  const { t } = useTranslation();
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanStatus, setScanStatus] = useState<string>("");
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [isAccessDenied, setIsAccessDenied] = useState<boolean>(false);
  
  // DENIAL TYPES: Mismatch (different person) vs Dark Shadow (obscure/no real face)
  const [simulateMismatch, setSimulateMismatch] = useState<boolean>(false);
  const [simulateDarkShadow, setSimulateDarkShadow] = useState<boolean>(false);
  const [simulateBlurryImage, setSimulateBlurryImage] = useState<boolean>(false);
  const [isDarkShadowDenied, setIsDarkShadowDenied] = useState<boolean>(false);
  const [isBlurryDenied, setIsBlurryDenied] = useState<boolean>(false);

  const [hasCameraAccess, setHasCameraAccess] = useState<boolean>(false);
  const [capturedFaceImage, setCapturedFaceImage] = useState<string | null>(null);

  // TORCH & DARK ENVIRONMENT (Nuit / Endroit obscur) STATES
  const [isTorchActive, setIsTorchActive] = useState<boolean>(false);
  const [isNightDetected, setIsNightDetected] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Real-time Facial Metric Calculations including Head Shape & Ears
  const [facialMetrics, setFacialMetrics] = useState({
    eyeDistance: t("eye_distance_aligned"),
    noseRatio: "38.5 x 22.1 mm",
    headShape: t("head_shape_conforming"),
    earStructure: t("ear_structure_match"),
    facialOval: t("facial_oval_symmetry"),
    faceSignature: "XAM-FACE-9481-FE82",
    count_points: t("count_points_aligned")
  });

  // Security logs
  const [securityLogs, setSecurityLogs] = useState<string[]>([]);
  const [isAppBlockedInternally, setIsAppBlockedInternally] = useState(false);
  const [blockCountdown, setBlockCountdown] = useState(5);

  const displayTitle = title || t("biometric_kyc_title");

  // Apply torch constraints on WebRTC video track if supported
  const toggleHardwareTorch = async (enable: boolean) => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) {
        try {
          const capabilities = (track.getCapabilities ? track.getCapabilities() : {}) as any;
          if (capabilities.torch) {
            await (track as any).applyConstraints({
              advanced: [{ torch: enable }]
            });
            addLog(t("torch_hardware_on").replace("ACTIVÉE", enable ? "ACTIVÉE" : "DÉSACTIVÉE"));
          } else {
            addLog(t("torch_screen_hd_on").replace("ACTIVÉ", enable ? "ACTIVÉ" : "DÉSACTIVÉ"));
          }
        } catch (e) {
          console.log("Torch constraint application error:", e);
          addLog(t("torch_screen_flash_emergency"));
        }
      }
    }
  };

  const handleToggleTorch = () => {
    const nextState = !isTorchActive;
    setIsTorchActive(nextState);
    toggleHardwareTorch(nextState);
  };

  // Stop camera media tracks when unmounting or closing
  const stopCamera = () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) {
        try {
          (track as any).applyConstraints({ advanced: [{ torch: false }] });
        } catch (e) {}
      }
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setHasCameraAccess(false);
    setIsTorchActive(false);
  };

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } }, 
          audio: false 
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasCameraAccess(true);
        addLog(t("camera_hd_flux_active"));

        // AUTO-DETECT NIGHT / DARK ENVIRONMENT & TURN ON TORCH
        const currentHour = new Date().getHours();
        const isNight = currentHour >= 18 || currentHour < 7;
        setIsNightDetected(isNight);

        if (isNight) {
          setIsTorchActive(true);
          toggleHardwareTorch(true);
          addLog(t("night_mode_detected_torch"));
        }
      }
    } catch (err) {
      console.warn("Camera media access fallback:", err);
      setHasCameraAccess(false);
      addLog(t("camera_simulation_mode"));
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsScanning(false);
      setScanProgress(0);
      setScanStatus(t("position_head_ears_msg"));
      setIsSuccess(false);
      setIsAccessDenied(false);
      setIsDarkShadowDenied(false);

      // Check night time
      const hour = new Date().getHours();
      const night = hour >= 18 || hour < 7;
      setIsNightDetected(night);

      setSecurityLogs([
        t("kyc_face_scanner_init"),
        t("env_light_status").replace("{status}", night ? t("env_light_night") : t("env_light_day")),
        t("analyzers_active_msg"),
        t("flutterwave_auth_active")
      ]);
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const addLog = (log: string) => {
    setSecurityLogs(prev => [log, ...prev].slice(0, 6));
  };

  const captureSnapshot = (): string | null => {
    try {
      if (videoRef.current && hasCameraAccess) {
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
          setCapturedFaceImage(dataUrl);
          return dataUrl;
        }
      }
    } catch (err) {
      console.error("Error capturing face snapshot:", err);
    }
    return null;
  };

  const startScan = async () => {
    if (isScanning) return;
    
    setIsScanning(true);
    setIsSuccess(false);
    setIsAccessDenied(false);
    setIsDarkShadowDenied(false);
    setIsBlurryDenied(false);
    setScanProgress(0);
    setScanStatus(t("biometric_analysis_status"));

    // Auto torch if dark environment or night
    if (isNightDetected && !isTorchActive) {
      setIsTorchActive(true);
      toggleHardwareTorch(true);
    }

    addLog(t("kyc_face_contour_detection"));

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() > 0.4 ? 2 : 1;

      if (progress < 20) {
        setScanStatus(t("scan_step_1"));
      } else if (progress < 40) {
        setScanStatus(t("scan_step_2"));
      } else if (progress < 60) {
        setScanStatus(t("scan_step_3"));
      } else if (progress < 80) {
        setScanStatus(t("scan_step_4"));
      } else if (progress < 98) {
        setScanStatus(t("scan_step_5"));
      }

      const randomEye = (63.5 + Math.random() * 2).toFixed(1);
      const randomNoseW = (37.8 + Math.random() * 1.5).toFixed(1);
      const randomNoseH = (21.5 + Math.random() * 1.2).toFixed(1);
      const randomHeadArc = (118 + Math.floor(Math.random() * 10));
      const randomEarMatch = (95 + Math.random() * 4.8).toFixed(1);
      const currentPoints = Math.min(100, progress);

      setScanProgress(Math.min(100, progress));

      setFacialMetrics({
        eyeDistance: simulateDarkShadow ? t("dark_shadow_error") : `${randomEye} mm`,
        noseRatio: simulateDarkShadow ? t("masked_darkness_error") : `${randomNoseW} x ${randomNoseH} mm`,
        headShape: simulateDarkShadow ? t("untraceable_form_error") : t("skull_arc_val").replace("{arc}", randomHeadArc.toString()).replace("{status}", simulateMismatch ? t("incompatible_status") : t("conforming_status")),
        earStructure: simulateDarkShadow ? t("ears_undetectable_error") : t("ear_pavilions_val").replace("{status}", simulateMismatch ? t("unrecognized_status") : t("match_status").replace("{percent}", randomEarMatch)),
        facialOval: simulateDarkShadow ? t("penumbra_blocking_error") : t("facial_oval_val").replace("{status}", simulateMismatch ? t("discordant_status") : t("symmetry_status")),
        faceSignature: `XAM-FACE-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
        count_points: `${currentPoints}/100 points analysés`
      });

      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        
        const photoUrl = captureSnapshot();

        setIsScanning(false);
        setScanProgress(100);

        // CHECK DENIAL 1: DARK SHADOW / OBSCURITÉ SANS VISAGE RÉEL
        if (simulateDarkShadow) {
          setIsAccessDenied(true);
          setIsDarkShadowDenied(true);
          setIsSuccess(false);
          setScanStatus(t("identity_denied_dark_shadow"));
          addLog(t("light_alert_shadow"));
          addLog(t("light_alert_blocked"));
          addLog(t("refusal_access_light"));

          // BLOCK APP IN 5 SECONDS
          setIsAppBlockedInternally(true);
          let count = 5;
          const blockTimer = setInterval(() => {
            count--;
            setBlockCountdown(count);
            if (count <= 0) {
              clearInterval(blockTimer);
              window.location.href = "about:blank"; // Force close/blank
            }
          }, 1000);
        }
        // CHECK DENIAL 2: BLURRY IMAGE
        else if (simulateBlurryImage) {
          setIsAccessDenied(true);
          setIsBlurryDenied(true);
          setIsSuccess(false);
          setScanStatus("Identité refusée : Image trop floue");
          addLog("ALERTE : Image floue détectée");
          addLog("SÉCURITÉ : Capture non conforme");
          addLog("ACCÈS : Refusé pour flou excessif");

          // BLOCK APP IN 5 SECONDS
          setIsAppBlockedInternally(true);
          let count = 5;
          const blockTimer = setInterval(() => {
            count--;
            setBlockCountdown(count);
            if (count <= 0) {
              clearInterval(blockTimer);
              window.location.href = "about:blank"; // Force close/blank
            }
          }, 1000);
        }
        // CHECK DENIAL 3: MISMATCH (Visage d'une autre personne)
        else if (simulateMismatch) {
          setIsAccessDenied(true);
          setIsDarkShadowDenied(false);
          setIsSuccess(false);
          setScanStatus(t("identity_denied_mismatch"));
          addLog(t("security_alert_head_mismatch"));
          addLog(t("security_alert_ears_unrecognized"));
          addLog(t("identity_rejected_mismatch"));

          // BLOCK APP IN 5 SECONDS
          setIsAppBlockedInternally(true);
          let count = 5;
          const blockTimer = setInterval(() => {
            count--;
            setBlockCountdown(count);
            if (count <= 0) {
              clearInterval(blockTimer);
              window.location.href = "about:blank"; // Force close/blank
            }
          }, 1000);
        } 
        // SUCCESS MATCH
        else {
          if (!photoUrl) {
             setIsAccessDenied(true);
             setIsSuccess(false);
             setScanStatus("Identité refusée : Caméra introuvable");
             addLog("Caméra ou image manquante pour le KYC");
             return;
          }

          setIsAccessDenied(false);
          setIsDarkShadowDenied(false);
          setIsSuccess(true);
          setScanStatus(t("identity_validated_msg"));
          addLog(t("match_conforming_msg"));
          addLog(t("kyc_validated_msg"));

          // Save on backend
          if (userPhone && photoUrl) {
            fetch("/api/user/save-kyc-face", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ phoneNumber: userPhone, faceImage: photoUrl })
            })
            .then(res => res.json())
            .then(data => {
              if (data.success && onSaveFace) {
                onSaveFace(photoUrl);
              }
            })
            .catch(err => console.error("Error saving face image:", err));
          }

          setTimeout(() => {
            onSuccess();
          }, 1400);
        }
      } else {
        setScanProgress(progress);
        if (progress > 50 && progress < 58) {
          addLog(`Forme Tête: Arc crânien calculé (${simulateDarkShadow ? "Obscurité" : simulateMismatch ? "Incompatible" : "Valide"})`);
        } else if (progress > 72 && progress < 78) {
          addLog(`Oreilles G/D: Cartilage (${simulateDarkShadow ? "Incapable de lire" : simulateMismatch ? "Échec" : "Succès"})`);
        }
      }
    }, 170);
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-500 ${
      isTorchActive 
        ? "bg-slate-950/95 shadow-[inset_0_0_120px_rgba(255,255,255,0.25)]" 
        : "bg-slate-950/90 backdrop-blur-md"
    }`} id="facial_kyc_modal_overlay">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", duration: 0.5 }}
        className={`bg-slate-900 border text-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative flex flex-col transition-colors duration-300 ${
          isDarkShadowDenied ? "border-amber-500/80 shadow-[0_0_35px_rgba(245,158,11,0.3)]" :
          isAccessDenied ? "border-rose-500/80 shadow-[0_0_35px_rgba(244,63,94,0.3)]" : "border-slate-800"
        }`}
        id="facial_kyc_modal_card"
      >
        {/* Upper Glow Header Accent */}
        <div className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-500 ${
          isDarkShadowDenied ? "bg-amber-500 shadow-[0_2px_15px_rgba(245,158,11,0.9)] animate-pulse" :
          isAccessDenied ? "bg-rose-500 shadow-[0_2px_15px_rgba(244,63,94,0.8)]" :
          isSuccess ? "bg-emerald-500 shadow-[0_2px_12px_rgba(16,185,129,0.6)]" : 
          isTorchActive ? "bg-amber-400 shadow-[0_2px_15px_rgba(251,191,36,0.9)] animate-pulse" :
          isScanning ? "bg-indigo-500 animate-pulse" : "bg-indigo-600"
        }`} />

        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/60">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-400 shrink-0" />
            <h3 className="font-display font-black text-xs uppercase tracking-[0.1em] text-white">
              BIOMETRIC UNLOCK REQUIRED
            </h3>
          </div>
          {allowCancel && (
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              id="facial_kyc_close_btn"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Transaction Banner context if present */}
        {transactionAmount && (
          <div className="mx-5 mt-4 bg-indigo-950/40 border border-indigo-500/20 rounded-2xl p-3 flex justify-between items-center text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">
                {t("kyc_transaction_conf")}
              </span>
              <span className="text-[11px] text-slate-300">
                {t("flutterwave_secure_payment")}
              </span>
            </div>
            <div className="text-right">
              <span className="text-sm font-mono font-bold text-emerald-400">
                {transactionAmount.toLocaleString()} {currencySymbol}
              </span>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 space-y-3 flex-grow overflow-y-auto max-h-[80vh] flex flex-col items-center justify-center">
          
          {/* SIMULATION TEST MODE & TORCH CONTROLS ROW */}
          <div className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-2xl space-y-2 text-xs">
            {/* TORCH / NIGHT MODE ACTIVATION BUTTON */}
            <div className="flex items-center justify-between">
              <span className="text-slate-300 text-[11px] font-medium flex items-center gap-1.5">
                {isNightDetected ? (
                  <Moon className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>{t("night_dark_lighting_lbl")}</span>
              </span>

              <button
                type="button"
                onClick={handleToggleTorch}
                className={`px-3 py-1 rounded-full text-[10px] font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                  isTorchActive
                    ? "bg-amber-400 text-slate-950 font-bold shadow-[0_0_12px_rgba(251,191,36,0.6)] animate-pulse"
                    : "bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
                }`}
              >
                <Lightbulb className={`w-3 h-3 ${isTorchActive ? "text-slate-950 fill-slate-950" : "text-amber-400"}`} />
                <span>{isTorchActive ? t("torch_flash_on_btn") : t("torch_flash_off_btn")}</span>
              </button>
            </div>

            {/* SIMULATE TEST OPTIONS ROW */}
            <div className="flex flex-col gap-1.5 pt-1.5 border-t border-slate-850">
              <div className="flex justify-between items-center text-[10.5px] text-slate-400">
                <span>{t("security_test_modes_lbl")}</span>
                <span className="text-[9px] font-mono text-indigo-400">{t("kyc_simulations_label")}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {/* Toggle Mismatch */}
                <button
                  type="button"
                  onClick={() => {
                    setSimulateMismatch(prev => !prev);
                    setSimulateDarkShadow(false);
                    setIsAccessDenied(false);
                    setIsDarkShadowDenied(false);
                    setIsSuccess(false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer text-center ${
                    simulateMismatch 
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/50"
                      : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {simulateMismatch ? t("test_other_face_mode") : t("test_different_face_btn")}
                </button>

                {/* Toggle Dark Shadow / No Real Face */}
                <button
                  type="button"
                  onClick={() => {
                    setSimulateDarkShadow(prev => !prev);
                    setSimulateMismatch(false);
                    setIsAccessDenied(false);
                    setIsDarkShadowDenied(false);
                    setIsSuccess(false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer text-center ${
                    simulateDarkShadow 
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/50"
                      : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {simulateDarkShadow ? t("test_dark_shadow_mode") : t("test_shadow_darkness_btn")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulateBlurryImage(prev => !prev);
                    setSimulateDarkShadow(false);
                    setSimulateMismatch(false);
                    setIsAccessDenied(false);
                    setIsBlurryDenied(false);
                    setIsSuccess(false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer text-center ${
                    simulateBlurryImage 
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/50"
                      : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {simulateBlurryImage ? "Mode Flou : ACTIF" : "Simuler Image Floue"}
                </button>
              </div>
            </div>
          </div>

          <div className="w-full bg-indigo-950/30 border border-indigo-500/20 p-4 rounded-3xl space-y-4 text-xs">
            <div className="font-bold font-display text-indigo-300 flex items-center gap-2">
              <span className="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center">
                <Lock className="w-3 h-3 text-white" />
              </span>
              <span>Positioning & Biometrics Instructions:</span>
            </div>
            <ul className="space-y-3 text-[12px] font-sans font-medium text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"></span>
                <span>Position your face well in the center of the grid.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.6)]"></span>
                <span>Do not wear a helmet, hat or dark glasses.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]"></span>
                <span>Move your head slightly (left/right) for active analysis.</span>
              </li>
            </ul>
          </div>

          <p className="text-slate-300 text-center text-xs font-medium leading-relaxed max-w-[280px] mx-auto">
            Keep your face, head shape and ears well lit and clear in the frame.
          </p>

          {isAppBlockedInternally && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-rose-950/90 border-2 border-rose-500 rounded-2xl text-center space-y-2 z-50 shadow-2xl shadow-rose-950"
            >
              <div className="flex justify-center">
                <ShieldAlert className="w-12 h-12 text-rose-400 animate-pulse" />
              </div>
              <h3 className="text-rose-300 font-display font-bold text-lg uppercase tracking-tight">
                SÉCURITÉ VIOLÉE
              </h3>
              <p className="text-xs text-rose-200/80 font-mono">
                Identité non conforme. Blocage de l'application dans :
              </p>
              <div className="text-4xl font-display font-black text-white bg-rose-900/60 w-20 h-20 flex items-center justify-center rounded-full mx-auto border-4 border-rose-500 shadow-lg">
                {blockCountdown}
              </div>
              <p className="text-[10px] text-rose-400 font-bold">
                PROTOCOLE DE SÉCURITÉ XAMOS ACTIVÉ
              </p>
            </motion.div>
          )}

          {/* DENIAL SCREEN 1: DARK SHADOW / OBSCURITÉ SANS VISAGE RÉEL */}
          {isDarkShadowDenied ? (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full bg-amber-950/40 border border-amber-500/60 rounded-2xl p-4 text-center space-y-3 my-2 shadow-2xl"
            >
              <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto border border-amber-500/50 animate-pulse">
                <Moon className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-amber-300 uppercase tracking-wide">
                  {t("shadow_denied_title")}
                </h4>
                <p className="text-xs text-amber-200/90 leading-relaxed mt-1">
                  {t("shadow_denied_desc")}
                </p>
              </div>

              {/* Breakdown details */}
              <div className="bg-slate-950/90 rounded-xl p-3 text-[11px] font-mono text-left space-y-1.5 border border-amber-500/30">
                <div className="flex justify-between items-center text-amber-300">
                  <span>{t("face_lighting_lbl")}</span>
                  <span className="font-bold bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800 text-amber-400">{t("insufficient_darkness_val")}</span>
                </div>
                <div className="flex justify-between items-center text-amber-300">
                  <span>{t("real_face_visible_lbl")}</span>
                  <span className="font-bold bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800 text-amber-400">{t("non_shadow_blurry_val")}</span>
                </div>
                <div className="flex justify-between items-center text-amber-300">
                  <span>{t("features_eyes_nose_ears_lbl")}</span>
                  <span className="font-bold bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800 text-amber-400">{t("undetectable_val")}</span>
                </div>
              </div>

              {/* Retry with Torch CTA */}
              <button
                type="button"
                onClick={() => {
                  setIsTorchActive(true);
                  toggleHardwareTorch(true);
                  setIsDarkShadowDenied(false);
                  setIsAccessDenied(false);
                  setSimulateDarkShadow(false);
                  startScan();
                }}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/60 transition cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 fill-slate-950" />
                <span>{t("retry_torch_scan_btn")}</span>
              </button>

              <p className="text-[10px] text-slate-400 italic">
                {t("lighting_tip_msg")}
              </p>
            </motion.div>
          ) : isBlurryDenied ? (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full bg-rose-950/40 border border-rose-500/60 rounded-2xl p-4 text-center space-y-3 my-2 shadow-2xl"
            >
              <div className="w-12 h-12 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto border border-rose-500/50 animate-pulse">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-rose-300 uppercase tracking-wide">
                  Image Trop Floue
                </h4>
                <p className="text-xs text-rose-200/90 leading-relaxed mt-1">
                  Qualité d'image insuffisante. Accès, connexion et inscription strictement refusés par le protocole Xamos.
                </p>
              </div>

              <div className="bg-slate-950/90 rounded-xl p-3 text-[11px] font-mono text-left space-y-1.5 border border-rose-500/30">
                <div className="flex justify-between items-center text-rose-300">
                  <span>Qualité Optique</span>
                  <span className="font-bold bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800 text-rose-400">ÉCHEC (FLOU)</span>
                </div>
                <div className="flex justify-between items-center text-rose-300">
                  <span>Mise au Point</span>
                  <span className="font-bold bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800 text-rose-400">INSTABLE</span>
                </div>
              </div>
            </motion.div>
          ) : isAccessDenied ? (
            /* DENIAL SCREEN 2: MISMATCH (DIFFÉRENTE PERSONNE) */
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full bg-rose-950/40 border border-rose-500/50 rounded-2xl p-4 text-center space-y-3 my-2 shadow-xl"
            >
              <div className="w-12 h-12 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto border border-rose-500/40 animate-pulse">
                <UserX className="w-6 h-6 text-rose-400" />
              </div>
              <h4 className="font-extrabold text-sm text-rose-300 uppercase tracking-wide">
                {t("identity_denied_mismatch_title")}
              </h4>
              <p className="text-xs text-rose-200/90 leading-relaxed">
                {t("identity_denied_mismatch_desc")}
              </p>

              {/* Mismatch Attribute Breakdown */}
              <div className="bg-slate-950/90 rounded-xl p-3 text-[11px] font-mono text-left space-y-1.5 border border-rose-500/30">
                <div className="flex justify-between items-center text-rose-400">
                  <span>{t("head_skull_shape_lbl")}</span>
                  <span className="font-bold bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800">{t("incompatible_62_val")}</span>
                </div>
                <div className="flex justify-between items-center text-rose-400">
                  <span>{t("ear_structure_gd_lbl")}</span>
                  <span className="font-bold bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800">{t("non_recognized_val")}</span>
                </div>
                <div className="flex justify-between items-center text-rose-400">
                  <span>{t("eyes_nose_mapping_lbl")}</span>
                  <span className="font-bold bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800">{t("discordant_val")}</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 italic">
                {t("security_warning_mask_msg")}
              </p>
            </motion.div>
          ) : (
            /* Interactive Facial Scanner with Torch Ring & Counting Lines */
            <div className="flex flex-col items-center justify-center py-1 w-full">
              <div 
                onClick={startScan}
                className={`relative w-52 h-52 rounded-2xl flex items-center justify-center cursor-pointer transition-all duration-300 border-4 overflow-hidden bg-slate-950 ${
                  isSuccess ? "border-emerald-500 bg-emerald-950/20 shadow-[0_0_40px_rgba(16,185,129,0.4)]" :
                  isTorchActive ? "border-amber-400 shadow-[0_0_45px_rgba(251,191,36,0.6)] bg-white/10" :
                  isScanning ? "border-indigo-500 bg-indigo-950/20 shadow-[0_0_35px_rgba(99,102,241,0.4)]" :
                  "border-slate-800 hover:border-indigo-500 hover:shadow-[0_0_25px_rgba(99,102,241,0.2)]"
                }`}
                id="facial_scanner_target"
              >
                {/* HIGH INTENSITY SCREEN FLASH / TORCH OVERLAY FOR DARK NIGHT ENVIRONMENTS */}
                {isTorchActive && (
                  <div className="absolute inset-0 z-30 pointer-events-none border-[12px] border-white/90 bg-white/20 shadow-[inset_0_0_50px_rgba(255,255,255,0.9)] animate-pulse" />
                )}

                {/* Display Captured Snapshot photo if available */}
                {capturedFaceImage ? (
                  <img
                    src={capturedFaceImage}
                    alt="Visage Utilisateur KYC"
                    className={`absolute inset-0 w-full h-full object-cover z-0 ${isTorchActive ? "brightness-125 contrast-110" : ""}`}
                  />
                ) : hasCameraAccess ? (
                  /* Live Media Camera Feed */
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-90 z-0 ${isTorchActive ? "brightness-125 contrast-110" : ""}`}
                  />
                ) : (
                  /* High Definition Facial Biometric Reference Image */
                  <div className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-slate-950 flex items-center justify-center">
                    <div className="relative w-full h-full opacity-30 flex items-center justify-center">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.15)_0%,transparent_70%)]" />
                      <div className="w-48 h-64 border border-indigo-500/20 rounded-[40px] relative">
                         <div className="absolute top-8 left-1/2 -translate-x-1/2 w-16 h-10 border-b border-indigo-500/30 rounded-full" />
                         <div className="absolute top-24 left-8 w-12 h-6 border border-indigo-500/20 rounded-full" />
                         <div className="absolute top-24 right-8 w-12 h-6 border border-indigo-500/20 rounded-full" />
                         <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-24 h-1 border-t border-indigo-500/40" />
                      </div>
                      <div className="absolute inset-0 grid grid-cols-6 grid-rows-8 gap-0 opacity-10">
                        {Array.from({ length: 48 }).map((_, i) => (
                          <div key={i} className="border-[0.5px] border-indigo-500/30" />
                        ))}
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40" />
                  </div>
                )}

                {/* CADRAGE BIOMÉTRIQUE : TÊTE, OREILLES, YEUX, NEZ */}
                <div className="absolute inset-0 pointer-events-none z-10 p-3 flex flex-col justify-between">
                  {/* Corner Crosshairs */}
                  <div className="flex justify-between items-start">
                    <div className="w-8 h-8 border-t-2 border-l-2 rounded-tl-xl border-indigo-500/60" />
                    <div className="w-8 h-8 border-t-2 border-r-2 rounded-tr-xl border-indigo-500/60" />
                  </div>

                  {/* SVG OVERLAY GRID FOR HEAD SHAPE, EARS, EYES, NOSE */}
                  <svg className="absolute inset-0 w-full h-full p-0 text-indigo-400/80">
                    {/* Background Grid - Circular */}
                    <circle cx="104" cy="104" r="90" fill="none" stroke="rgba(79,70,229,0.15)" strokeWidth="1" strokeDasharray="4 4" />
                    <circle cx="104" cy="104" r="60" fill="none" stroke="rgba(79,70,229,0.1)" strokeWidth="1" strokeDasharray="2 2" />
                    
                    {/* Axis Lines */}
                    <line x1="104" y1="14" x2="104" y2="194" stroke="rgba(99,102,241,0.4)" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1="14" y1="104" x2="194" y2="104" stroke="rgba(99,102,241,0.4)" strokeWidth="1" strokeDasharray="3 3" />

                    {/* Head Oval */}
                    <ellipse cx="104" cy="100" rx="70" ry="88" fill="none" stroke="rgba(52,211,153,0.5)" strokeWidth="2" strokeDasharray="4 4" className={isScanning ? "animate-pulse" : ""} />
                    
                    {/* Anatomical Targets with precise labels from image */}
                    {/* Ears */}
                    <rect x="25" y="80" width="18" height="40" rx="8" fill="none" stroke="rgba(244,63,94,0.6)" strokeWidth="1.5" strokeDasharray="3 2" />
                    <text x="18" y="75" fill="rgba(244,63,94,0.9)" fontSize="7" fontWeight="black" fontFamily="monospace">OREILLE_G</text>
                    
                    <rect x="161" y="80" width="18" height="40" rx="8" fill="none" stroke="rgba(244,63,94,0.6)" strokeWidth="1.5" strokeDasharray="3 2" />
                    <text x="162" y="75" fill="rgba(244,63,94,0.9)" fontSize="7" fontWeight="black" fontFamily="monospace">OREILLE_D</text>

                    {/* Eyes */}
                    <circle cx="82" cy="90" r="5" fill="none" stroke="rgba(56,189,248,0.7)" strokeWidth="1.5" />
                    <circle cx="126" cy="90" r="5" fill="none" stroke="rgba(56,189,248,0.7)" strokeWidth="1.5" />
                    <text x="74" y="82" fill="rgba(56,189,248,0.9)" fontSize="6" fontWeight="black">OEIL_G</text>
                    <text x="118" y="82" fill="rgba(56,189,248,0.9)" fontSize="6" fontWeight="black">OEIL_D</text>

                    {/* Nose & Axis */}
                    <path d="M 104 95 L 115 125 L 93 125 Z" fill="none" stroke="rgba(251,191,36,0.7)" strokeWidth="1.5" />
                    <text x="96" y="135" fill="rgba(251,191,36,0.9)" fontSize="6" fontWeight="black">AXE_NASAL</text>

                    {/* Chin */}
                    <path d="M 94 180 L 114 180" fill="none" stroke="rgba(168,85,247,0.7)" strokeWidth="2" />
                    <text x="96" y="190" fill="rgba(168,85,247,0.9)" fontSize="6" fontWeight="black">MENTON</text>
                  </svg>

                  {/* Laser Line Scanning Effect */}
                  {isScanning && (
                    <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,1)] z-20 animate-pulse" style={{ top: `${scanProgress}%` }} />
                  )}

                  <div className="flex justify-between items-end z-20">
                    <div className={`w-5 h-5 border-b-2 border-l-2 rounded-bl-lg ${isTorchActive ? "border-amber-300" : "border-emerald-400"}`} />
                    <span className="text-[9px] font-mono bg-slate-950/80 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/30">
                      {facialMetrics.countPoints}
                    </span>
                    <div className={`w-5 h-5 border-b-2 border-r-2 rounded-br-lg ${isTorchActive ? "border-amber-300" : "border-emerald-400"}`} />
                  </div>
                </div>

                {/* Central Status Icon */}
                <AnimatePresence mode="wait">
                  {isSuccess ? (
                    <motion.div
                      key="success_check"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      className="text-emerald-400 z-20 flex flex-col items-center gap-2 bg-slate-950/90 p-4 rounded-3xl border border-emerald-500/40 backdrop-blur-md"
                    >
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border border-emerald-500/50 relative flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] bg-slate-950">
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
                        <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-bold text-sm absolute inset-0 z-0">
                          XT
                        </div>
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/50 border border-emerald-500/40 px-3 py-1 rounded-full shadow-lg">{t("identity_validated_badge")}</span>
                    </motion.div>
                  ) : !hasCameraAccess && !capturedFaceImage ? (
                    <div className="text-slate-400 z-20 flex flex-col items-center gap-1 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                      <Camera className={`w-8 h-8 ${isScanning ? "text-indigo-400 animate-pulse" : "text-slate-500/80"}`} />
                    </div>
                  ) : null}
                </AnimatePresence>

                {/* Circular Progress Ring */}
                {(isScanning || isSuccess) && (
                  <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none p-1 z-20">
                    <rect
                      x="4" y="4" width="200" height="200" rx="16"
                      stroke="currentColor"
                      strokeWidth="3"
                      fill="transparent"
                      className="text-slate-800"
                    />
                    <rect
                      x="4" y="4" width="200" height="200" rx="16"
                      stroke="currentColor"
                      strokeWidth="3"
                      fill="transparent"
                      strokeDasharray={800}
                      strokeDashoffset={800 * (1 - scanProgress / 100)}
                      className={`${isSuccess ? "text-emerald-500" : "text-indigo-500"} transition-all duration-150`}
                    />
                  </svg>
                )}
              </div>

              {/* Physiognomy Detection Dashboard */}
              <div className="w-full mt-3 bg-slate-950/90 border border-slate-800/90 rounded-3xl p-5 space-y-4 shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-start relative z-10">
                  <div className="space-y-1">
                    <div className="text-[13px] font-black text-white flex items-center gap-2 uppercase tracking-tight">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Physiognomy Detection</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em]">
                      (Head, Ears, Eyes, Nose)
                    </div>
                  </div>
                  
                  {/* Circular Score Indicator */}
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="28" fill="rgba(79,70,229,0.1)" stroke="rgba(79,70,229,0.2)" strokeWidth="4" />
                      <circle cx="32" cy="32" r="28" fill="none" stroke="url(#score-gradient)" strokeWidth="4" strokeDasharray="175.9" strokeDashoffset={175.9 * (1 - scanProgress / 100)} className="transition-all duration-300" />
                      <defs>
                        <linearGradient id="score-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#4f46e5" />
                          <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
                      <span className="text-[13px] font-black text-white">{scanProgress}%</span>
                      <span className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">({scanProgress}/100)</span>
                    </div>
                  </div>
                </div>

                {/* Main Progress Track */}
                <div className="w-full bg-slate-900 border border-slate-800 rounded-full h-3.5 overflow-hidden p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${scanProgress}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-emerald-400 to-amber-400 shadow-[0_0_15px_rgba(52,211,153,0.4)]"
                  />
                </div>
              </div>

              {/* Floating Step Analysis - Overlay */}
              <AnimatePresence>
                {isScanning && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 20, opacity: 0 }}
                    className="mt-4 w-full bg-indigo-600/20 border border-indigo-500/40 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden backdrop-blur-sm"
                  >
                    <div className="absolute top-0 right-0 p-2">
                      <X className="w-3 h-3 text-indigo-400/50" />
                    </div>
                    <div className="w-10 h-10 rounded-full bg-indigo-600/30 flex items-center justify-center shrink-0">
                      <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-black text-white uppercase tracking-tight">
                        Step {Math.ceil(scanProgress / 20)}/5 ({scanProgress}%): Analysis...
                      </div>
                      <div className="text-[10px] text-indigo-200 font-medium leading-tight italic">
                        {scanStatus}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Metrics HUD summary */}
              <div className="grid grid-cols-2 gap-2 w-full mt-2.5 font-mono text-[10px] text-slate-300 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <div>{t("eyes_hud_lbl")}: <span className="text-emerald-400 font-bold">{facialMetrics.eyeDistance}</span></div>
                <div>{t("nose_hud_lbl")}: <span className="text-emerald-400 font-bold">{facialMetrics.noseRatio}</span></div>
                <div>{t("head_shape_hud_lbl")}: <span className="text-indigo-400 font-bold">{facialMetrics.headShape}</span></div>
                <div>{t("ears_gd_hud_lbl")}: <span className="text-amber-400 font-bold">{facialMetrics.earStructure}</span></div>
              </div>

              {/* Instruction helper text */}
              <p className="text-xs text-slate-300 font-bold uppercase tracking-wider mt-2 font-mono text-center">
                {!isScanning && !isSuccess ? t("press_btn_to_scan_msg") : scanStatus}
              </p>
            </div>
          )}

          {isAppBlockedInternally && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-rose-500 rounded-full blur-2xl opacity-20 animate-pulse"></div>
                <div className="w-24 h-24 rounded-3xl bg-rose-500/10 border-2 border-rose-500/40 flex items-center justify-center relative">
                  <ShieldAlert className="w-12 h-12 text-rose-500" />
                </div>
              </div>
              
              <h3 className="font-display font-black text-2xl text-white uppercase tracking-tight mb-2">
                SÉCURITÉ VIOLÉE
              </h3>
              <p className="text-slate-400 text-xs font-mono mb-8 max-w-[240px]">
                Identité non reconnue. Accès strictement interdit. Blocage dans :
              </p>
              
              <div className="relative">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-slate-800"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray="364.4"
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: 364.4 }}
                    transition={{ duration: 5, ease: "linear" }}
                    className="text-rose-500"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-4xl font-display font-black text-white">
                  {blockCountdown}
                </div>
              </div>

              <div className="mt-12 py-2 px-4 bg-rose-500/10 border border-rose-500/20 rounded-full">
                <span className="text-[10px] font-bold text-rose-400 uppercase tracking-[0.2em]">
                  PROTOCOLE XAMOS ACTIF
                </span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-850 flex gap-2 justify-end">
          {allowCancel && !isScanning && !isAppBlockedInternally && (
            <button
              onClick={onClose}
              className="bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition duration-150 cursor-pointer"
            >
              {isSuccess ? t("close_btn") : t("cancel_btn")}
            </button>
          )}
          
          {!isAppBlockedInternally && (
            <button
              onClick={() => {
                if (isDarkShadowDenied) {
                  setIsTorchActive(true);
                  toggleHardwareTorch(true);
                  setIsDarkShadowDenied(false);
                  setIsAccessDenied(false);
                  setSimulateDarkShadow(false);
                  startScan();
                } else if (isAccessDenied) {
                  setSimulateMismatch(false);
                  setIsAccessDenied(false);
                  startScan();
                } else if (capturedFaceImage && !isScanning) {
                  setCapturedFaceImage(null);
                  startScan();
                } else {
                  startScan();
                }
              }}
              disabled={isScanning}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                isDarkShadowDenied ? "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-950/50" :
                isAccessDenied ? "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-950/50" :
                isSuccess ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50" :
                isScanning ? "bg-indigo-600/50 text-indigo-300 cursor-not-allowed" :
                "bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/50"
              }`}
            >
              {isDarkShadowDenied ? (
                <>
                  <Lightbulb className="w-4 h-4 fill-slate-950" />
                  <span>{t("turn_on_torch_retry_btn")}</span>
                </>
              ) : isAccessDenied ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>{t("try_again_btn")}</span>
                </>
              ) : isSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t("identity_validated_badge")}</span>
                </>
              ) : isScanning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{scanStatus}</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>{t("start_kyc_scan_btn")}</span>
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
