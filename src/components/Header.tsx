import { useEffect, useState } from "react";
import { Heart, WifiOff } from "lucide-react";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";
import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";

export function Header({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (typeof navigator === "undefined") return;
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  return (
    <header className="flex items-center justify-between py-4 gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <div className="rounded-2xl gradient-hero p-2 shadow-glow"><Heart className="h-5 w-5 text-white" /></div>
        <div>
          <div className="font-bold text-lg leading-tight">{t[lang].brand}</div>
          <div className="text-xs text-muted-foreground hidden sm:block">KN · EN · TE · HI · Voice · AI</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!online && (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 text-warning border border-warning/30 px-2 py-0.5 text-xs">
            <WifiOff className="h-3 w-3" /> Offline
          </span>
        )}
        <LanguageToggle lang={lang} setLang={setLang} />
        <ThemeToggle />
      </div>
    </header>
  );
}
