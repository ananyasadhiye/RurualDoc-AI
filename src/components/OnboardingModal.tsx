import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Hand, Mic, Type, MapPin, Heart } from "lucide-react";
import type { Lang } from "@/lib/i18n";

const KEY = "ruraldoc.onboarded";

const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: "kn", label: "ಕನ್ನಡ", flag: "🇮🇳" },
  { id: "en", label: "English", flag: "🇮🇳" },
  { id: "te", label: "తెలుగు", flag: "🇮🇳" },
  { id: "hi", label: "हिन्दी", flag: "🇮🇳" },
];

export function OnboardingModal({ setLang }: { setLang: (l: Lang) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {
      /* ignore */
    }
  }, []);

  const finish = () => {
    try {
      localStorage.setItem(KEY, "true");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) finish(); }}>
      <DialogContent className="max-w-md p-0 overflow-hidden gap-0">
        <div className="gradient-hero text-white px-6 pt-6 pb-8 relative">
          <button
            onClick={finish}
            className="absolute top-3 right-4 text-xs text-white/90 hover:text-white underline"
          >
            Skip
          </button>
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            <span className="font-bold">RuralDoc AI</span>
          </div>
          <div className="mt-3 flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= step ? "bg-white" : "bg-white/30"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="px-6 py-6 min-h-[280px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-bold">Choose your language</h3>
                <div className="grid grid-cols-2 gap-2">
                  {LANGS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => { setLang(l.id); setStep(1); }}
                      className="rounded-2xl border bg-card hover:border-primary hover:bg-primary/5 transition-colors p-4 text-left"
                    >
                      <div className="text-2xl">{l.flag}</div>
                      <div className="font-semibold mt-1">{l.label}</div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
            {step === 1 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-bold">Describe your symptoms</h3>
                <p className="text-sm text-muted-foreground">
                  Tap on the body, speak with your voice, or type — whichever is easiest.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { icon: Hand, label: "Body" },
                    { icon: Mic, label: "Voice" },
                    { icon: Type, label: "Type" },
                  ].map((it, i) => (
                    <motion.div
                      key={it.label}
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2 }}
                      className="rounded-2xl border bg-primary/5 p-4 flex flex-col items-center gap-1.5 text-primary"
                    >
                      <it.icon className="h-6 w-6" />
                      <span className="text-xs font-medium">{it.label}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
            {step === 2 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-bold">Find the nearest PHC</h3>
                <p className="text-sm text-muted-foreground">
                  We'll show you the closest health centre and a direct call to 108 in an emergency.
                </p>
                <div className="relative h-32 rounded-2xl border bg-gradient-to-br from-primary/10 to-primary/0 overflow-hidden">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", delay: 0.1 }}
                    className="absolute left-1/3 top-1/2 -translate-y-1/2 text-primary"
                  >
                    <MapPin className="h-10 w-10" />
                  </motion.div>
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-emergency text-emergency-foreground font-bold text-xs px-3 py-2 shadow-glow"
                  >
                    108
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="px-6 pb-6 flex justify-end">
          {step < 2 ? (
            <Button onClick={() => setStep(step + 1)} className="rounded-full">
              Next
            </Button>
          ) : (
            <Button onClick={finish} className="rounded-full">
              Get started
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
