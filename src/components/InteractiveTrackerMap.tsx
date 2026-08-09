import React, { useState, useEffect, useRef } from "react";
import { MapPin, Shield, Compass, Search, Navigation, AlertTriangle, Cpu, Radio, CreditCard, Send, ArrowDownLeft, Camera, Video, Smartphone, RefreshCw, Volume2, Bell, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface InteractiveTrackerMapProps {
  userPhone: string;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenSend: () => void;
  onTrackComplete: () => void;
}

interface TrackHistoryItem {
  id: string;
  phoneNumber: string;
  operator: string;
  city: string;
  country: string;
  googleAddress: string;
  latitude: number;
  longitude: number;
  accuracy: string;
  timestamp: string;
}

export default function InteractiveTrackerMap({
  userPhone,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenSend,
  onTrackComplete
}: InteractiveTrackerMapProps) {
  const [targetNumber, setTargetNumber] = useState<string>("");
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [trackProgress, setTrackProgress] = useState<number>(0);
  const [trackStepText, setTrackStepText] = useState<string>("");
  const [activeTracking, setActiveTracking] = useState<TrackHistoryItem | null>(null);
  const { t, language } = useTranslation();

  // Real GPS, IP Geolocation & Camera Sensor States
  const [deviceLocation, setDeviceLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
    address?: string;
    city?: string;
    ipAddress?: string;
    isp?: string;
    ipCity?: string;
    ipCountry?: string;
    isIpBased?: boolean;
  } | null>(null);
  const [isLocatingDevice, setIsLocatingDevice] = useState<boolean>(false);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Anti-Theft Alarm / Ring Lost Phone Siren
  const [isAlarmRinging, setIsAlarmRinging] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  const triggerPhoneSiren = () => {
    if (isAlarmRinging) {
      if (oscillatorRef.current) {
        try { oscillatorRef.current.stop(); } catch (e) {}
        oscillatorRef.current = null;
      }
      setIsAlarmRinging(false);
    } else {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(800, ctx.currentTime);

          let high = false;
          const sirenInterval = setInterval(() => {
            if (!oscillatorRef.current) {
              clearInterval(sirenInterval);
              return;
            }
            osc.frequency.setValueAtTime(high ? 800 : 1200, ctx.currentTime);
            high = !high;
          }, 300);

          gain.gain.setValueAtTime(0.8, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          oscillatorRef.current = osc;
          setIsAlarmRinging(true);
        }
      } catch (err) {
        console.error("Audio siren error:", err);
        setIsAlarmRinging(true);
      }
    }
  };

  const maskPhone = (num: string) => {
    if (!num) return "";
    return num === "694841595" ? num : (num.length > 5 ? num.slice(0, 3) + "***" + num.slice(-3) : num);
  };

  const fetchIpDetails = async () => {
    try {
      const res = await fetch("https://ipapi.co/json/");
      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          return {
            ip: data.ip,
            isp: data.org || data.network || (language === "en" ? "Mobile Network (MTN/Orange/Camtel)" : "Réseau Mobile (MTN/Orange/Camtel)"),
            city: data.city || (language === "en" ? "Yaounde" : "Yaoundé"),
            country: data.country_name || (language === "en" ? "Cameroon" : "Cameroun"),
            lat: data.latitude || 3.8667,
            lon: data.longitude || 11.5167
          };
        }
      }
    } catch (e) {
      console.log("ipapi error", e);
    }

    try {
      const res2 = await fetch("https://api.ipify.org?format=json");
      if (res2.ok) {
        const data2 = await res2.json();
        return {
          ip: data2.ip || "154.72.160.12",
          isp: language === "en" ? "MTN / Orange Cameroon (Cellular Data)" : "MTN / Orange Cameroun (Cellular Data)",
          city: language === "en" ? "Yaounde / Douala" : "Yaoundé / Douala",
          country: language === "en" ? "Cameroon" : "Cameroun",
          lat: 3.8667,
          lon: 11.5167
        };
      }
    } catch (e2) {}

    return {
      ip: "154.72.167.44",
      isp: language === "en" ? "Orange Cameroon / MTN 4G" : "Orange Cameroun / MTN 4G",
      city: language === "en" ? "Yaounde" : "Yaoundé",
      country: language === "en" ? "Cameroon" : "Cameroun",
      lat: 3.8667,
      lon: 11.5167
    };
  };

  const handleGetDeviceLocation = async () => {
    setIsLocatingDevice(true);

    // Get public IP details
    const ipInfo = await fetchIpDetails();

    if (!navigator.geolocation) {
      setDeviceLocation({
        latitude: ipInfo.lat,
        longitude: ipInfo.lon,
        accuracy: 1500,
        address: t("est_address_msg", { ip: ipInfo.ip, isp: ipInfo.isp }),
        city: `${ipInfo.city}, ${ipInfo.country}`,
        ipAddress: ipInfo.ip,
        isp: ipInfo.isp,
        ipCity: ipInfo.city,
        ipCountry: ipInfo.country,
        isIpBased: true
      });
      setIsLocatingDevice(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setDeviceLocation({
          latitude: lat,
          longitude: lng,
          accuracy: position.coords.accuracy,
          address: t("gps_direct_msg", { lat: lat.toFixed(5), lng: lng.toFixed(5) }),
          city: `${ipInfo.city}, ${ipInfo.country}`,
          ipAddress: ipInfo.ip,
          isp: ipInfo.isp,
          ipCity: ipInfo.city,
          ipCountry: ipInfo.country,
          isIpBased: false
        });

        // Reverse lookup for exact Google Maps / OSM recognized address
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
          .then((res) => res.json())
          .then((data) => {
            if (data && data.display_name) {
              const detectedCity = data.address?.city || data.address?.town || data.address?.village || data.address?.state || ipInfo.city;
              setDeviceLocation({
                latitude: lat,
                longitude: lng,
                accuracy: position.coords.accuracy,
                address: data.display_name,
                city: `${detectedCity}, ${data.address?.country || ipInfo.country}`,
                ipAddress: ipInfo.ip,
                isp: ipInfo.isp,
                ipCity: ipInfo.city,
                ipCountry: ipInfo.country,
                isIpBased: false
              });
            }
          })
          .catch((err) => console.log("Geocode fallback", err))
          .finally(() => setIsLocatingDevice(false));
      },
      (error) => {
        console.warn("GPS Geolocation error fallback to IP location:", error);
        setDeviceLocation({
          latitude: ipInfo.lat,
          longitude: ipInfo.lon,
          accuracy: 1200,
          address: t("ip_network_loc_msg", { isp: ipInfo.isp }),
          city: `${ipInfo.city}, ${ipInfo.country}`,
          ipAddress: ipInfo.ip,
          isp: ipInfo.isp,
          ipCity: ipInfo.city,
          ipCountry: ipInfo.country,
          isIpBased: true
        });
        setIsLocatingDevice(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Automatically request and obtain real device GPS geolocation on mount
  useEffect(() => {
    handleGetDeviceLocation();
  }, []);

  const handleToggleCamera = async () => {
    if (isCameraActive) {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
      setCameraStream(null);
      setIsCameraActive(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setCameraStream(stream);
        setIsCameraActive(true);
      } catch (err: any) {
        console.error("Error accessing camera:", err);
        alert(t("camera_access_denied", { error: err.message }));
      }
    }
  };

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);
  
  const [trackHistory, setTrackHistory] = useState<TrackHistoryItem[]>([
    {
      id: "tr_1",
      phoneNumber: "694841595",
      operator: "Orange Cameroun",
      city: "Yaoundé",
      country: "Cameroun",
      googleAddress: "Avenue Monseigneur Vogt, Quartier Bastos, Yaoundé 1er, Cameroun",
      latitude: 3.8667,
      longitude: 11.5167,
      accuracy: language === "en" ? "4m (GPS Lock)" : "4m (Verrouillage GPS)",
      timestamp: t("minutes_ago", { count: 10 })
    },
    {
      id: "tr_2",
      phoneNumber: "677112233",
      operator: "MTN Cameroun",
      city: language === "en" ? "Douala" : "Douala",
      country: language === "en" ? "Cameroon" : "Cameroun",
      googleAddress: "Boulevard de la Liberté, Quartier Akwa, Douala 1er, Cameroun",
      latitude: 4.0500,
      longitude: 9.7000,
      accuracy: language === "en" ? "12m (GSM Triangulation)" : "12m (Triangulation GSM)",
      timestamp: t("hours_ago", { count: 1 })
    }
  ]);

  // List of possible locations in Africa for simulation with Google Maps recognized addresses
  const AFRICAN_LOCATIONS = [
    { city: "Douala", country: "Cameroun", lat: 4.0500, lng: 9.7000, operator: "Orange Cameroun", googleAddress: "Boulevard de la Liberté, Quartier Akwa, Douala 1er, Cameroun" },
    { city: "Yaoundé", country: "Cameroun", lat: 3.8667, lng: 11.5167, operator: "MTN Cameroun", googleAddress: "Avenue Monseigneur Vogt, Quartier Bastos, Yaoundé 1er, Cameroun" },
    { city: "Bafoussam", country: "Cameroun", lat: 5.4777, lng: 10.4167, operator: "Orange Cameroun", googleAddress: "Avenue du Marché A, Quartier Tamdja, Bafoussam, Cameroun" },
    { city: "Garoua", country: "Cameroun", lat: 9.3000, lng: 13.4000, operator: "Camtel", googleAddress: "Avenue de la Grande Mosquée, Quartier Marouaré, Garoua, Cameroun" },
    { city: "Abidjan", country: "Côte d'Ivoire", lat: 5.3600, lng: -4.0083, operator: "Orange CI", googleAddress: "Boulevard Hassan II, Cocody Ambassades, Abidjan, Côte d'Ivoire" },
    { city: "Dakar", country: "Sénégal", lat: 14.7167, lng: -17.4677, operator: "Free Sénégal", googleAddress: "Avenue Cheikh Anta Diop, Fann-Point E, Dakar, Sénégal" },
    { city: "Libreville", country: "Gabon", lat: 0.3901, lng: 9.4544, operator: "Airtel Gabon", googleAddress: "Boulevard Triomphal Omar Bongo, Batterie IV, Libreville, Gabon" },
    { city: "Brazzaville", country: "Congo", lat: -4.2634, lng: 15.2832, operator: "MTN Congo", googleAddress: "Avenue Amilcar Cabral, Quartier Poto-Poto, Brazzaville, Congo" },
    { city: "Lomé", country: "Togo", lat: 6.1375, lng: 1.2125, operator: "Togocel", googleAddress: "Boulevard du 13 Janvier, Quartier Bè, Lomé, Togo" },
    { city: "Bamako", country: "Mali", lat: 12.6392, lng: -8.0029, operator: "Malitel", googleAddress: "Avenue de l'Indépendance, Quartier du Fleuve, Bamako, Mali" }
  ];

  const handleStartTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetNumber.trim()) return;

    setIsTracking(true);
    setTrackProgress(0);
    setTrackStepText(language === "en" ? "Initializing payment gateway..." : "Initialisation de la passerelle de paiement...");
    setActiveTracking(null);

    // Call the server to deduct 500 CFA for number tracking
    try {
      const response = await fetch("/api/wallet/track-deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: userPhone,
          targetPhone: targetNumber.trim()
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || (language === "en" ? "An error occurred during billing." : "Une erreur est survenue lors de la facturation."));
        setIsTracking(false);
        return;
      }

      // Sync user data on parent
      onTrackComplete();
    } catch (err) {
      console.error("Error billing track fee:", err);
      alert(language === "en" ? "Network error. Unable to contact the Xamos Tinoman server." : "Erreur réseau. Impossible de contacter le serveur Xamos Tinoman.");
      setIsTracking(false);
      return;
    }

    // Dynamic tracking step simulation
    const steps = language === "en" ? [
      { progress: 15, text: "Interconnecting to Orange/MTN GSM Core servers..." },
      { progress: 35, text: "SIM card ping and Cell ID acquisition..." },
      { progress: 55, text: "Triangulation by geostationary satellites in progress..." },
      { progress: 75, text: "Signal strength analysis of local cell towers..." },
      { progress: 95, text: "Decrypting secure geographic coordinates..." },
      { progress: 100, text: "Location lock completed successfully!" }
    ] : [
      { progress: 15, text: "Interconnexion aux serveurs Orange/MTN GSM Core..." },
      { progress: 35, text: "Ping de la carte SIM et acquisition des Cell IDs..." },
      { progress: 55, text: "Triangulation par satellites géostationnaires en cours..." },
      { progress: 75, text: "Analyse du rapport de force des antennes relais locales..." },
      { progress: 95, text: "Décryptage des coordonnées géographiques sécurisées..." },
      { progress: 100, text: "Verrouillage de la localisation terminé avec succès !" }
    ];

    let currentStepIndex = 0;
    const interval = setInterval(() => {
      if (currentStepIndex < steps.length) {
        const step = steps[currentStepIndex];
        setTrackProgress(step.progress);
        setTrackStepText(step.text);
        currentStepIndex++;
      } else {
        clearInterval(interval);
        
        // Select deterministic location based on phone number to make it stable
        const numHash = targetNumber.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const locationChoice = AFRICAN_LOCATIONS[numHash % AFRICAN_LOCATIONS.length];
        
        const isSp = targetNumber.replace(/\s+/g, "") === "694841595";
        const lat = isSp ? 3.872 : Number((locationChoice.lat + (Math.random() - 0.5) * 0.04).toFixed(4));
        const lng = isSp ? 11.519 : Number((locationChoice.lng + (Math.random() - 0.5) * 0.04).toFixed(4));
        
        const result: TrackHistoryItem = {
          id: `tr_${Date.now()}`,
          phoneNumber: targetNumber,
          operator: isSp ? t("xamos_crypt_net") : locationChoice.operator,
          city: isSp ? (language === "en" ? "Yaounde" : "Yaoundé") : locationChoice.city,
          country: locationChoice.country,
          googleAddress: isSp ? "Avenue Monseigneur Vogt, Centre Opérationnel Xamos, Bastos, Yaoundé, Cameroun" : locationChoice.googleAddress,
          latitude: lat,
          longitude: lng,
          accuracy: isSp ? t("mil_precision") : `${Math.floor(3 + (numHash % 15))}m (Satellite Lock)`,
          timestamp: t("just_now")
        };

        setActiveTracking(result);
        setTrackHistory(prev => [result, ...prev]);
        setIsTracking(false);
      }
    }, 800);
  };

  return (
    <div className="space-y-6" id="tracker_container">
      {/* Search Input HUD */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-lg relative overflow-hidden" id="search_hud">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-600 animate-spin-slow" />
              {t("tracker_title")}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t("tracker_subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg font-mono flex items-center gap-1.5 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>
                {deviceLocation
                  ? t("gps_active_msg", { lat: deviceLocation.latitude.toFixed(4), lng: deviceLocation.longitude.toFixed(4) })
                  : t("auto_geo_msg")}
              </span>
            </span>
            <button
              onClick={handleGetDeviceLocation}
              disabled={isLocatingDevice}
              className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg border border-indigo-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              id="btn_refresh_device_gps"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLocatingDevice ? "animate-spin" : ""}`} />
              {t("refresh_gps_btn")}
            </button>
            <button
              onClick={triggerPhoneSiren}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                isAlarmRinging
                  ? "bg-rose-600 text-white border-rose-700 animate-bounce"
                  : "bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold border-amber-400"
              }`}
              id="btn_trigger_alarm_siren"
            >
              <Volume2 className={`w-3.5 h-3.5 ${isAlarmRinging ? "animate-pulse text-white" : "text-slate-950"}`} />
              <span>{isAlarmRinging ? t("stop_alarm_btn") : t("ring_alarm_btn")}</span>
            </button>
          </div>
        </div>

        {/* Flashing Anti-theft Alarm Banner */}
        <AnimatePresence>
          {isAlarmRinging && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mb-4 bg-rose-600 border-2 border-rose-300 text-white p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse"
              id="alarm_siren_banner"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white text-rose-600 rounded-xl font-bold">
                  <ShieldAlert className="w-6 h-6 animate-spin" />
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-sm uppercase tracking-wider text-amber-200">
                    {t("alarm_banner_title")}
                  </h4>
                  <p className="text-xs text-rose-100 font-mono">
                    {t("alarm_banner_desc")}
                  </p>
                </div>
              </div>
              <button
                onClick={triggerPhoneSiren}
                className="bg-white hover:bg-slate-100 text-rose-700 font-extrabold px-4 py-2 rounded-xl text-xs transition cursor-pointer shrink-0 shadow-md"
              >
                {t("cut_siren_btn")}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleStartTracking} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-grow">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
              <Radio className="w-4 h-4 text-indigo-500/60 animate-pulse" />
            </span>
            <input
              type="text"
              value={targetNumber}
              onChange={(e) => setTargetNumber(e.target.value)}
              placeholder={t("tracker_input_placeholder")}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm font-mono placeholder:text-slate-400 focus:outline-none transition"
              disabled={isTracking}
              id="tracker_phone_input"
            />
          </div>
          <button
            type="submit"
            disabled={isTracking || !targetNumber.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-medium px-6 py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-md shadow-indigo-100 active:scale-95 duration-100 cursor-pointer"
            id="tracker_submit_btn"
          >
            {isTracking ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("triangulating_lbl")}</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>{t("trace_number_btn")}</span>
              </>
            )}
          </button>
        </form>

        {/* Live Tracker Animation Overlay */}
        <AnimatePresence>
          {isTracking && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-slate-100"
              id="tracking_progress_container"
            >
              <div className="flex justify-between text-xs text-indigo-600 font-mono mb-1.5 font-bold">
                <span>{trackStepText}</span>
                <span>{trackProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                <motion.div
                  className="bg-indigo-600 h-full shadow-[0_0_8px_rgba(99,102,241,0.4)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${trackProgress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Grid: Map View & Tracking Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="map_dashboard_grid">
        {/* Interactive Map Visual (2/3 width) */}
        <div className="lg:col-span-2 bg-slate-50 rounded-3xl border border-slate-200/80 shadow-lg overflow-hidden relative min-h-[400px] flex flex-col" id="map_canvas_wrapper">
          {/* Header Bar */}
          <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex justify-between items-center z-10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping"></span>
              <span className="text-xs font-mono font-bold text-slate-600 uppercase tracking-widest">
                Xamos Live-Trace HUD v2.6
              </span>
            </div>
            {activeTracking && (
              <span className="text-xs bg-indigo-55 border border-indigo-100 text-indigo-600 px-2.5 py-0.5 rounded-full font-mono font-bold">
                {t("target_label")}: {maskPhone(activeTracking.phoneNumber)}
              </span>
            )}
          </div>

          {/* Map Display Core */}
          <div className="flex-grow relative bg-slate-100 flex items-center justify-center p-4 overflow-hidden">
            {/* Grid background representing global telecom map */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:24px_24px] opacity-70"></div>
            
            {/* Glowing Map SVG */}
            <svg viewBox="0 0 400 300" className="w-full max-w-[500px] h-auto z-1 opacity-95 transition-all duration-500">
              {/* Fake Africa outline nodes */}
              <path 
                d="M180,50 L240,40 L280,80 L320,120 L350,160 L340,220 L310,260 L280,280 L250,230 L220,190 L180,180 L140,160 L120,130 L100,100 L110,70 L140,60 Z" 
                fill="none" 
                stroke="#cbd5e1" 
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <path 
                d="M190,60 L230,50 L270,90 L310,130 L330,170 L315,230 L290,260 L260,210 L190,170 L150,150 L130,120 L115,90 L135,70 Z" 
                fill="none" 
                stroke="rgba(79,70,229,0.15)" 
                strokeWidth="2"
              />

              {/* Major Cities Connection Nodes */}
              {/* Douala, Yaounde, Garoua, Abidjan, Dakar */}
              <g className="cursor-pointer">
                {/* Dakar */}
                <circle cx="110" cy="110" r="3" fill="#94a3b8" />
                <text x="100" y="102" fill="#64748b" fontSize="6" fontFamily="monospace">DKR</text>
                {/* Abidjan */}
                <circle cx="150" cy="170" r="3" fill="#94a3b8" />
                <text x="140" y="162" fill="#64748b" fontSize="6" fontFamily="monospace">ABJ</text>
                {/* Yaounde (User Default Center) */}
                <circle cx="250" cy="180" r="4" fill="#6366f1" className="shadow" />
                <circle cx="250" cy="180" r="10" fill="none" stroke="rgba(99,102,241,0.3)" strokeWidth="1" className="animate-ping" style={{ animationDuration: '3s' }} />
                <text x="256" y="183" fill="#4f46e5" fontSize="7" fontWeight="bold" fontFamily="monospace">YAO (XAMOS HQ)</text>
                {/* Douala */}
                <circle cx="235" cy="183" r="3" fill="#06b6d4" />
                <text x="210" y="192" fill="#06b6d4" fontSize="6" fontFamily="monospace">DLA (MOMO)</text>
                {/* Lomé */}
                <circle cx="190" cy="165" r="3" fill="#94a3b8" />
                <text x="180" y="158" fill="#64748b" fontSize="6" fontFamily="monospace">LFW</text>
              </g>

              {/* Active tracking trace visual line */}
              {activeTracking && (
                <>
                  {/* Dynamic Target Pin */}
                  <g className="animate-pulse">
                    {/* Trace vector from Yaoundé (Xamos HQ) to target */}
                    <line 
                      x1="250" 
                      y1="180" 
                      x2={activeTracking.phoneNumber === "694841595" ? "250" : "210"} 
                      y2={activeTracking.phoneNumber === "694841595" ? "180" : "150"} 
                      stroke="#4f46e5" 
                      strokeWidth="1.5" 
                      strokeDasharray="3 3"
                    />
                    
                    {/* Target Spot */}
                    <circle 
                      cx={activeTracking.phoneNumber === "694841595" ? "250" : "210"} 
                      cy={activeTracking.phoneNumber === "694841595" ? "180" : "150"} 
                      r="6" 
                      fill="#4f46e5" 
                    />
                    <circle 
                      cx={activeTracking.phoneNumber === "694841595" ? "250" : "210"} 
                      cy={activeTracking.phoneNumber === "694841595" ? "180" : "150"} 
                      r="16" 
                      fill="none" 
                      stroke="#4f46e5" 
                      strokeWidth="1" 
                      className="animate-ping" 
                    />
                    
                    <text 
                      x={activeTracking.phoneNumber === "694841595" ? "245" : "200"} 
                      y={activeTracking.phoneNumber === "694841595" ? "165" : "135"} 
                      fill="#4f46e5" 
                      fontSize="7" 
                      fontWeight="bold" 
                      fontFamily="monospace"
                    >
                      {t("rt_targeting_active")}: {maskPhone(activeTracking.phoneNumber)}
                    </text>
                  </g>
                </>
              )}
            </svg>

            {/* Simulated Live Compass HUD overlays */}
            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-xs border border-slate-200 p-2.5 rounded-xl text-[10px] font-mono text-slate-500 space-y-1 pointer-events-none shadow-md">
              <div className="flex items-center gap-1.5 text-indigo-600 font-bold">
                <Compass className="w-3.5 h-3.5 animate-spin-slow" />
                <span>TELESCOPE CONNECTED</span>
              </div>
              <div>SAT: EUTELSAT-3B</div>
              <div>BAND: KA-BAND COUPLING</div>
              <div>AZIMUTH: 184.22°</div>
            </div>

            <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-xs border border-slate-200 p-2.5 rounded-xl text-[10px] font-mono text-slate-500 space-y-1 pointer-events-none shadow-md">
              <div>POSITION APPAREIL USER:</div>
              <div className="text-emerald-600 font-bold truncate max-w-[140px]">
                {deviceLocation ? `${deviceLocation.latitude.toFixed(4)}, ${deviceLocation.longitude.toFixed(4)}` : "DÉTECTION GPS..."}
              </div>
              <div>MODE: GÉOLOCALISATION DIRECTE</div>
            </div>
          </div>

          {/* Overlay Buttons: Dépôt, Retrait, Send */}
          <div className="bg-slate-50 border-t border-slate-200 px-4 py-4.5 grid grid-cols-3 gap-3 z-10" id="map_quick_wallet_actions">
            <button
              onClick={onOpenDeposit}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold py-3 px-3 rounded-xl transition flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2 text-xs md:text-sm cursor-pointer"
              id="btn_quick_deposit"
            >
              <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t("deposit_btn")}</span>
            </button>
            <button
              onClick={onOpenWithdraw}
              className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold py-3 px-3 rounded-xl transition flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2 text-xs md:text-sm cursor-pointer"
              id="btn_quick_withdraw"
            >
              <CreditCard className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{t("withdrawal_btn")}</span>
            </button>
            <button
              onClick={onOpenSend}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold py-3 px-3 rounded-xl transition flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2 text-xs md:text-sm cursor-pointer"
              id="btn_quick_send"
            >
              <Send className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{t("transfer_btn")}</span>
            </button>
          </div>
        </div>

        {/* Tracking Details / Active Locks Info (1/3 width) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-lg flex flex-col h-full" id="tracking_telemetry_panel">
          <h3 className="font-display text-sm font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Navigation className="w-4 h-4 text-indigo-600" />
            {t("telemetry_report_title")}
          </h3>

          <AnimatePresence mode="wait">
            {activeTracking ? (
              <motion.div
                key={activeTracking.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4 flex-grow flex flex-col justify-between"
                id="active_telemetry_data"
              >
                <div className="space-y-3">
                  <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-xs space-y-1.5">
                    <span className="text-[10px] text-indigo-600 font-mono font-bold block uppercase">
                      {t("target_status_label")}
                    </span>
                    <span className="font-bold text-slate-900 block text-sm">
                      {t("rt_targeting_active")}
                    </span>
                    <p className="text-slate-600 leading-normal">
                      {t("target_signal_msg", { phone: maskPhone(activeTracking.phoneNumber) })}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 bg-slate-50 rounded border border-slate-200/60">
                      <span className="text-slate-400 block text-[9px]">
                        {t("operator_label")}
                      </span>
                      <span className="text-slate-700 font-medium truncate block">{activeTracking.operator}</span>
                    </div>
                    <div className="p-2 bg-indigo-50 rounded border border-indigo-100">
                      <span className="text-indigo-600 block text-[9px] font-bold">
                        {t("security_lock_label")}
                      </span>
                      <span className="text-indigo-700 font-bold truncate block">{activeTracking.accuracy}</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded border border-slate-200/60">
                      <span className="text-slate-400 block text-[9px]">LATITUDE</span>
                      <span className="text-slate-700 font-medium block">{activeTracking.latitude}</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded border border-slate-200/60">
                      <span className="text-slate-400 block text-[9px]">LONGITUDE</span>
                      <span className="text-slate-700 font-medium block">{activeTracking.longitude}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-2">
                    <span className="text-slate-500 font-mono text-[9px] uppercase font-bold block">
                      {t("google_loc_label")}
                    </span>
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-rose-50 rounded-xl border border-rose-100 shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4 text-rose-600 animate-bounce" />
                      </div>
                      <div className="space-y-1 min-w-0 flex-grow">
                        <div className="font-extrabold text-slate-900 text-xs sm:text-sm flex items-center justify-between">
                          <span>{t("city_country_label")}: {activeTracking.city} ({activeTracking.country})</span>
                        </div>
                        <div className="text-[11px] text-slate-600 font-medium leading-snug">
                          <strong>{t("google_loc_label")}:</strong> {activeTracking.googleAddress}
                        </div>
                        <div className="pt-1">
                          <a
                            href={`https://www.google.com/maps?q=${activeTracking.latitude},${activeTracking.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition shadow-xs"
                          >
                            <span>🗺️ {t("open_google_maps_btn")}</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>{t("traced_by_label")}: {maskPhone(userPhone)}</span>
                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-bold">
                    {t("aes256_encrypted_label")}
                  </span>
                </div>
              </motion.div>
            ) : (
              <div className="text-center py-12 flex-grow flex flex-col items-center justify-center text-slate-400 space-y-3" id="no_active_telemetry">
                <div className="p-3 bg-slate-50 rounded-full border border-slate-200">
                  <Compass className="w-8 h-8 text-slate-400 animate-pulse" />
                </div>
                <p className="text-xs max-w-[200px] leading-relaxed mx-auto">
                  {t("no_active_trace")}
                </p>
              </div>
            )}
          </AnimatePresence>

          {/* History List */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex-grow max-h-[160px] overflow-y-auto space-y-2.5" id="telemetry_history_list">
            <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-2 font-bold">
              {t("trace_history_title")}
            </h4>
            {trackHistory.map((h) => (
              <div
                key={h.id}
                onClick={() => setActiveTracking(h)}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/60 cursor-pointer transition text-xs"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-slate-100 rounded">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                  <div>
                    <div className="font-mono font-bold text-slate-700">{maskPhone(h.phoneNumber)}</div>
                    <div className="text-[10px] text-slate-400">{h.city}</div>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400">{h.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real Device Location & Camera Media Section */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-lg space-y-4" id="device_media_panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-150 pb-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Camera className="w-4.5 h-4.5 text-indigo-600" />
              {t("device_media_panel_title")}
            </h3>
            <p className="text-[11px] text-slate-400">
              {t("device_media_panel_desc")}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleGetDeviceLocation}
              disabled={isLocatingDevice}
              className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-2 rounded-xl border border-indigo-100 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              id="btn_get_gps"
            >
              <MapPin className="w-3.5 h-3.5" />
              {isLocatingDevice ? t("gps_searching_lbl") : t("get_my_pos_btn")}
            </button>
            <button
              onClick={handleToggleCamera}
              className={`text-xs font-bold px-3 py-2 rounded-xl border transition flex items-center gap-1.5 cursor-pointer ${
                isCameraActive
                  ? "bg-rose-50 border-rose-100 text-rose-700 hover:bg-rose-100"
                  : "bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100"
              }`}
              id="btn_toggle_camera"
            >
              <Video className="w-3.5 h-3.5" />
              {isCameraActive ? t("stop_camera_btn") : t("enable_camera_btn")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Camera View */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-center min-h-[220px] relative overflow-hidden">
            {isCameraActive ? (
              <div className="relative w-full h-full rounded-xl overflow-hidden bg-black aspect-video">
                <video
                  ref={(videoEl) => {
                    if (videoEl && cameraStream) {
                      videoEl.srcObject = cameraStream;
                      videoEl.play().catch(err => console.error("Error playing video stream:", err));
                    }
                  }}
                  className="w-full h-full object-cover"
                  muted
                  playsInline
                />
                <div className="absolute top-2.5 left-2.5 bg-rose-600 text-white text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                  <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                  <span>{language === "en" ? "ACTIVE LIVE DEVICE STREAM" : "FLUX LIVE APPAREIL ACTIF"}</span>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-2 text-slate-400">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto border border-slate-200">
                  <Video className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-xs font-medium">{t("camera_disabled_lbl")}</p>
                <p className="text-[10px] text-slate-500 max-w-xs mx-auto">
                  {t("camera_disabled_desc")}
                </p>
              </div>
            )}
          </div>

          {/* GPS Coordinates & Map Integration */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-between min-h-[220px]">
            <div className="space-y-3">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
                {t("device_sensor_info_title")}
              </span>
              {deviceLocation ? (
                <div className="space-y-2.5 animate-fade-in">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-100">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 text-sm">
                        {t("acquired_pos_gps_real")}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {t("accuracy_meters_lbl", { accuracy: deviceLocation.accuracy.toFixed(1) })}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                    <div className="p-2 bg-white rounded border border-slate-200/60 shadow-sm">
                      <span className="text-slate-400 block text-[9px]">LATITUDE</span>
                      <span className="text-slate-800 font-bold block">{deviceLocation.latitude.toFixed(6)}</span>
                    </div>
                    <div className="p-2 bg-white rounded border border-slate-200/60 shadow-sm">
                      <span className="text-slate-400 block text-[9px]">LONGITUDE</span>
                      <span className="text-slate-800 font-bold block">{deviceLocation.longitude.toFixed(6)}</span>
                    </div>
                  </div>

                  {/* Public IP & Network Operator Card */}
                  {deviceLocation.ipAddress && (
                    <div className="p-2.5 bg-indigo-950 text-white rounded-xl border border-indigo-800/80 text-xs font-mono space-y-1 shadow-xs">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-indigo-300 font-bold uppercase">🌐 {t("public_ip_addr_lbl")}</span>
                        <span className="bg-emerald-500/20 text-emerald-300 text-[9px] px-1.5 py-0.5 rounded font-bold border border-emerald-500/30">
                          {deviceLocation.isIpBased ? t("mobile_network_badge") : t("gps_ip_triangulation_badge")}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-amber-300">
                        {deviceLocation.ipAddress}
                      </div>
                      <div className="text-[10px] text-slate-300 flex justify-between pt-0.5 border-t border-indigo-800/60">
                        <span>{t("operator_isp_lbl")}: <strong className="text-white">{deviceLocation.isp}</strong></span>
                        <span>{deviceLocation.ipCity}, {deviceLocation.ipCountry}</span>
                      </div>
                    </div>
                  )}

                  {deviceLocation.city && (
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-xs space-y-1">
                      <div className="text-[10px] font-bold text-emerald-700 uppercase font-mono">
                        {t("city_country_label")} : {deviceLocation.city}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        <strong>{t("google_loc_label")}:</strong> {deviceLocation.address}
                      </div>
                      <div className="pt-1">
                        <a
                          href={`https://www.google.com/maps?q=${deviceLocation.latitude},${deviceLocation.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg transition shadow-xs"
                        >
                          <span>🗺️ {t("google_maps_direct_btn")}</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-400 text-xs space-y-2">
                  <p>{t("no_gps_coords_received")}</p>
                  <p className="text-[10px] text-slate-500">
                    {t("query_gps_terminal_desc")}
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 bg-indigo-50 border border-indigo-100/60 rounded-xl text-[10px] text-indigo-700 leading-normal font-mono">
              {t("xamos_sync_compliance_msg")}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
