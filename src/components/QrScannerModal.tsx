import React, { useState, useEffect, useRef } from "react";
import { X, QrCode, Camera, Check, RefreshCw, AlertCircle, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (code: string) => void;
}

export default function QrScannerModal({
  isOpen,
  onClose,
  onScanSuccess
}: QrScannerModalProps) {
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [cameraAccess, setCameraAccess] = useState<boolean>(false);
  const [manualCodeInput, setManualCodeInput] = useState<string>("");
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    stopCamera();
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraAccess(true);
      }
    } catch (err) {
      console.warn("Camera access fallback:", err);
      setCameraAccess(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsScanning(true);
      setScannedResult(null);
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const handleSimulateScan = (codeToUse?: string) => {
    const code = codeToUse || manualCodeInput.trim() || "275X2026XAMOS";
    setScannedResult(code);
    setIsScanning(false);
    setTimeout(() => {
      onScanSuccess(code);
      onClose();
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full relative overflow-hidden shadow-2xl text-slate-100"
          id="qr_scanner_modal"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-white">Scanner QR Code Parrain</h3>
                <p className="text-[10px] text-slate-400">Pointez la caméra vers le code QR externe</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Camera Viewfinder */}
          <div className="py-5 flex flex-col items-center">
            <div className="relative w-56 h-56 rounded-2xl overflow-hidden border-2 border-indigo-500/60 bg-slate-950 shadow-inner flex items-center justify-center">
              {/* Video Stream */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Scanning Reticle Overlay */}
              <div className="absolute inset-0 border-[24px] border-black/40 pointer-events-none" />

              {/* Corner brackets */}
              <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-indigo-400 rounded-tl-sm pointer-events-none" />
              <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-indigo-400 rounded-tr-sm pointer-events-none" />
              <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-indigo-400 rounded-bl-sm pointer-events-none" />
              <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-indigo-400 rounded-br-sm pointer-events-none" />

              {/* Laser Scanning Bar */}
              {isScanning && (
                <div className="absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,1)] animate-pulse pointer-events-none top-1/2" />
              )}

              {/* Success badge */}
              {scannedResult && (
                <div className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center p-4 text-center z-20">
                  <Check className="w-12 h-12 text-emerald-400 mb-2 animate-bounce" />
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Code Détecté !</span>
                  <span className="text-sm font-mono font-bold text-white mt-1 bg-emerald-900/60 px-3 py-1 rounded-lg border border-emerald-500/40">
                    {scannedResult}
                  </span>
                </div>
              )}
            </div>

            {/* Default QR Sample Quick Scan Chips */}
            <div className="w-full mt-4 space-y-2">
              <span className="text-[10px] text-slate-400 uppercase font-mono font-bold block text-center">
                Exemples de Codes QR Détectables
              </span>
              <div className="flex flex-wrap gap-1.5 justify-center">
                {["275X2026XAMOS", "46432026XAMOS", "VIP992026XAMOS"].map((sampleCode) => (
                  <button
                    key={sampleCode}
                    onClick={() => handleSimulateScan(sampleCode)}
                    className="text-[10px] font-mono bg-indigo-950/60 hover:bg-indigo-900 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>{sampleCode}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Manual input fallback */}
            <div className="w-full mt-3 pt-3 border-t border-slate-800 space-y-2">
              <input
                type="text"
                value={manualCodeInput}
                onChange={(e) => setManualCodeInput(e.target.value)}
                placeholder="Ou saissisez le code scanné..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-xs font-mono text-white rounded-xl px-3 py-2 outline-none uppercase"
              />
              <button
                onClick={() => handleSimulateScan()}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer shadow-md"
              >
                Valider & Inscrire Code Parrain
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
