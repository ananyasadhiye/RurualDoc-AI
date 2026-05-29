import { useState } from "react";
import { motion } from "framer-motion";
import { t, type Lang } from "@/lib/i18n";

type Region = "head" | "chest" | "abdomen" | "arm" | "leg" | "back";

const SYMPTOMS: Record<Region, Record<Lang, { icon: string; label: string }[]>> = {
  head: {
    en: [{ icon: "🤕", label: "Headache" }, { icon: "🌡️", label: "Fever" }, { icon: "💫", label: "Dizziness" }, { icon: "👁️", label: "Blurred vision" }, { icon: "👂", label: "Ear pain" }],
    kn: [{ icon: "🤕", label: "ತಲೆನೋವು" }, { icon: "🌡️", label: "ಜ್ವರ" }, { icon: "💫", label: "ತಲೆಸುತ್ತು" }, { icon: "👁️", label: "ಮಂದ ದೃಷ್ಟಿ" }, { icon: "👂", label: "ಕಿವಿ ನೋವು" }],
    te: [{ icon: "🤕", label: "తలనొప్పి" }, { icon: "🌡️", label: "జ్వరం" }, { icon: "💫", label: "మైకము" }, { icon: "👁️", label: "మసక చూపు" }, { icon: "👂", label: "చెవి నొప్పి" }],
    hi: [{ icon: "🤕", label: "सिरदर्द" }, { icon: "🌡️", label: "बुखार" }, { icon: "💫", label: "चक्कर" }, { icon: "👁️", label: "धुंधला दिखना" }, { icon: "👂", label: "कान दर्द" }],
  },
  chest: {
    en: [{ icon: "😮", label: "Cough" }, { icon: "💔", label: "Chest pain" }, { icon: "😤", label: "Breathlessness" }, { icon: "💗", label: "Palpitations" }],
    kn: [{ icon: "😮", label: "ಕೆಮ್ಮು" }, { icon: "💔", label: "ಎದೆ ನೋವು" }, { icon: "😤", label: "ಉಸಿರಾಟ ತೊಂದರೆ" }, { icon: "💗", label: "ಎದೆಬಡಿತ" }],
    te: [{ icon: "😮", label: "దగ్గు" }, { icon: "💔", label: "ఛాతీ నొప్పి" }, { icon: "😤", label: "శ్వాస తీసుకోవడం కష్టం" }, { icon: "💗", label: "గుండె దడ" }],
    hi: [{ icon: "😮", label: "खांसी" }, { icon: "💔", label: "छाती में दर्द" }, { icon: "😤", label: "सांस फूलना" }, { icon: "💗", label: "धड़कन" }],
  },
  abdomen: {
    en: [{ icon: "🤢", label: "Nausea" }, { icon: "🤮", label: "Vomiting" }, { icon: "💧", label: "Diarrhea" }, { icon: "🔥", label: "Stomach pain" }, { icon: "😣", label: "Bloating" }],
    kn: [{ icon: "🤢", label: "ವಾಕರಿಕೆ" }, { icon: "🤮", label: "ವಾಂತಿ" }, { icon: "💧", label: "ಭೇದಿ" }, { icon: "🔥", label: "ಹೊಟ್ಟೆ ನೋವು" }, { icon: "😣", label: "ಉಬ್ಬರ" }],
    te: [{ icon: "🤢", label: "వికారం" }, { icon: "🤮", label: "వాంతులు" }, { icon: "💧", label: "విరేచనాలు" }, { icon: "🔥", label: "కడుపు నొప్పి" }, { icon: "😣", label: "ఉబ్బరం" }],
    hi: [{ icon: "🤢", label: "मतली" }, { icon: "🤮", label: "उल्टी" }, { icon: "💧", label: "दस्त" }, { icon: "🔥", label: "पेट दर्द" }, { icon: "😣", label: "गैस" }],
  },
  arm: {
    en: [{ icon: "💪", label: "Arm pain" }, { icon: "🩹", label: "Cut or wound" }, { icon: "🦴", label: "Joint pain" }, { icon: "✋", label: "Numbness" }],
    kn: [{ icon: "💪", label: "ಕೈ ನೋವು" }, { icon: "🩹", label: "ಗಾಯ" }, { icon: "🦴", label: "ಕೀಲು ನೋವು" }, { icon: "✋", label: "ಮರಗಟ್ಟುವಿಕೆ" }],
    te: [{ icon: "💪", label: "చేయి నొప్పి" }, { icon: "🩹", label: "గాయం" }, { icon: "🦴", label: "కీళ్ల నొప్పి" }, { icon: "✋", label: "తిమ్మిరి" }],
    hi: [{ icon: "💪", label: "बांह में दर्द" }, { icon: "🩹", label: "घाव" }, { icon: "🦴", label: "जोड़ों में दर्द" }, { icon: "✋", label: "सुन्न" }],
  },
  leg: {
    en: [{ icon: "🦵", label: "Leg pain" }, { icon: "🩹", label: "Wound" }, { icon: "🦴", label: "Knee pain" }, { icon: "🐍", label: "Snake bite" }, { icon: "🦟", label: "Insect bite" }],
    kn: [{ icon: "🦵", label: "ಕಾಲು ನೋವು" }, { icon: "🩹", label: "ಗಾಯ" }, { icon: "🦴", label: "ಮಂಡಿ ನೋವು" }, { icon: "🐍", label: "ಹಾವು ಕಡಿತ" }, { icon: "🦟", label: "ಕೀಟ ಕಡಿತ" }],
    te: [{ icon: "🦵", label: "కాలు నొప్పి" }, { icon: "🩹", label: "గాయం" }, { icon: "🦴", label: "మోకాలి నొప్పి" }, { icon: "🐍", label: "పాము కాటు" }, { icon: "🦟", label: "కీటకం కాటు" }],
    hi: [{ icon: "🦵", label: "टांग दर्द" }, { icon: "🩹", label: "घाव" }, { icon: "🦴", label: "घुटने का दर्द" }, { icon: "🐍", label: "सांप काटा" }, { icon: "🦟", label: "कीड़े का काटा" }],
  },
  back: {
    en: [{ icon: "🔥", label: "Back pain" }, { icon: "🌶️", label: "Lower back pain" }, { icon: "🩹", label: "Skin rash" }, { icon: "😣", label: "Stiffness" }],
    kn: [{ icon: "🔥", label: "ಬೆನ್ನು ನೋವು" }, { icon: "🌶️", label: "ಕೆಳಬೆನ್ನು ನೋವು" }, { icon: "🩹", label: "ಚರ್ಮ ದದ್ದು" }, { icon: "😣", label: "ಬಿಗಿತ" }],
    te: [{ icon: "🔥", label: "వెన్ను నొప్పి" }, { icon: "🌶️", label: "నడుము నొప్పి" }, { icon: "🩹", label: "చర్మ దద్దుర్లు" }, { icon: "😣", label: "బిగుసుకుపోవడం" }],
    hi: [{ icon: "🔥", label: "पीठ दर्द" }, { icon: "🌶️", label: "कमर दर्द" }, { icon: "🩹", label: "त्वचा पर चकत्ते" }, { icon: "😣", label: "अकड़न" }],
  },
};

export function BodyPicker({ lang, onPick }: { lang: Lang; onPick: (label: string) => void }) {
  const [side, setSide] = useState<"front" | "back">("front");
  const [region, setRegion] = useState<Region | null>(null);

  const isActive = (r: Region) => region === r;
  const fill = (r: Region) =>
    isActive(r) ? "fill-primary/40 stroke-primary" : "fill-foreground/5 stroke-foreground/30 hover:fill-primary/20";

  const handleRegion = (r: Region) => setRegion(r);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t[lang].selectRegion}</p>
        <div className="inline-flex rounded-full border bg-background p-1">
          {(["front", "back"] as const).map((s) => (
            <button key={s} onClick={() => { setSide(s); setRegion(null); }}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                side === s ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}>
              {s === "front" ? t[lang].bodyFront : t[lang].bodyBack}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[180px_1fr] gap-4 items-start">
        <svg viewBox="0 0 120 240" className="w-full max-w-[180px] mx-auto" role="img" aria-label="Interactive body diagram — tap a region to select symptoms">
          {/* Head */}
          <circle cx="60" cy="22" r="16" className={`cursor-pointer transition ${fill("head")}`} strokeWidth="1.5" onClick={() => handleRegion("head")} />
          {/* Neck */}
          <rect x="54" y="36" width="12" height="8" className="fill-foreground/10 stroke-foreground/30" strokeWidth="1" />
          {/* Torso (chest + abdomen or back) */}
          {side === "front" ? (
            <>
              <path d="M40 44 L80 44 L82 100 L38 100 Z" className={`cursor-pointer transition ${fill("chest")}`} strokeWidth="1.5" onClick={() => handleRegion("chest")} />
              <path d="M38 100 L82 100 L80 140 L40 140 Z" className={`cursor-pointer transition ${fill("abdomen")}`} strokeWidth="1.5" onClick={() => handleRegion("abdomen")} />
            </>
          ) : (
            <path d="M40 44 L80 44 L80 140 L40 140 Z" className={`cursor-pointer transition ${fill("back")}`} strokeWidth="1.5" onClick={() => handleRegion("back")} />
          )}
          {/* Arms */}
          <path d="M40 44 L24 50 L18 100 L26 102 L34 56 Z" className={`cursor-pointer transition ${fill("arm")}`} strokeWidth="1.5" onClick={() => handleRegion("arm")} />
          <path d="M80 44 L96 50 L102 100 L94 102 L86 56 Z" className={`cursor-pointer transition ${fill("arm")}`} strokeWidth="1.5" onClick={() => handleRegion("arm")} />
          {/* Legs */}
          <path d="M40 140 L58 140 L56 220 L44 220 Z" className={`cursor-pointer transition ${fill("leg")}`} strokeWidth="1.5" onClick={() => handleRegion("leg")} />
          <path d="M62 140 L80 140 L76 220 L64 220 Z" className={`cursor-pointer transition ${fill("leg")}`} strokeWidth="1.5" onClick={() => handleRegion("leg")} />
        </svg>
        <div className="space-y-2">
          {region ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap gap-2">
              {SYMPTOMS[region][lang].map((s) => (
                <button key={s.label} onClick={() => onPick(s.label)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-sm hover:bg-primary hover:text-primary-foreground transition-colors">
                  <span aria-hidden>{s.icon}</span> {s.label}
                </button>
              ))}
            </motion.div>
          ) : (
            <p className="text-sm text-muted-foreground italic pt-2">👆 {t[lang].selectRegion}</p>
          )}
        </div>
      </div>
    </div>
  );
}
