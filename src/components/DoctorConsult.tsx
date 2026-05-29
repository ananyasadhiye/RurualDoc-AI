import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Volume2, VolumeX, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DoctorAvatar } from "./DoctorAvatar";
import type { TriageResult } from "@/lib/triage.functions";
import { t, VOICE_LOCALE, type Lang } from "@/lib/i18n";
import type { ChatMsg } from "./TriageResultCard";

interface DoctorConsultProps {
  triageResult: TriageResult | null;
  lang: Lang;
  history: ChatMsg[];
  onFollowUp: (q: string) => void;
  followUpLoading: boolean;
  patientName?: string;
}

function timeGreeting(lang: Lang): "morning" | "afternoon" | "evening" {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

function buildGreeting(lang: Lang, name: string): string {
  const n = name || (lang === "hi" ? "मित्र" : lang === "kn" ? "ಸ್ನೇಹಿತ" : lang === "te" ? "మిత్రమా" : "friend");
  const period = timeGreeting(lang);
  switch (lang) {
    case "hi": {
      const hello = period === "morning" ? "सुप्रभात" : period === "afternoon" ? "नमस्ते" : "शुभ संध्या";
      return `${hello}, ${n}! मैं डॉ. आरोग्य हूँ, आपका AI स्वास्थ्य सहायक। चिंता मत कीजिए ${n}, मैं आपकी मदद के लिए यहाँ हूँ। कृपया बताइए आज आप कैसा महसूस कर रहे हैं?`;
    }
    case "kn": {
      const hello = period === "morning" ? "ಶುಭೋದಯ" : period === "afternoon" ? "ಶುಭ ಮಧ್ಯಾಹ್ನ" : "ಶುಭ ಸಂಜೆ";
      return `${hello}, ${n}! ನಾನು ಡಾ. ಆರೋಗ್ಯ, ನಿಮ್ಮ AI ಆರೋಗ್ಯ ಸಹಾಯಕ. ಚಿಂತಿಸಬೇಡಿ ${n}, ನಾನು ಸಹಾಯ ಮಾಡಲು ಇಲ್ಲಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ಇಂದು ನಿಮಗೆ ಏನಾಗುತ್ತಿದೆ ಎಂದು ಹೇಳಿ.`;
    }
    case "te": {
      const hello = period === "morning" ? "శుభోదయం" : period === "afternoon" ? "శుభ మధ్యాహ్నం" : "శుభ సాయంత్రం";
      return `${hello}, ${n}! నేను డా. ఆరోగ్య, మీ AI ఆరోగ్య సహాయకుడిని. చింతించకండి ${n}, నేను మీకు సహాయం చేయడానికి ఇక్కడ ఉన్నాను. దయచేసి ఈరోజు మీకు ఎలా అనిపిస్తోందో చెప్పండి.`;
    }
    default: {
      const hello = period === "morning" ? "Good morning" : period === "afternoon" ? "Good afternoon" : "Good evening";
      return `${hello}, ${n}! I am Dr. Arogya, your AI health assistant. Don't worry ${n}, I am here to help you. Please tell me what you are feeling today.`;
    }
  }
}

function safeRender(msg: ChatMsg) {
  if (msg.role === "user") return msg.content;
  try {
    const obj = JSON.parse(msg.content);
    if (obj && typeof obj === "object" && obj.summary) {
      return `${obj.severity ? `[${obj.severity}] ` : ""}${obj.summary}`;
    }
  } catch {}
  return msg.content;
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const code = VOICE_LOCALE[lang];
  return (
    voices.find((v) => v.lang === code && /india/i.test(v.name)) ||
    voices.find((v) => v.lang === code) ||
    voices.find((v) => v.lang.startsWith(code.slice(0, 2))) ||
    voices[0]
  );
}

export function DoctorConsult({ triageResult, lang, history, onFollowUp, followUpLoading, patientName }: DoctorConsultProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const [typed, setTyped] = useState("");
  const [recording, setRecording] = useState(false);
  const lastSpokenRef = useRef<string>("");
  const recognitionRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const greetedRef = useRef(false);

  useEffect(() => { mutedRef.current = muted; }, [muted]);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!text) return;
    lastSpokenRef.current = text;
    if (mutedRef.current) return;
    const doSpeak = () => {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = VOICE_LOCALE[lang];
      utter.rate = 0.95;
      utter.pitch = 1;
      utter.volume = 1;
      const v = pickVoice(lang);
      if (v) utter.voice = v;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    };
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      doSpeak();
    } else {
      const handler = () => {
        window.speechSynthesis.onvoiceschanged = null;
        doSpeak();
      };
      window.speechSynthesis.onvoiceschanged = handler;
    }
  };

  // Greet on mount with warm personalized greeting
  useEffect(() => {
    if (greetedRef.current) return;
    greetedRef.current = true;
    const greeting = buildGreeting(lang, patientName ?? "");
    const fire = () => speakText(greeting);
    const id = setTimeout(() => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        fire();
      } else {
        const handler = () => {
          window.speechSynthesis.onvoiceschanged = null;
          fire();
        };
        window.speechSynthesis.onvoiceschanged = handler;
      }
    }, 600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
      try { recognitionRef.current?.stop(); } catch {}
    };
  }, []);

  // Toggle mute
  useEffect(() => {
    if (muted && typeof window !== "undefined") {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [muted]);

  // Scroll chat
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [history.length, followUpLoading]);

  // Speak every new assistant message
  useEffect(() => {
    if (!history.length) return;
    const last = history[history.length - 1];
    if (last.role !== "assistant") return;
    let text = safeRender(last);
    if (text && patientName && !text.includes(patientName)) {
      text = `${patientName}, ${text}`;
    }
    if (text && text !== lastSpokenRef.current) speakText(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history.length]);

  const startRecognition = () => {
    const SR: any = (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
    if (!SR) { console.error("SpeechRecognition not supported"); return; }
    try { recognitionRef.current?.stop(); } catch {}
    const rec = new SR();
    rec.lang = VOICE_LOCALE[lang];
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    rec.onresult = (e: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        const txt = r[0]?.transcript ?? "";
        if (r.isFinal) finalText += txt;
        else interimText += txt;
      }
      const combined = (finalText + " " + interimText).trim();
      if (combined) setTyped(combined);
    };
    rec.onend = () => { stopRecognition(); };
    rec.onerror = (err: any) => {
      console.error("SpeechRecognition error", err);
      setRecording(false);
    };
    recognitionRef.current = rec;
    setRecording(true);
    try { rec.start(); } catch (err) { console.error(err); setRecording(false); }
  };

  // Auto-send typed transcript after mic stops, leaving time to read it in the input
  useEffect(() => {
    if (recording) return;
    if (!typed.trim()) return;
    const id = setTimeout(() => { sendTyped(); }, 1400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording]);

  const stopRecognition = () => {
    try { recognitionRef.current?.stop(); } catch {}
    setRecording(false);
  };

  const sendTyped = () => {
    const q = typed.trim();
    if (!q || followUpLoading) return;
    setTyped("");
    onFollowUp(q);
  };

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      if (next && typeof window !== "undefined") window.speechSynthesis.cancel();
      else if (!next && lastSpokenRef.current) {
        // resume speaking last message
        setTimeout(() => speakText(lastSpokenRef.current), 50);
      }
      return next;
    });
  };

  const replay = () => {
    if (lastSpokenRef.current) speakText(lastSpokenRef.current);
  };

  return (
    <div className="rounded-2xl border bg-card/80 backdrop-blur p-4 space-y-3">
      <div className="flex flex-col items-center gap-1">
        <DoctorAvatar speaking={isSpeaking} lang={lang} result={triageResult ?? undefined} />
        <p className="text-xs text-muted-foreground">AI Health Assistant</p>

        <div className="flex gap-2 mt-2">
          <Button size="sm" variant="outline" className="rounded-full gap-1" onClick={() => setMuted((m) => !m)}>
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? "Unmute" : "Mute"}
          </Button>
          <Button size="sm" variant="outline" className="rounded-full gap-1" onClick={replay} disabled={muted || !lastSpokenRef.current}>
            <RotateCcw className="h-3.5 w-3.5" /> Replay
          </Button>
        </div>
      </div>

      {/* Transcript */}
      <div className="max-h-56 overflow-y-auto space-y-2 rounded-xl border bg-background/60 p-3">
        <AnimatePresence initial={false}>
          {history.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-card border rounded-bl-sm"
                }`}
              >
                {safeRender(m)}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {followUpLoading && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
            <span className="ml-1">{t[lang].doctorThinking ?? "Doctor is thinking..."}</span>
          </div>
        )}
        {recording && typed.trim() && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl px-3 py-2 text-sm bg-primary/70 text-primary-foreground rounded-br-sm italic">
              {typed}
            </div>
          </motion.div>
        )}
        <div ref={endRef} />
      </div>

      {/* Listening indicator */}
      {recording && (
        <div className="rounded-2xl border border-emergency/40 bg-emergency/5 px-3 py-2 text-sm text-foreground flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emergency animate-pulse" />
          {t[lang].listening ?? "Listening…"}
        </div>
      )}

      {/* Input row */}
      <div className="flex gap-2">
        <Input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendTyped(); } }}
          placeholder={t[lang].askDoctor ?? "Ask the doctor"}
          disabled={followUpLoading}
          className="rounded-full"
        />
        <Button
          size="icon"
          variant={recording ? "destructive" : "outline"}
          className="rounded-full shrink-0"
          onClick={recording ? stopRecognition : startRecognition}
          aria-label={recording ? "Stop recording" : "Start recording"}
        >
          {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
        <Button onClick={sendTyped} disabled={followUpLoading || !typed.trim()} size="icon" className="rounded-full shrink-0">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
