import { Home, MapPin, Baby, Map as MapIcon, Users } from "lucide-react";
import { motion } from "framer-motion";
import type { Lang } from "@/lib/i18n";

export type BottomTab = "home" | "locate" | "child" | "community" | "asha";

const TABS: { id: BottomTab; icon: any }[] = [
  { id: "home", icon: Home },
  { id: "locate", icon: MapPin },
  { id: "child", icon: Baby },
  { id: "community", icon: MapIcon },
  { id: "asha", icon: Users },
];

const NAV_LABELS: Record<BottomTab, Record<Lang, string>> = {
  home:      { en: "Home",      kn: "ಮುಖ್ಯ",  te: "హోమ్",    hi: "होम" },
  locate:    { en: "Locate",    kn: "ಹುಡುಕು", te: "వెతకు",   hi: "खोजें" },
  child:     { en: "Child",     kn: "ಮಕ್ಕಳು", te: "పిల్లలు", hi: "बच्चे" },
  community: { en: "Community", kn: "ಸಮುದಾಯ", te: "సమాజం",   hi: "समुदाय" },
  asha:      { en: "ASHA",      kn: "ಆಶಾ",    te: "ఆశా",     hi: "आशा" },
};

export function BottomNav({
  active,
  onChange,
  lang = "en",
  badges,
}: {
  active: BottomTab;
  onChange: (t: BottomTab) => void;
  lang?: Lang;
  badges?: Partial<Record<BottomTab, number>>;
}) {
  const cycle = (dir: 1 | -1) => {
    const idx = TABS.findIndex((t) => t.id === active);
    const next = (idx + dir + TABS.length) % TABS.length;
    onChange(TABS[next].id);
  };

  return (
    <nav
      aria-label="Main navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          const label = NAV_LABELS[tab.id][lang];
          const badge = badges?.[tab.id];
          return (
            <li key={tab.id}>
              <button
                onClick={() => {
                  try { navigator.vibrate?.(28); } catch { /* ignore */ }
                  onChange(tab.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") { e.preventDefault(); cycle(1); }
                  if (e.key === "ArrowLeft")  { e.preventDefault(); cycle(-1); }
                }}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 w-full min-h-[56px] px-1 py-2 text-[11px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="leading-none">{label}</span>
                {badge && badge > 0 ? (
                  <span className="absolute top-1 right-3 min-w-[16px] h-4 rounded-full bg-emergency text-white text-[10px] font-bold flex items-center justify-center px-1">
                    {badge}
                  </span>
                ) : null}
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-dot"
                    className="absolute bottom-1 h-1 w-1 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 320, damping: 26 }}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
