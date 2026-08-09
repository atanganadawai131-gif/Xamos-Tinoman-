import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { formatCurrencyAmount } from "../utils/currency";

interface AnimatedCounterProps {
  value: number;
  currencyCode?: string;
  duration?: number;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  currencyCode = "XAF",
  duration = 1000,
  className = ""
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const [diff, setDiff] = useState<number | null>(null);
  const [pulse, setPulse] = useState<"up" | "down" | null>(null);
  const prevValueRef = useRef<number>(value);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevValueRef.current;
    if (prev !== value) {
      const delta = value - prev;
      setDiff(delta);
      setPulse(delta > 0 ? "up" : "down");

      const startTime = performance.now();
      const startVal = displayValue;
      const targetVal = value;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // easeOutCubic easing
        const ease = 1 - Math.pow(1 - progress, 3);
        const current = startVal + (targetVal - startVal) * ease;
        setDisplayValue(current);

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(animate);
        } else {
          setDisplayValue(targetVal);
          prevValueRef.current = targetVal;
        }
      };

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(animate);

      const timer = setTimeout(() => {
        setDiff(null);
        setPulse(null);
      }, 2500);

      return () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        clearTimeout(timer);
      };
    } else {
      setDisplayValue(value);
    }
  }, [value, duration]);

  return (
    <div className={`relative inline-flex items-center ${className}`} id="animated_counter_container">
      <span
        className={`font-mono font-bold transition-all duration-300 ${
          pulse === "up"
            ? "text-emerald-600 scale-105"
            : pulse === "down"
            ? "text-rose-600 scale-95"
            : "text-indigo-600"
        }`}
        id="animated_counter_value"
      >
        {formatCurrencyAmount(Math.round(displayValue), currencyCode)}
      </span>

      {/* Floating delta badge (+ / -) when balance changes */}
      <AnimatePresence>
        {diff !== null && (
          <motion.span
            initial={{ opacity: 0, y: 0, scale: 0.8 }}
            animate={{ opacity: 1, y: -16, scale: 1 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className={`absolute right-0 top-0 text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded-md shadow-md pointer-events-none z-30 whitespace-nowrap ${
              diff > 0
                ? "bg-emerald-500 text-white border border-emerald-400"
                : "bg-rose-500 text-white border border-rose-400"
            }`}
            id="animated_counter_diff_badge"
          >
            {diff > 0
              ? `+${formatCurrencyAmount(diff, currencyCode)}`
              : formatCurrencyAmount(diff, currencyCode)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AnimatedCounter;
