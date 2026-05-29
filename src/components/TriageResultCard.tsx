import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope, HeartPulse, AlertCircle, ListChecks, ArrowRight, AlertTriangle, FileText, Phone, MessageCircle, Loader2, ChevronDown, Copy, Check, Send, Stethoscope as DocIcon } from "lucide-react";
import { DoctorConsult } from "./DoctorConsult";
import { useEffect, useState, useRef } from "react";
import type { TriageResult } from "@/lib/triage.functions";
import { SeverityArc } from "./SeverityArc";
import { ConfidenceBars } from "./ConfidenceBars";
import { PatientSummary, type SummaryMeta } from "./PatientSummary";
import { ReminderPicker } from "./ReminderPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { t, type Lang } from "@/lib/i18n";
import { PHCS } from "@/lib/phc-data";

export type ChatMsg = { role: "user" | "assistant"; content: string };

function Section({
  icon: Icon, title, children, tone = "primary",
}: { icon: any; title: string; children: React.ReactNode; tone?: "primary" | "warning" | "emergency" | "success"; }) {
  const toneCls = {
    primary: "bg-primary/10 text-primary",
    warning: "bg-warning/15 text-warning",
    emergency: "bg-emergency/15 text-emergency",
    success: "bg-success/15 text-success",
  }[tone];
  return (
    <div className="rounded-2xl border bg-background/60 p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className={`rounded-lg p-1.5 ${toneCls}`}><Icon className="h-4 w-4" /></span>
        <h4 className="font-semibold">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function buildWhatsAppMessage(meta: SummaryMeta, result: TriageResult) {
  return `Patient: ${meta.ageGroup}${meta.pregnant ? " (pregnant)" : ""}
Symptoms: ${meta.symptoms}
Duration: ${meta.duration || "n/a"}
Severity: ${result.severity}
RuralDoc AI recommends: ${result.recommendedAction}
Please advise.`;
}

function safeRender(msg: ChatMsg) {
  if (msg.role === "user") return msg.content;
  // Assistant responses may be JSON-encoded summaries
  try {
    const obj = JSON.parse(msg.content);
    if (obj && typeof obj === "object" && obj.summary) {
      return `${obj.severity ? `[${obj.severity}] ` : ""}${obj.summary}`;
    }
  } catch { /* plain text */ }
  return msg.content;
}

export function TriageResultCard({
  result, lang, meta, onFollowUp, followUpLoading, history = [], showAvatar = false, patientName,
}: {
  result: TriageResult;
  lang: Lang;
  meta: SummaryMeta;
  onFollowUp: (q: string) => void;
  followUpLoading?: boolean;
  history?: ChatMsg[];
  showAvatar?: boolean;
  patientName?: string;
}) {
  const [avatarOpen, setAvatarOpen] = useState(showAvatar);
  const [showSummary, setShowSummary] = useState(false);
  const [copied, setCopied] = useState(false);
  const [typed, setTyped] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const showReminder = result.severity === "moderate" || result.severity === "emergency";
  const emergency = result.severity === "emergency";

  useEffect(() => {
    if (emergency && typeof navigator !== "undefined" && navigator.vibrate) {
      try { navigator.vibrate([200, 100, 200]); } catch { /* ignore */ }
    }
  }, [emergency]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [history.length, followUpLoading]);

  const topConf = result.conditions?.[0]?.confidence ?? 0;
  const confLevel = topConf < 40 ? "Low" : topConf <= 70 ? "Medium" : "High";
  const confColor =
    confLevel === "High" ? "text-success" : confLevel === "Medium" ? "text-warning" : "text-muted-foreground";

  const phc = PHCS[0];
  const referralMsg = buildWhatsAppMessage(meta, result);
  const waHref = `https://wa.me/${phc.whatsapp}?text=${encodeURIComponent(referralMsg)}`;

  const copyAll = () => {
    const text = `Severity: ${result.severity}\n${result.summary}\n\nFirst Aid:\n${result.firstAid.join("\n")}\n\nRed Flags:\n${result.redFlags.join("\n")}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sendTyped = () => {
    const q = typed.trim();
    if (!q || followUpLoading) return;
    setTyped("");
    onFollowUp(q);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-3xl border gradient-card p-6 shadow-soft space-y-5 print:hidden pb-24 sm:pb-6"
    >
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
        <button
          onClick={() => {
            const next = !avatarOpen;
            setAvatarOpen(next);
            if (!next && typeof window !== "undefined") window.speechSynthesis?.cancel();
          }}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${avatarOpen ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted"}`}
          aria-pressed={avatarOpen}
        >
          <DocIcon className="h-3.5 w-3.5" /> {t[lang].talkToDoctor ?? "Talk to Dr. Arogya"}
        </button>
        <button
          onClick={copyAll}
          className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          aria-label="Copy triage result"
        >
          {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {avatarOpen && (
          <motion.div
            key="doctor-consult"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <DoctorConsult
              triageResult={result}
              lang={lang}
              history={history}
              onFollowUp={onFollowUp}
              followUpLoading={!!followUpLoading}
              patientName={patientName}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {result.pregnancyDanger && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl bg-emergency text-emergency-foreground p-4 flex items-center gap-3 animate-pulse-ring"
        >
          <AlertTriangle className="h-6 w-6 shrink-0" />
          <p className="font-bold">{t[lang].dangerSign}</p>
        </motion.div>
      )}

      <div
        className={`relative rounded-2xl p-4 ${
          emergency ? "ring-2 ring-emergency animate-pulse" : ""
        }`}
      >
        <SeverityArc severity={result.severity} variant="hero" />
      </div>

      <p className="text-balance text-lg font-medium text-center">{result.summary}</p>

      {result.conditions && result.conditions.length > 0 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <span className="text-muted-foreground">Confidence:</span>
          <span className={`font-bold ${confColor}`}>{confLevel}</span>
          <span className="text-xs text-muted-foreground">({topConf}%)</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-3">
        {/* Causes as chips */}
        <Section icon={Stethoscope} title={t[lang].causes}>
          <div className="flex flex-wrap gap-1.5">
            {result.causes.map((c, i) => (
              <span key={i} className="inline-flex items-center rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 text-xs">
                {c}
              </span>
            ))}
          </div>
        </Section>

        {/* First aid as numbered steps */}
        <Section icon={HeartPulse} title={t[lang].firstAid} tone="success">
          <ol className="space-y-2">
            {result.firstAid.map((c, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="shrink-0 mt-0.5 h-5 w-5 rounded-full bg-success/20 text-success text-[11px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="text-sm">{c}</span>
              </li>
            ))}
          </ol>
        </Section>

        {/* Red flags as alert box */}
        <div className="rounded-2xl border-2 border-emergency/40 bg-emergency/5 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="rounded-lg p-1.5 bg-emergency/15 text-emergency">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <h4 className="font-semibold text-emergency">{t[lang].redFlags}</h4>
          </div>
          <ul className="text-sm space-y-1 list-disc pl-5">
            {result.redFlags.map((c, i) => (<li key={i}>{c}</li>))}
          </ul>
        </div>

        <Section icon={ListChecks} title={t[lang].action} tone="warning">
          <p className="text-sm">{result.recommendedAction}</p>
        </Section>
      </div>

      {result.conditions && result.conditions.length > 0 && (
        <ConfidenceBars conditions={result.conditions} lang={lang} />
      )}

      {/* Follow-up: Collapsible suggestions + chat thread + input */}
      <div className="rounded-2xl border bg-background/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MessageCircle className="h-4 w-4 text-primary" /> Conversation
        </div>

        {result.followUpQuestions?.length > 0 && (
          <Collapsible>
            <CollapsibleTrigger className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              See follow-up questions <ChevronDown className="h-3 w-3" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="flex flex-wrap gap-2 pt-2">
                {result.followUpQuestions.map((q, i) => (
                  <motion.button
                    key={i}
                    whileTap={{ scale: 0.96 }}
                    disabled={followUpLoading}
                    onClick={() => onFollowUp(q)}
                    className="group inline-flex items-center gap-1 rounded-2xl border bg-card px-3 py-2 text-xs hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
                  >
                    {q}
                    <ArrowRight className="h-3 w-3 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </motion.button>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Chat thread */}
        {(history.length > 0 || followUpLoading) && (
          <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl border bg-background/60 p-3">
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
              <div className="flex justify-start">
                <div className="bg-card border rounded-2xl rounded-bl-sm px-3 py-2 inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}

        {/* Typed follow-up input */}
        <div className="flex gap-2">
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendTyped(); } }}
            placeholder="Ask a follow-up question…"
            disabled={followUpLoading}
            className="rounded-full"
          />
          <Button onClick={sendTyped} disabled={followUpLoading || !typed.trim()} size="icon" className="rounded-full shrink-0">
            {followUpLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {showReminder && <ReminderPicker lang={lang} symptoms={meta.symptoms} />}

      <div className="flex flex-wrap gap-2">
        <a href={waHref} target="_blank" rel="noreferrer" className="flex-1 min-w-[200px]">
          <Button variant="outline" className="w-full rounded-full gap-2">
            <MessageCircle className="h-4 w-4 text-success" /> Refer to PHC on WhatsApp
          </Button>
        </a>
        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => setShowSummary((v) => !v)}>
          <FileText className="h-4 w-4" /> {t[lang].exportSummary}
        </Button>
      </div>

      {showSummary && <PatientSummary result={result} meta={meta} lang={lang} />}

      <p className="text-xs italic text-muted-foreground border-t pt-3">⚠ {result.disclaimer}</p>

      {emergency && (
        <div className="sm:static fixed bottom-16 left-3 right-3 sm:bottom-auto sm:left-auto sm:right-auto z-30 sm:z-auto">
          <a href="tel:108" className="block">
            <Button
              className="w-full h-14 rounded-2xl gradient-emergency text-emergency-foreground border-0 shadow-glow gap-2 text-base font-bold animate-pulse"
            >
              <Phone className="h-5 w-5 animate-rock" />
              {t[lang].call108}
            </Button>
          </a>
        </div>
      )}
    </motion.div>
  );
}
