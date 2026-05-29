import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, X, Mic, MicOff, Send, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DoctorAvatar } from "./DoctorAvatar";
import { t, VOICE_LOCALE, type Lang } from "@/lib/i18n";

interface VideoCallProps {
  phcName: string;
  patientName?: string;
  lang: Lang;
  onClose: () => void;
}

type ChatMsg = { role: "user" | "assistant"; content: string };

function timeGreeting(): "morning" | "afternoon" | "evening" {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

function buildGreeting(lang: Lang, name: string): string {
  const n = name || (lang === "hi" ? "मित्र" : lang === "kn" ? "ಸ್ನೇಹಿತ" : lang === "te" ? "మిత్రమా" : "friend");
  const period = timeGreeting();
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

function fmtTime(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `${m}:${ss}`;
}

export function VideoCall({ phcName, patientName, lang, onClose }: VideoCallProps) {
  const [started, setStarted] = useState(false);
  const [connected, setConnected] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [typed, setTyped] = useState("");
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const localStreamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const greetedRef = useRef(false);
  const messagesRef = useRef<ChatMsg[]>([]);

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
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

  const stopLocalStream = () => {
    const s = localStreamRef.current;
    if (s) {
      s.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    if (previewVideoRef.current) previewVideoRef.current.srcObject = null;
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
      try { recognitionRef.current?.stop(); } catch {}
      stopLocalStream();
    };
  }, []);

  // Session timer
  useEffect(() => {
    if (!connected) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [connected]);

  // Scroll chat
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  const startCall = async () => {
    setStarted(true);
    setCameraError(false);
    setElapsed(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (previewVideoRef.current) previewVideoRef.current.srcObject = stream;
    } catch (err) {
      console.error("getUserMedia error", err);
      setCameraError(true);
    }
    setConnected(true);
    // Greet patient
    if (!greetedRef.current) {
      greetedRef.current = true;
      const greeting = buildGreeting(lang, patientName ?? "");
      setMessages([{ role: "assistant", content: greeting }]);
      setTimeout(() => speakText(greeting), 600);
    }
  };

  const endCall = () => {
    stopLocalStream();
    try { recognitionRef.current?.stop(); } catch {}
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setConnected(false);
    setStarted(false);
    setIsSpeaking(false);
    setRecording(false);
  };

  const callGroq = async (userMsg: string) => {
    const apiKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
    const history = messagesRef.current;
    const systemPrompt =
      "You are Dr. Arogya, a warm caring rural doctor in India on a video call with a patient. Have a natural caring conversation. Ask one question at a time. Give simple practical advice. Keep replies under 2 sentences. Be warm and personal.";
    if (!apiKey) {
      const fallback = "I'm having trouble connecting right now. Please tell me more about how you feel.";
      setMessages((m) => [...m, { role: "assistant", content: fallback }]);
      speakText(fallback);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 300,
          temperature: 0.7,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.map((h) => ({ role: h.role, content: h.content })),
            { role: "user", content: userMsg },
          ],
        }),
      });
      const data = await res.json();
      const reply: string = data?.choices?.[0]?.message?.content?.trim() || "I'm here. Could you say that again?";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      speakText(reply);
    } catch (err) {
      console.error("Groq error", err);
      const fallback = "Sorry, I didn't catch that. Could you repeat?";
      setMessages((m) => [...m, { role: "assistant", content: fallback }]);
      speakText(fallback);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", content: q }]);
    setTyped("");
    callGroq(q);
  };

  const sendTyped = () => sendMessage(typed);

  const stopRecognition = () => {
    try { recognitionRef.current?.stop(); } catch {}
    setRecording(false);
  };

  const startRecognition = () => {
    const SR: any = (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
    if (!SR) { console.error("SpeechRecognition not supported"); return; }
    try { recognitionRef.current?.stop(); } catch {}
    const rec = new SR();
    rec.lang = VOICE_LOCALE[lang];
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) setTyped(transcript);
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

  // Auto-send transcript shortly after the mic stops
  useEffect(() => {
    if (recording) return;
    if (!typed.trim()) return;
    const id = setTimeout(() => { sendMessage(typed); }, 200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <Video className="h-5 w-5 text-primary" /> {t[lang].videoConsult ?? "Video Consult"}
        </h3>
        <Button size="icon" variant="ghost" className="rounded-full" onClick={onClose} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {!started ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border gradient-card p-6 text-center space-y-4"
        >
          <div className="flex justify-center"><DoctorAvatar speaking={false} lang={lang} size={120} /></div>
          <div>
            <div className="text-base font-semibold flex items-center justify-center gap-1.5">
              <Video className="h-4 w-4" /> {t[lang].videoConsult}
            </div>
            <div className="text-xs text-muted-foreground mt-1">{phcName}</div>
          </div>
          <Button onClick={startCall} size="lg" className="w-full rounded-full gap-2">
            <Video className="h-4 w-4" /> Start Video Call
          </Button>
          <p className="text-xs text-muted-foreground">Ensure good lighting and a quiet space.</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {/* Top status bar */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full text-[11px] px-2.5 py-1 font-medium bg-success/15 text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Connected
            </span>
            <span className="font-mono text-sm tabular-nums text-muted-foreground">
              {fmtTime(elapsed)}
            </span>
          </div>

          {/* Two panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Doctor panel */}
            <div className="rounded-2xl border bg-card/80 backdrop-blur p-4 flex flex-col items-center justify-center gap-2 min-h-[260px]">
              <DoctorAvatar speaking={isSpeaking} lang={lang} size={140} />
              <div className="text-sm font-semibold">Dr. Arogya</div>
              <div className="text-xs text-muted-foreground">AI Health Assistant</div>
            </div>

            {/* Patient camera */}
            <div className="rounded-2xl border bg-black overflow-hidden relative min-h-[260px]">
              {cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-xs text-white/80 p-4 text-center gap-2">
                  <Camera className="h-6 w-6" />
                  Camera blocked. Allow camera access in your browser.
                </div>
              ) : (
                <video
                  ref={previewVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                  style={{ minHeight: 260 }}
                />
              )}
              <div className="absolute bottom-2 left-2 text-[10px] px-2 py-0.5 rounded bg-black/50 text-white">
                You
              </div>
            </div>
          </div>

          {/* Transcript */}
          <div className="max-h-56 overflow-y-auto space-y-2 rounded-xl border bg-background/60 p-3">
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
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
                    {m.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {loading && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                <span className="ml-1">{t[lang].doctorThinking ?? "Doctor is thinking..."}</span>
              </div>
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
              disabled={loading}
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
            <Button onClick={sendTyped} disabled={loading || !typed.trim()} size="icon" className="rounded-full shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex justify-end">
            <Button variant="destructive" size="sm" className="rounded-full gap-1" onClick={endCall}>
              <X className="h-3.5 w-3.5" /> {t[lang].endCall ?? "End call"}
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
