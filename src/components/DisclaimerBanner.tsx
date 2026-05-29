import { AlertTriangle } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";

export function DisclaimerBanner({ lang }: { lang: Lang }) {
  return (
    <div className="rounded-2xl border border-warning/40 bg-warning/10 text-foreground p-3 flex items-start gap-2 text-sm">
      <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
      <p>{t[lang].disclaimer}</p>
    </div>
  );
}