import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, X, Sparkles, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { chatWithBot } from "@/lib/chatbot.functions";
import type { Lang } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string };

const GREETINGS: Record<Lang, string> = {
  en: "Hello! I'm RuralDoc AI. Ask me any health question — I'll answer in simple words.",
  kn: "ನಮಸ್ಕಾರ! ನಾನು RuralDoc AI. ಯಾವುದೇ ಆರೋಗ್ಯ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
  te: "నమస్కారం! నేను RuralDoc AI. ఏదైనా ఆరోగ్య ప్రశ్న అడగండి.",
  hi: "नमस्ते! मैं RuralDoc AI हूँ। कोई भी स्वास्थ्य प्रश्न पूछें।",
};

const PLACEHOLDER: Record<Lang, string> = {
  en: "Type your health question…",
  kn: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ…",
  te: "మీ ఆరోగ్య ప్రశ్న టైప్ చేయండి…",
  hi: "अपना स्वास्थ्य प्रश्न लिखें…",
};

export function Chatbot({
  open,
  onOpenChange,
  lang,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  lang: Lang;
}) {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: GREETINGS[lang] },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chat = useServerFn(chatWithBot);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([{ role: "assistant", content: GREETINGS[lang] }]);
  }, [lang]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const conv = next.filter((m, i) => !(i === 0 && m.role === "assistant"));
      const res = await chat({ data: { messages: conv, language: lang } });
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: e?.message ?? "Something went wrong. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="chat-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-foreground/10 backdrop-blur-[2px] md:hidden"
            onClick={() => onOpenChange(false)}
          />
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="fixed z-50 flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl
                       right-3 left-3 bottom-[88px]
                       md:left-auto md:right-6 md:bottom-[150px] md:w-[380px]
                       h-[70vh] md:h-[560px]"
          >
            {/* Header */}
            <div className="relative flex items-center gap-3 border-b border-border/60 bg-gradient-to-r from-primary to-primary-glow px-4 py-3 text-primary-foreground">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/15 ring-1 ring-primary-foreground/30">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-tight">RuralDoc Assistant</div>
                <div className="text-[11px] opacity-90 flex items-center gap-1">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  Online · For guidance only
                </div>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                aria-label="Close chat"
                className="rounded-full p-1.5 hover:bg-primary-foreground/15 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto bg-gradient-to-b from-background to-muted/40 px-3 py-4 space-y-3"
            >
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-card border border-border text-foreground rounded-bl-md"
                    }`}
                  >
                    {m.content}
                  </div>
                </motion.div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Thinking…
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="border-t border-border/60 bg-card p-2.5 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={PLACEHOLDER[lang]}
                maxLength={1000}
                className="flex-1 rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function ChatbotFab({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      onClick={onClick}
      aria-label={open ? "Close assistant" : "Open assistant"}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.1 }}
      className="fixed right-4 z-50 bottom-[220px] md:bottom-[140px] group"
    >
      <span className="absolute inset-0 rounded-full bg-primary/40 blur-md animate-pulse" />
      <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-glow text-primary-foreground shadow-lg ring-2 ring-background transition group-hover:scale-105">
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
      </span>
    </motion.button>
  );
}