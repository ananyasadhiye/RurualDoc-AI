import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import type { TriageResult } from "@/lib/triage.functions";
import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";

interface DoctorAvatarProps {
  speaking: boolean;
  lang: Lang;
  result?: TriageResult;
  onEndSpeech?: () => void;
  size?: number;
}

type Mouth = "closed" | "half" | "open";

/**
 * SVG + CSS based Indian-doctor avatar with lip-sync, blink, head-bob,
 * idle breathing and severity-coloured glow. No 3D libs.
 */
export function DoctorAvatar({ speaking, lang, result, size = 180 }: DoctorAvatarProps) {
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [blink, setBlink] = useState(false);

  // Lip-sync — cycle every 120ms while speaking
  useEffect(() => {
    if (!speaking) {
      setMouth("closed");
      return;
    }
    const seq: Mouth[] = ["closed", "half", "open", "half", "closed"];
    let i = 0;
    const id = setInterval(() => {
      setMouth(seq[i % seq.length]);
      i++;
    }, 120);
    return () => clearInterval(id);
  }, [speaking]);

  // Blink every 4s
  useEffect(() => {
    const id = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 140);
    }, 4000);
    return () => clearInterval(id);
  }, []);

  const severity = result?.severity;
  const glow =
    severity === "emergency"
      ? "oklch(0.62 0.22 25)"
      : severity === "moderate"
      ? "oklch(0.78 0.16 75)"
      : severity === "mild"
      ? "oklch(0.72 0.16 150)"
      : "oklch(0.72 0.12 220)";

  const mouthPath =
    mouth === "open"
      ? "M 80 130 Q 100 148 120 130 Q 100 145 80 130 Z"
      : mouth === "half"
      ? "M 82 130 Q 100 140 118 130 Q 100 136 82 130 Z"
      : "M 84 132 Q 100 137 116 132";

  return (
    <div className="relative flex flex-col items-center" style={{ width: size }}>
      {/* Listening rings */}
      <AnimatePresence>
        {!speaking && (
          <>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute rounded-full pointer-events-none"
                style={{
                  width: size,
                  height: size,
                  border: `2px solid ${glow}`,
                  opacity: 0.4,
                }}
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.4, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
              />
            ))}
          </>
        )}
      </AnimatePresence>

      {/* Glow ring */}
      <div
        className="absolute rounded-full"
        style={{
          width: size + 16,
          height: size + 16,
          top: -8,
          background: `radial-gradient(circle, ${glow}33 0%, transparent 70%)`,
          filter: "blur(8px)",
        }}
      />

      {/* Breathing + head bob wrapper */}
      <motion.div
        animate={
          speaking
            ? { y: [0, -3, 0], scale: 1 }
            : { scale: [1, 1.02, 1] }
        }
        transition={
          speaking
            ? { duration: 2, repeat: Infinity, ease: "easeInOut" }
            : { duration: 3, repeat: Infinity, ease: "easeInOut" }
        }
        className="relative"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 200 200" width={size} height={size} className="drop-shadow-xl">
          <defs>
            <radialGradient id="doc-skin" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="oklch(0.82 0.08 50)" />
              <stop offset="100%" stopColor="oklch(0.65 0.09 40)" />
            </radialGradient>
            <linearGradient id="doc-hair" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.18 0.02 30)" />
              <stop offset="100%" stopColor="oklch(0.28 0.03 30)" />
            </linearGradient>
            <linearGradient id="doc-coat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e8edf3" />
            </linearGradient>
            <filter id="doc-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
              <feOffset dx="0" dy="2" />
              <feComponentTransfer><feFuncA type="linear" slope="0.35" /></feComponentTransfer>
              <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* White coat (peeking from bottom) */}
          <path
            d="M 20 175 Q 100 145 180 175 L 180 200 L 20 200 Z"
            fill="url(#doc-coat)"
            stroke="#cdd5df"
            strokeWidth="1.5"
          />
          {/* Coat collar */}
          <path d="M 80 175 L 100 165 L 120 175 L 110 185 L 100 178 L 90 185 Z" fill="#f5f7fa" stroke="#cdd5df" strokeWidth="1" />

          {/* Stethoscope */}
          <path d="M 78 178 Q 70 195 90 198" stroke="#1f2937" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M 122 178 Q 130 195 110 198" stroke="#1f2937" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="100" cy="200" r="5" fill="#374151" stroke="#1f2937" strokeWidth="1" />

          {/* Neck */}
          <rect x="88" y="155" width="24" height="20" fill="url(#doc-skin)" />

          {/* Face */}
          <circle cx="100" cy="100" r="62" fill="url(#doc-skin)" filter="url(#doc-shadow)" />

          {/* Hair */}
          <path
            d="M 42 92 Q 50 50 100 44 Q 152 50 158 92 Q 152 70 140 66 Q 130 76 100 74 Q 70 76 60 66 Q 48 70 42 92 Z"
            fill="url(#doc-hair)"
          />

          {/* Eyebrows */}
          <path d="M 70 88 Q 80 84 90 88" stroke="oklch(0.2 0.02 30)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M 110 88 Q 120 84 130 88" stroke="oklch(0.2 0.02 30)" strokeWidth="2.5" fill="none" strokeLinecap="round" />

          {/* Eyes */}
          <ellipse cx="80" cy="100" rx="5" ry={blink ? 0.5 : 4} fill="#1f2937" />
          <ellipse cx="120" cy="100" rx="5" ry={blink ? 0.5 : 4} fill="#1f2937" />
          {!blink && (
            <>
              <circle cx="81.5" cy="98.5" r="1.3" fill="#fff" />
              <circle cx="121.5" cy="98.5" r="1.3" fill="#fff" />
            </>
          )}

          {/* Nose */}
          <path d="M 100 108 Q 96 120 100 125 Q 104 122 102 125" stroke="oklch(0.55 0.08 40)" strokeWidth="1.5" fill="none" strokeLinecap="round" />

          {/* Mouth (lip-synced) */}
          <path d={mouthPath} fill={mouth === "closed" ? "none" : "#7a1f1f"} stroke="#5a1414" strokeWidth="1.5" strokeLinecap="round" />

          {/* Subtle blush */}
          <circle cx="68" cy="118" r="6" fill="oklch(0.78 0.10 25)" opacity="0.35" />
          <circle cx="132" cy="118" r="6" fill="oklch(0.78 0.10 25)" opacity="0.35" />
        </svg>
      </motion.div>

      {/* Name badge */}
      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-card border px-3 py-1 shadow-sm">
        <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-emergency/15 text-emergency">
          <Plus className="h-3 w-3" strokeWidth={3} />
        </span>
        <span className="text-sm font-semibold">Dr. Arogya</span>
      </div>

      {/* Status badge */}
      <div className="mt-2 h-5 flex items-center">
        {speaking ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-success font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            {t[lang].doctorSpeaking ?? "Speaking..."}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
            Listening
          </span>
        )}
      </div>
    </div>
  );
}
