import { motion } from "framer-motion";
import type { TriageResult } from "@/lib/triage.functions";

type Severity = TriageResult["severity"] | "high";

const META: Record<Severity, { label: string; pct: number; color: string; pulse?: boolean }> = {
  mild: { label: "Low", pct: 25, color: "var(--success)" },
  moderate: { label: "Moderate", pct: 55, color: "var(--warning)" },
  high: { label: "High", pct: 80, color: "var(--emergency)" },
  emergency: { label: "Emergency", pct: 100, color: "var(--emergency)", pulse: true },
};

export function SeverityArc({
  severity,
  variant = "default",
}: {
  severity: Severity;
  variant?: "default" | "hero";
}) {
  const meta = META[severity] ?? META.moderate;
  const hero = variant === "hero";

  // Default: r=70, viewBox 180x110
  // Hero: r=120, viewBox 300x180
  const R = hero ? 120 : 70;
  const CX = hero ? 150 : 90;
  const CY = hero ? 150 : 100;
  const left = CX - R;
  const right = CX + R;
  const C = Math.PI * R;
  const offset = C - (C * meta.pct) / 100;
  const vbW = hero ? 300 : 180;
  const vbH = hero ? 180 : 110;
  const strokeW = hero ? 18 : 12;
  const labelSize = hero ? 36 : 22;
  const subSize = hero ? 16 : 11;
  const subY = hero ? CY : 100;
  const valueY = hero ? CY - 20 : 80;

  return (
    <div className={`flex flex-col items-center select-none ${hero ? "w-full" : ""}`}>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className={hero ? "w-full max-w-md h-auto" : "w-44 h-28"}
        aria-hidden
      >
        {/* Glow ring underneath */}
        {hero && (
          <path
            d={`M ${left} ${CY} A ${R} ${R} 0 0 1 ${right} ${CY}`}
            fill="none"
            stroke={meta.color}
            strokeWidth={strokeW + 14}
            strokeLinecap="round"
            opacity={0.25}
            style={{ filter: "blur(6px)" }}
          />
        )}
        {/* Track */}
        <path
          d={`M ${left} ${CY} A ${R} ${R} 0 0 1 ${right} ${CY}`}
          fill="none"
          stroke="var(--muted)"
          strokeWidth={strokeW}
          strokeLinecap="round"
        />
        {/* Filled arc */}
        <motion.path
          d={`M ${left} ${CY} A ${R} ${R} 0 0 1 ${right} ${CY}`}
          fill="none"
          stroke={meta.color}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={meta.pulse ? "animate-pulse" : ""}
        />
        <text
          x={CX}
          y={valueY}
          textAnchor="middle"
          className="fill-foreground"
          style={{ fontSize: labelSize, fontWeight: 800 }}
        >
          {meta.pct}%
        </text>
        <text
          x={CX}
          y={subY + (hero ? 20 : 0)}
          textAnchor="middle"
          className="fill-muted-foreground"
          style={{ fontSize: subSize, fontWeight: 600, letterSpacing: 1 }}
        >
          {meta.label.toUpperCase()}
        </text>
      </svg>
      {hero && (
        <div
          className="mt-1 text-2xl font-bold"
          style={{ color: meta.color }}
        >
          {meta.label}
        </div>
      )}
    </div>
  );
}
