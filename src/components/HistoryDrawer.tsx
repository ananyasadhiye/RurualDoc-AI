import { useState } from "react";
import { History, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";
import { t, type Lang } from "@/lib/i18n";
import type { TriageResult } from "@/lib/triage.functions";

export type HistoryItem = {
  id: string;
  date: number;
  symptoms: string;
  language: Lang;
  result: TriageResult;
};

export function HistoryDrawer({ lang, items, onClear, onSelect }: { lang: Lang; items: HistoryItem[]; onClear: () => void; onSelect: (item: HistoryItem) => void; }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="rounded-full gap-2">
        <History className="h-4 w-4" /> {t[lang].history}
        {items.length > 0 && (
          <span className="rounded-full bg-primary text-primary-foreground px-1.5 text-xs">{items.length}</span>
        )}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}>
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 24 }} onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-0 h-full w-full max-w-md bg-card border-l shadow-2xl p-5 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" /> {t[lang].history}
                </h3>
                <div className="flex gap-1">
                  {items.length > 0 && (
                    <Button size="icon" variant="ghost" onClick={onClear} aria-label="Clear history"><Trash2 className="h-4 w-4" /></Button>
                  )}
                  <Button size="icon" variant="ghost" onClick={() => setOpen(false)} aria-label="Close drawer"><X className="h-4 w-4" /></Button>
                </div>
              </div>
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10">{t[lang].empty}</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((it) => (
                    <li key={it.id} onClick={() => { onSelect(it); setOpen(false); }}
                      className="cursor-pointer rounded-xl border bg-background p-3 hover:bg-muted transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-primary uppercase">{it.result.severity}</span>
                        <span className="text-xs text-muted-foreground">{new Date(it.date).toLocaleString()}</span>
                      </div>
                      <p className="text-sm mt-1 line-clamp-2">{it.symptoms}</p>
                    </li>
                  ))}
                </ul>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
