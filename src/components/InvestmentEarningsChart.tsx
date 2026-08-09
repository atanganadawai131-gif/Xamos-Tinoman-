import React, { useState } from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from "recharts";
import { 
  TrendingUp, 
  Layers, 
  Calendar, 
  DollarSign, 
  Award, 
  ArrowUpRight, 
  Zap, 
  Info, 
  ShieldCheck, 
  PieChart as PieIcon, 
  BarChart3, 
  LineChart as LineIcon, 
  Activity 
} from "lucide-react";
import { Investment } from "../types";

interface InvestmentEarningsChartProps {
  investments: Investment[];
  currencySymbol?: string;
}

export type ChartType = "area" | "bar" | "line" | "pie";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#3b82f6"];

export default function InvestmentEarningsChart({
  investments,
  currencySymbol = "CFA"
}: InvestmentEarningsChartProps) {
  const [timeRangeDays, setTimeRangeDays] = useState<number>(30);
  const [selectedChartType, setSelectedChartType] = useState<ChartType>("area");

  // Calculate actual daily total earnings rate across all active investments
  const totalDailyEarningsRate = investments.reduce((sum, inv) => sum + (inv.dailyEarnings || 0), 0);
  const totalInvestedAmount = investments.reduce((sum, inv) => sum + (inv.amount || 0), 0);

  // Build chart data array day-by-day
  const chartData = [];
  
  // If user has active investments, calculate based on actual total daily rate
  // If 0 investments, show an illustrative benchmark curve
  const effectiveDailyRate = totalDailyEarningsRate > 0 ? totalDailyEarningsRate : 10000;
  const isBenchmarkMode = totalDailyEarningsRate === 0;

  let cumulativeTotal = 0;
  for (let day = 1; day <= timeRangeDays; day++) {
    cumulativeTotal += effectiveDailyRate;
    chartData.push({
      day: `J-${day}`,
      dayNum: day,
      gainsCumules: cumulativeTotal,
      gainsQuotidiens: effectiveDailyRate,
    });
  }

  // Calculate realized gains so far (based on claimedDays)
  const totalClaimedDays = investments.reduce((sum, inv) => sum + (inv.claimedDays || 0), 0);
  const totalRealizedSoFar = investments.reduce((sum, inv) => sum + (inv.claimedDays || 0) * (inv.dailyEarnings || 0), 0);

  // Data for Pie (Circulaire) Chart: Distribution per investment contract or benchmark asset
  const pieChartData = investments.length > 0 ? (
    investments.map((inv, idx) => ({
      name: inv.productName || `Contrat #${idx + 1}`,
      value: inv.dailyEarnings ? inv.dailyEarnings * 30 : inv.amount || 10000,
      dailyRate: inv.dailyEarnings || 0,
    }))
  ) : (
    [
      { name: "Excavatrice CAT 340", value: 300000, dailyRate: 10000 },
      { name: "Dague Minière Spéciale", value: 150000, dailyRate: 5000 },
      { name: "Concession Aurifère", value: 450000, dailyRate: 15000 },
      { name: "Concession Diamant", value: 600000, dailyRate: 20000 },
    ]
  );

  // Custom Recharts Tooltip Component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-950/95 border border-indigo-500/40 p-3.5 rounded-2xl shadow-2xl text-white font-mono text-xs space-y-1.5 backdrop-blur-md">
          {selectedChartType === "pie" ? (
            <>
              <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <PieIcon className="w-3 h-3 text-indigo-400" />
                <span>{data.name}</span>
              </div>
              <div className="text-sm font-extrabold text-emerald-400">
                Rendement 30J : +{data.value.toLocaleString()} {currencySymbol}
              </div>
              <div className="text-[10px] text-slate-400 pt-1">
                Taux Quotidien : +{data.dailyRate ? data.dailyRate.toLocaleString() : "10,000"} {currencySymbol}/j
              </div>
            </>
          ) : (
            <>
              <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <Calendar className="w-3 h-3 text-indigo-400" />
                <span>Jour {data.dayNum} d'investissement</span>
              </div>
              <div className="text-sm font-extrabold text-emerald-400">
                Cumul : +{data.gainsCumules.toLocaleString()} {currencySymbol}
              </div>
              <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-1 flex justify-between gap-3">
                <span>Rendement du jour :</span>
                <span className="text-white font-bold">+{data.gainsQuotidiens.toLocaleString()} {currencySymbol}/j</span>
              </div>
            </>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5" id="investments_gains_chart_section">
      {/* Header & Title */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-slate-900 text-base sm:text-lg tracking-tight">
                Évolution & Analyse Graphique des Gains
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {isBenchmarkMode
                  ? "Projection indicative pour un placement type de 100 000 CFA (+10 000 CFA / jour)"
                  : `Visualisation graphique interactive de vos ${investments.length} contrat(s) actif(s)`}
              </p>
            </div>
          </div>
        </div>

        {/* CONTROLS ROW: SELECTEUR DE TYPE DE GRAPHIQUE (Aire, Bâtons, Courbe, Circulaire) & DUREE */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type Selector */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-2xl shadow-inner border border-slate-800">
            <button
              onClick={() => setSelectedChartType("area")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                selectedChartType === "area"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Graphique en Aires (Ombré)"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Aires</span>
            </button>

            <button
              onClick={() => setSelectedChartType("bar")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                selectedChartType === "bar"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Historigramme (Bâtons)"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bâtons</span>
            </button>

            <button
              onClick={() => setSelectedChartType("line")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                selectedChartType === "line"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Graphique en Ligne (Courbe)"
            >
              <LineIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Courbe</span>
            </button>

            <button
              onClick={() => setSelectedChartType("pie")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                selectedChartType === "pie"
                  ? "bg-emerald-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Graphique Circulaire (Camembert / Répartition)"
            >
              <PieIcon className="w-3.5 h-3.5" />
              <span>Circulaire</span>
            </button>
          </div>

          {/* Time Range Selector */}
          {selectedChartType !== "pie" && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
              {[7, 15, 30].map((d) => (
                <button
                  key={d}
                  onClick={() => setTimeRangeDays(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                    timeRangeDays === d
                      ? "bg-indigo-600 text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                  }`}
                >
                  {d}J
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Metric KPI cards summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Card 1: Daily Earnings Rate */}
        <div className="bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent border border-indigo-200/80 rounded-2xl p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-indigo-600 block">
            Gains Quotidiens
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-indigo-950 font-mono">
            +{effectiveDailyRate.toLocaleString()} <span className="text-xs font-normal">CFA/j</span>
          </div>
          <span className="text-[9px] text-indigo-500 font-medium flex items-center gap-1">
            <Zap className="w-3 h-3 text-indigo-500" />
            <span>Versé chaque 24h</span>
          </span>
        </div>

        {/* Card 2: Cumulative Realized Gains */}
        <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-200/80 rounded-2xl p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-emerald-600 block">
            Gains Cumulés Acquis
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-emerald-950 font-mono">
            +{totalRealizedSoFar.toLocaleString()} <span className="text-xs font-normal">CFA</span>
          </div>
          <span className="text-[9px] text-emerald-600 font-medium flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            <span>Sur {totalClaimedDays} jours validés</span>
          </span>
        </div>

        {/* Card 3: Projected 30-Day Return */}
        <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 rounded-2xl p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-amber-700 block">
            Projection {timeRangeDays} Jours
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-amber-950 font-mono">
            +{(effectiveDailyRate * timeRangeDays).toLocaleString()} <span className="text-xs font-normal">CFA</span>
          </div>
          <span className="text-[9px] text-amber-600 font-medium flex items-center gap-1">
            <Award className="w-3 h-3 text-amber-600" />
            <span>Objectif contrat</span>
          </span>
        </div>

        {/* Card 4: Total Invested Portfolio */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">
            Capital Investi
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-800 font-mono">
            {totalInvestedAmount.toLocaleString()} <span className="text-xs font-normal">CFA</span>
          </div>
          <span className="text-[9px] text-slate-500 font-medium flex items-center gap-1">
            <Layers className="w-3 h-3 text-slate-400" />
            <span>{investments.length} Contrat(s)</span>
          </span>
        </div>
      </div>

      {/* Dynamic Recharts Chart Area (Aires, Bâtons, Courbe, Circulaire) */}
      <div className="bg-slate-950 rounded-2xl p-4 sm:p-5 border border-slate-800 relative overflow-hidden shadow-inner">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] uppercase font-mono font-bold text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            {selectedChartType === "pie" ? "Répartition Circulaire du Portefeuille (Camembert)" :
             selectedChartType === "bar" ? "Historigramme des Gains par Jour (Bâtons)" :
             selectedChartType === "line" ? "Courbe Linéaire de Progression (Ligne)" :
             "Graphique en Aires des Gains Cumulés (CFA)"}
          </span>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {selectedChartType === "pie" ? "Ventilation par placement" : `Pente +${effectiveDailyRate.toLocaleString()} CFA / jour`}
          </span>
        </div>

        <div className="w-full h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            {selectedChartType === "pie" ? (
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name.substring(0, 15)}... (${(percent * 100).toFixed(0)}%)`}
                  labelLine={false}
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  wrapperStyle={{ fontSize: "11px", fontFamily: "monospace", paddingTop: "10px" }} 
                  formatter={(value) => <span className="text-slate-300">{value}</span>}
                />
              </PieChart>
            ) : selectedChartType === "bar" ? (
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="gainsCumules" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : selectedChartType === "line" ? (
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="gainsCumules" stroke="#10b981" strokeWidth={3} dot={{ r: 3, fill: "#10b981" }} activeDot={{ r: 7, fill: "#34d399" }} />
              </LineChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gainsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={{ stroke: '#334155' }} tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="gainsCumules" stroke="#818cf8" strokeWidth={3} fillOpacity={1} fill="url(#gainsGradient)" activeDot={{ r: 6, fill: "#10b981", stroke: "#ffffff", strokeWidth: 2 }} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        {isBenchmarkMode && (
          <div className="mt-3 p-2.5 bg-indigo-950/40 border border-indigo-800/50 rounded-xl text-[10px] text-indigo-300 font-mono flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Vous n'avez pas encore de contrat actif. Souscrivez un produit pour voir votre propre courbe réelle !</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
