import { motion } from "framer-motion";
import { AlertTriangle, Activity, ShieldCheck } from "lucide-react";
import type { TriageResult } from "@/lib/triage.functions";
import { t, type Lang } from "@/lib/i18n";

export function SeverityBadge({
  severity,
  lang,
}: {
  severity: TriageResult["severity"];
  lang: Lang;
}) {
  const map = {
    mild: { label: t[lang].mild, icon: ShieldCheck, cls: "bg-success/15 text-success border-success/30" },
    moderate: { label: t[lang].moderate, icon: Activity, cls: "bg-warning/15 text-warning border-warning/40" },
    emergency: { label: t[lang].emergency, icon: AlertTriangle, cls: "bg-emergency/15 text-emergency border-emergency/40 animate-pulse-ring" },
  } as const;
  const it = map[severity];
  const Icon = it.icon;
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${it.cls}`}
    >
      <Icon className="h-4 w-4" />
      {it.label}
    </motion.div>
  );
}