import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Send, Sparkles, Trash2, Hand, Mic, Type, Baby, Check, X, WifiOff } from "lucide-react";
import { triageSymptoms, type TriageResult } from "@/lib/triage.functions";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "./VoiceInput";
import { TriageResultCard } from "./TriageResultCard";
import { BodyPicker } from "./BodyPicker";
import { FamilyProfiles, type FamilyProfile } from "./FamilyProfiles";
import { t, type Lang, LANG_NAME } from "@/lib/i18n";
import { useHistory } from "@/hooks/useHistory";
import { HistoryDrawer } from "./HistoryDrawer";
import { recordReport } from "./CommunityHeatmap";
import { toast } from "sonner";

const COMMON: Record<Lang, { icon: string; label: string }[]> = {
  en: [
    { icon: "🤒", label: "Fever" }, { icon: "😮", label: "Cough" }, { icon: "🤕", label: "Headache" },
    { icon: "💧", label: "Diarrhea" }, { icon: "🔥", label: "Stomach pain" }, { icon: "🩹", label: "Skin rash" },
    { icon: "🐍", label: "Snake bite" }, { icon: "💔", label: "Chest pain" },
  ],
  kn: [
    { icon: "🤒", label: "ಜ್ವರ" }, { icon: "😮", label: "ಕೆಮ್ಮು" }, { icon: "🤕", label: "ತಲೆನೋವು" },
    { icon: "💧", label: "ಭೇದಿ" }, { icon: "🔥", label: "ಹೊಟ್ಟೆ ನೋವು" }, { icon: "🩹", label: "ಚರ್ಮ ದದ್ದು" },
    { icon: "🐍", label: "ಹಾವು ಕಡಿತ" }, { icon: "💔", label: "ಎದೆ ನೋವು" },
  ],
  te: [
    { icon: "🤒", label: "జ్వరం" }, { icon: "😮", label: "దగ్గు" }, { icon: "🤕", label: "తలనొప్పి" },
    { icon: "💧", label: "విరేచనాలు" }, { icon: "🔥", label: "కడుపు నొప్పి" }, { icon: "🩹", label: "చర్మ దద్దుర్లు" },
    { icon: "🐍", label: "పాము కాటు" }, { icon: "💔", label: "ఛాతీ నొప్పి" },
  ],
  hi: [
    { icon: "🤒", label: "बुखार" }, { icon: "😮", label: "खांसी" }, { icon: "🤕", label: "सिरदर्द" },
    { icon: "💧", label: "दस्त" }, { icon: "🔥", label: "पेट दर्द" }, { icon: "🩹", label: "त्वचा पर चकत्ते" },
    { icon: "🐍", label: "सांप काटा" }, { icon: "💔", label: "छाती में दर्द" },
  ],
};

type Tab = "body" | "voice" | "type";
type ChatMsg = { role: "user" | "assistant"; content: string };

const HIST_PREFIX = "ruraldoc.conv.";

export function SymptomChecker({
  lang, setLang, onResult, onMetaChange,
}: { lang: Lang; setLang: (l: Lang) => void; onResult?: (r: TriageResult | null) => void; onMetaChange?: (meta: { ageGroup: string; duration: string }) => void }) {
  const [tab, setTab] = useState<Tab>("type");
  const [activeProfile, setActiveProfile] = useState<FamilyProfile | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [duration, setDuration] = useState("");
  const [ageGroup, setAgeGroup] = useState<"child" | "adult" | "elderly">("adult");
  const [pregnant, setPregnant] = useState(false);
  const [loading, setLoading] = useState(false);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [result, setResultState] = useState<TriageResult | null>(null);
  const [conversationHistory, setConversationHistory] = useState<ChatMsg[]>([]);
  const [tappedChip, setTappedChip] = useState<string | null>(null);
  const setResult = (r: TriageResult | null) => { setResultState(r); onResult?.(r); };
  const triage = useServerFn(triageSymptoms);
  const { items, add, clear } = useHistory();

  // Sync age group from profile selection
  const onActiveProfile = (p: FamilyProfile | null) => {
    setActiveProfile(p);
    if (p) {
      setAgeGroup(p.ageGroup);
      setPregnant(p.pregnant ?? false);
      // load that profile's saved conversation
      try {
        const raw = localStorage.getItem(HIST_PREFIX + p.id);
        setConversationHistory(raw ? JSON.parse(raw) : []);
      } catch { setConversationHistory([]); }
    }
  };

  const persistHistory = (h: ChatMsg[]) => {
    if (!activeProfile) return;
    try { localStorage.setItem(HIST_PREFIX + activeProfile.id, JSON.stringify(h.slice(-10))); }
    catch { /* ignore */ }
  };

  const toggleChip = (label: string) => {
    setTappedChip(label);
    setTimeout(() => setTappedChip(null), 350);
    setSelectedChips((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const removeChip = (label: string) =>
    setSelectedChips((prev) => prev.filter((x) => x !== label));

  const appendVoice = useCallback(
    (s: string) => setSymptoms((prev) => (prev ? `${prev}, ${s}` : s)),
    [],
  );

  // Notify parent of meta changes (lifts ageGroup/duration up for PHC referral)
  useEffect(() => {
    onMetaChange?.({ ageGroup, duration });
  }, [ageGroup, duration, onMetaChange]);

  // Auto language detection (debounced) from typed input
  useEffect(() => {
    if (!symptoms) return;
    const handle = setTimeout(() => {
      let detected: Lang | null = null;
      if (/[\u0C80-\u0CFF]/.test(symptoms)) detected = "kn";
      else if (/[\u0C00-\u0C7F]/.test(symptoms)) detected = "te";
      else if (/[\u0900-\u097F]/.test(symptoms)) detected = "hi";
      if (detected && detected !== lang) {
        setLang(detected);
        toast.success(`Language detected: ${LANG_NAME[detected]}`);
      }
    }, 600);
    return () => clearTimeout(handle);
  }, [symptoms, lang, setLang]);

  const combinedSymptoms = useMemo(() => {
    const chips = selectedChips.join(", ");
    const text = symptoms.trim();
    return [chips, text].filter(Boolean).join(", ");
  }, [selectedChips, symptoms]);

  const runWith = async (s: string, extraNote?: string) => {
    if (s.length < 2) {
      toast.error(lang === "kn" ? "ಲಕ್ಷಣಗಳನ್ನು ನಮೂದಿಸಿ" : "Please enter symptoms");
      return;
    }
    // Offline fallback: return last cached result with banner
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      try {
        const cached = localStorage.getItem("ruraldoc.lastResult");
        if (cached) {
          setResult(JSON.parse(cached));
          toast.warning("You're offline — showing last saved guidance.");
          return;
        }
      } catch {}
      toast.error("You're offline. Please connect to get AI guidance.");
      return;
    }
    const isFollowUp = !!extraNote;
    isFollowUp ? setFollowUpLoading(true) : setLoading(true);
    try {
      const r = await triage({
        data: {
          symptoms: extraNote ? `${extraNote}: ${s}` : s,
          language: lang,
          ageGroup, duration, pregnant,
          history: conversationHistory,
        },
      });
      setResult(r);
      try { localStorage.setItem("ruraldoc.lastResult", JSON.stringify(r)); } catch {}
      // Auto-report to community heatmap
      try {
        const firstSym = (selectedChips[0] || s.split(/[,\s]/)[0] || "general").slice(0, 40);
        recordReport("Karnataka", firstSym, r.severity);
      } catch {}
      const nextHistory: ChatMsg[] = [
        ...conversationHistory,
        { role: "user" as const, content: extraNote ? `${extraNote}: ${s}` : s },
        { role: "assistant" as const, content: JSON.stringify({ severity: r.severity, summary: r.summary }) },
      ].slice(-10);

      setConversationHistory(nextHistory);
      persistHistory(nextHistory);
      add({
        id: crypto.randomUUID(), date: Date.now(),
        symptoms: extraNote ? `${extraNote}: ${s}` : s,
        language: lang, result: r,
      });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to analyze");
    } finally {
      setLoading(false);
      setFollowUpLoading(false);
    }
  };

  const run = () => runWith(combinedSymptoms);

  const handleDoctorChat = async (userMessage: string) => {
    setFollowUpLoading(true);
    const newHistory: ChatMsg[] = [
      ...conversationHistory,
      { role: "user", content: userMessage },
    ];
    setConversationHistory(newHistory);
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 400,
          temperature: 0.7,
          messages: [
            {
              role: "system",
              content: `You are Dr. Arogya, a warm and caring rural health assistant in India. The patient has these symptoms: ${combinedSymptoms}. Triage result: ${result ? result.severity + " - " + result.summary : "unknown"}. Have a natural caring conversation like a real doctor would. Ask one follow-up question at a time. Give simple practical advice in plain words. Always respond in the same language the patient writes in. Be warm and reassuring. Never prescribe specific drugs by name. Keep replies under 3 sentences. Address the patient directly and personally.`,
            },
            ...newHistory.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });
      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content ?? "I am here to help. Can you tell me more about how you are feeling?";
      const finalHistory: ChatMsg[] = [
        ...newHistory,
        { role: "assistant", content: reply },
      ];
      setConversationHistory(finalHistory);
      persistHistory(finalHistory);
    } catch (e) {
      toast.error("Doctor is unavailable right now. Please try again.");
    } finally {
      setFollowUpLoading(false);
    }
  };

  const tabs: { id: Tab; icon: any; label: string }[] = [
    { id: "body", icon: Hand, label: t[lang].tapBody },
    { id: "voice", icon: Mic, label: t[lang].voice },
    { id: "type", icon: Type, label: t[lang].text },
  ];

  return (
    <div className="space-y-6" style={{ fontFeatureSettings: '"kern" 1' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" /> {t[lang].startCta}
          {activeProfile && (
            <span className="text-sm font-normal text-muted-foreground">· {activeProfile.name}</span>
          )}
        </h2>
        <HistoryDrawer lang={lang} items={items} onClear={clear}
          onSelect={(it) => { setSymptoms(it.symptoms); setResult(it.result); setLang(it.language as Lang); }} />
      </div>

      <FamilyProfiles lang={lang} onActive={onActiveProfile} />

      <motion.div layout className="rounded-3xl border gradient-card p-6 shadow-soft space-y-4 hover-lift">
        {/* Tabs */}
        <div className="inline-flex rounded-full border bg-background/60 backdrop-blur p-1 w-full sm:w-auto">
          {tabs.map((tb) => (
            <button key={tb.id} onClick={() => setTab(tb.id)}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
                tab === tb.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
              }`}>
              <tb.icon className="h-4 w-4" /> {tb.label}
            </button>
          ))}
        </div>

        {tab === "body" && <BodyPicker lang={lang} onPick={appendVoice} />}

        {tab === "voice" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <VoiceInput lang={lang} onTranscript={(txt) => appendVoice(txt)} />
            <p className="text-xs text-muted-foreground">{t[lang].placeholder}</p>
          </div>
        )}

        {tab === "type" && (
          <Textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)}
            placeholder={t[lang].placeholder} rows={4} className="resize-none rounded-2xl text-base" />
        )}

        {/* Quick-add icon chips */}
        <div className="flex flex-wrap gap-2">
          {COMMON[lang].map((s) => {
            const active = selectedChips.includes(s.label);
            const flashing = tappedChip === s.label;
            return (
              <motion.button
                key={s.label}
                type="button"
                onClick={() => toggleChip(s.label)}
                animate={flashing ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-primary/10"
                }`}
              >
                <span aria-hidden>{s.icon}</span> {s.label}
                <AnimatePresence>
                  {flashing && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-success text-white flex items-center justify-center"
                    >
                      <Check className="h-2.5 w-2.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>

        {/* Selected tag pills */}
        {selectedChips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedChips.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 rounded-full bg-primary/15 text-primary px-3 py-1 text-xs"
              >
                {c}
                <button onClick={() => removeChip(c)} className="hover:bg-primary/20 rounded-full">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className="text-xs mb-1 block">{t[lang].age}</Label>
            <div className="inline-flex rounded-full border bg-background p-1 w-full">
              {(["child", "adult", "elderly"] as const).map((a) => (
                <button key={a} onClick={() => setAgeGroup(a)}
                  className={`flex-1 text-xs py-1.5 rounded-full transition-colors ${
                    ageGroup === a ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}>{t[lang][a]}</button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-xs mb-1 block">{t[lang].duration}</Label>
            <Input value={duration} onChange={(e) => setDuration(e.target.value)}
              placeholder={lang === "kn" ? "2 ದಿನ" : "2 days"} className="rounded-full" />
          </div>
        </div>

        <button type="button" onClick={() => setPregnant((v) => !v)}
          className={`w-full sm:w-auto inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
            pregnant ? "bg-emergency/10 border-emergency/40 text-emergency" : "bg-background text-muted-foreground"
          }`}>
          <Baby className="h-4 w-4" />
          {t[lang].pregnant}
          {pregnant && <span className="text-xs opacity-80">· {t[lang].pregnantHint}</span>}
        </button>

        {typeof navigator !== "undefined" && !navigator.onLine && (
          <div className="flex items-center gap-2 rounded-2xl border border-warning/40 bg-warning/10 text-warning px-3 py-2 text-xs">
            <WifiOff className="h-4 w-4" /> You're offline — basic guidance only.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2" role="status" aria-live="polite">
          <Button onClick={run} disabled={loading} size="lg" className="rounded-full shadow-soft gap-2 flex-1 sm:flex-initial">
            {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> {t[lang].analyzing}</>) : (<><Send className="h-4 w-4" /> {t[lang].analyze}</>)}
          </Button>
          {(symptoms || selectedChips.length > 0 || result) && (
            <Button variant="ghost" size="lg"
              onClick={() => { setSymptoms(""); setSelectedChips([]); setResult(null); setDuration(""); }}
              className="rounded-full">
              <Trash2 className="h-4 w-4 mr-1" /> {t[lang].clear}
            </Button>
          )}
        </div>
      </motion.div>

      <section aria-live="polite" aria-label="Triage result">
        {result && (
          <TriageResultCard
            result={result}
            lang={lang}
            meta={{ symptoms: combinedSymptoms, duration, ageGroup, pregnant, phc: null }}
            followUpLoading={followUpLoading}
            history={conversationHistory}
            onFollowUp={handleDoctorChat}
            showAvatar={false}
            patientName={activeProfile?.name}
          />
        )}
      </section>
    </div>
  );
}
