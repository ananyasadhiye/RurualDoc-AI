import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { t, VOICE_LOCALE, type Lang } from "@/lib/i18n";

export function VoiceInput({ lang, onTranscript }: { lang: Lang; onTranscript: (text: string) => void }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<any>(null);

  useEffect(() => {
    const SR = typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (!SR) { setSupported(false); return; }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = VOICE_LOCALE[lang];
    rec.onresult = (e: any) => {
      const txt = Array.from(e.results).map((r: any) => r[0].transcript).join(" ");
      onTranscript(txt);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    return () => { try { rec.stop(); } catch {} };
  }, [lang, onTranscript]);

  if (!supported) return <p className="text-xs text-muted-foreground italic">{t[lang].micUnsupported}</p>;

  const toggle = () => {
    const rec = recRef.current;
    if (!rec) return;
    if (listening) { rec.stop(); setListening(false); }
    else { try { rec.start(); setListening(true); } catch {} }
  };

  return (
    <Button type="button" onClick={toggle} size="lg" variant={listening ? "destructive" : "default"}
      className={`relative gap-2 rounded-full ${listening ? "animate-pulse-ring" : "shadow-soft"}`}>
      <AnimatePresence mode="wait">
        {listening ? (
          <motion.span key="on" initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="flex items-center gap-2">
            <MicOff className="h-5 w-5" /> {t[lang].listening}
          </motion.span>
        ) : (
          <motion.span key="off" initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="flex items-center gap-2">
            <Mic className="h-5 w-5" /> {t[lang].voiceCta}
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}
