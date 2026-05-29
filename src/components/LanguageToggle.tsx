import { motion } from "framer-motion";
import type { Lang } from "@/lib/i18n";

const PILLS: { id: Lang; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "kn", label: "ಕ" },
  { id: "te", label: "తె" },
  { id: "hi", label: "हि" },
];

export function LanguageToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border bg-card/60 backdrop-blur p-1 shadow-sm"
      role="radiogroup"
      aria-label="Language"
      style={{ fontFeatureSettings: '"kern" 1' }}
    >
      {PILLS.map((p) => {
        const active = lang === p.id;
        return (
          <motion.button
            key={p.id}
            role="radio"
            aria-checked={active}
            onClick={() => setLang(p.id)}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.15 }}
            className={`min-w-[40px] h-8 px-3 rounded-full text-sm font-semibold transition-colors ${
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-background/60 text-muted-foreground border border-transparent hover:text-foreground"
            }`}
          >
            {p.label}
          </motion.button>
        );
      })}
    </div>
  );
}
