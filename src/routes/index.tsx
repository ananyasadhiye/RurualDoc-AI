import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { SymptomChecker } from "@/components/SymptomChecker";
import { PHCLocator } from "@/components/PHCLocator";
import { FeatureGrid } from "@/components/FeatureGrid";
import { Footer } from "@/components/Footer";
import { PhotoTriage } from "@/components/PhotoTriage";
import { SymptomTimeline } from "@/components/SymptomTimeline";
import { ChildHealth } from "@/components/ChildHealth";
import { AncTracker } from "@/components/AncTracker";
import { AshaWorker } from "@/components/AshaWorker";
import { CommunityHeatmap } from "@/components/CommunityHeatmap";
import { PwaInstall } from "@/components/PwaInstall";
import { BottomNav, type BottomTab } from "@/components/BottomNav";
import { Floating108 } from "@/components/Floating108";
import { OnboardingModal } from "@/components/OnboardingModal";
import { loadLang, saveLang, type Lang } from "@/lib/i18n";
import type { TriageResult } from "@/lib/triage.functions";
import { Stethoscope, Camera, Activity, Baby, Heart, Users, Map, Video } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { VideoCall } from "@/components/VideoCall";
import { Chatbot, ChatbotFab } from "@/components/Chatbot";

const VALID_TABS = ["triage","photo","timeline","child","anc","asha","map","video"] as const;
type TabParam = typeof VALID_TABS[number];

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab: TabParam } => {
    const t = search.tab;
    return { tab: (VALID_TABS as readonly string[]).includes(t as string) ? (t as TabParam) : "triage" };
  },
  head: () => ({
    meta: [
      { title: "RuralDoc AI — Bilingual symptom checker for rural India" },
      { name: "description", content: "AI-powered symptom checker in Kannada, English, Telugu and Hindi. Voice, tap-body or type. Find the nearest PHC and book via WhatsApp." },
      { property: "og:title", content: "RuralDoc AI — Symptom Checker" },
      { property: "og:description", content: "Voice, body-tap, photo or text symptom triage in 4 Indian languages." },
    ],
  }),
  component: Index,
});

type ModuleId = "triage" | "photo" | "timeline" | "child" | "anc" | "asha" | "map" | "video";

const MODULES: { id: ModuleId; icon: any; label: string; desc: string }[] = [
  { id: "triage",   icon: Stethoscope, label: "Triage",        desc: "AI symptom checker" },
  { id: "photo",    icon: Camera,      label: "Photo",         desc: "Wound & rash analysis" },
  { id: "timeline", icon: Activity,    label: "Timeline",      desc: "Symptom history" },
  { id: "child",    icon: Baby,        label: "Child Health",  desc: "Growth & vaccines" },
  { id: "anc",      icon: Heart,       label: "Pregnancy",     desc: "ANC tracker" },
  { id: "asha",     icon: Users,       label: "ASHA Worker",   desc: "Field worker dashboard" },
  { id: "map",      icon: Map,         label: "Community Map", desc: "Village disease map" },
  { id: "video",    icon: Video,       label: "Video",         desc: "Video doctor consultation" },
];

// Map mobile bottom-nav tabs to desktop module ids
const TAB_TO_MOD: Record<BottomTab, ModuleId> = {
  home: "triage",
  locate: "triage", // locate shows PHC alone on mobile
  child: "child",
  community: "map",
  asha: "asha",
};

function Index() {
  const [lang, setLangState] = useState<Lang>("en");
  const { tab: modParam } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const mod = modParam as ModuleId;
  const setMod = (m: ModuleId) => navigate({ search: { tab: m }, replace: false });
  const [tab, setTab] = useState<BottomTab>("home");
  const [ashaCount, setAshaCount] = useState(0);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [triageMeta, setTriageMeta] = useState<{ ageGroup: string; duration: string }>({ ageGroup: "adult", duration: "" });
  const [videoOpen, setVideoOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => { setLangState(loadLang()); }, []);
  const setLang = (l: Lang) => { setLangState(l); saveLang(l); };

  const onTabChange = (t: BottomTab) => {
    setTab(t);
    setMod(TAB_TO_MOD[t]);
  };

  const triageContext = triageResult
    ? {
        severity: triageResult.severity,
        recommendedAction: triageResult.recommendedAction,
        ageGroup: triageMeta.ageGroup,
        duration: triageMeta.duration,
      }
    : undefined;

  const severity = triageResult?.severity;
  const showFloating108 = severity === "emergency"; // also covers "high" if added later

  return (
    <div className="min-h-screen">
      <Toaster richColors closeButton position="top-center" />
      <PwaInstall />
      <OnboardingModal setLang={setLang} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Header lang={lang} setLang={setLang} />
        <main className="space-y-8 pb-24 md:pb-12">
          <Hero lang={lang} />
          <DisclaimerBanner lang={lang} />

          {/* Module switcher — desktop/tablet only */}
          <TooltipProvider delayDuration={200}>
            <div className="hidden md:block sticky top-2 z-30 -mx-2 px-2">
              <div className="flex gap-1.5 overflow-x-auto rounded-full border bg-background/80 backdrop-blur p-1.5 shadow-soft">
                {MODULES.map(m => (
                  <Tooltip key={m.id}>
                    <TooltipTrigger asChild>
                      <button onClick={()=>setMod(m.id)}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                          mod===m.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}>
                        <m.icon className="h-3.5 w-3.5"/>{m.label}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{m.desc}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>
          </TooltipProvider>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${mod}-${tab}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {/* Mobile "locate" tab → PHC only. Desktop ignores tab. */}
              {tab === "locate" ? (
                <div className="md:hidden">
                  <PHCLocator
                    lang={lang}
                    lastSymptoms={triageResult ? "see latest triage" : undefined}
                    triageContext={triageContext}
                  />
                </div>
              ) : null}

              <div className={tab === "locate" ? "hidden md:block" : ""}>
                {mod === "triage" && (
                  <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
                    <SymptomChecker
                      lang={lang}
                      setLang={setLang}
                      onResult={setTriageResult}
                      onMetaChange={setTriageMeta}
                    />
                    <aside className="space-y-6 lg:sticky lg:top-20 hidden md:block">
                      <PHCLocator lang={lang} triageContext={triageContext} />
                    </aside>
                  </div>
                )}
                {mod === "photo" && (
                  <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
                    <PhotoTriage lang={lang} />
                    <aside className="lg:sticky lg:top-20 hidden md:block"><PHCLocator lang={lang} /></aside>
                  </div>
                )}

                {mod === "timeline" && <SymptomTimeline lang={lang} />}
                {mod === "child" && <ChildHealth lang={lang} />}
                {mod === "anc" && <AncTracker lang={lang} />}
                {mod === "asha" && <AshaWorker lang={lang} onCountChange={setAshaCount} />}
                {mod === "map" && <CommunityHeatmap lang={lang} />}
                {mod === "video" && (
                  <div className="rounded-3xl border gradient-card p-6 shadow-soft">
                    <VideoCall phcName="general" lang={lang} onClose={() => setMod("triage")} />
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          <FeatureGrid lang={lang} />
        </main>
        <Footer lang={lang} />
      </div>

      <BottomNav active={tab} onChange={onTabChange} lang={lang} badges={{ asha: ashaCount }} />
      <Floating108 visible={showFloating108} />

      {/* Floating video button, above the 108 button */}
      <motion.button
        onClick={() => setVideoOpen(true)}
        aria-label="Start video consultation"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
        className="fixed right-4 z-50 bottom-[156px] md:bottom-[80px] flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-transform"
      >
        <Video className="h-5 w-5" />
      </motion.button>

      <Sheet open={videoOpen} onOpenChange={setVideoOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[92vh] overflow-y-auto">
          <VideoCall phcName="general" lang={lang} onClose={() => setVideoOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Floating AI chatbot, above the video button */}
      <ChatbotFab open={chatOpen} onClick={() => setChatOpen((v) => !v)} />
      <Chatbot open={chatOpen} onOpenChange={setChatOpen} lang={lang} />
    </div>
  );
}
