import { motion } from "framer-motion";
import { t, type Lang } from "@/lib/i18n";
import type { Condition } from "@/lib/triage.functions";

export function ConfidenceBars({ conditions, lang }: { conditions: Condition[]; lang: Lang }) {
  if (!conditions?.length) return null;
  return (
    <div className="rounded-2xl border bg-background/60 p-4">
      <h4 className="font-semibold text-sm mb-3">{t[lang].possibleConditions}</h4>
      <div className="space-y-2.5">
        {conditions.slice(0, 3).map((c, i) => {
          const color = c.color === "high" ? "bg-emergency" : c.color === "medium" ? "bg-warning" : "bg-success";
          return (
            <div key={i}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{c.name}</span>
                <span className="text-muted-foreground tabular-nums">{c.confidence}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(2, Math.min(100, c.confidence))}%` }}
                  transition={{ duration: 0.7, delay: i * 0.15, ease: "easeOut" }}
                  className={`h-full ${color}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
