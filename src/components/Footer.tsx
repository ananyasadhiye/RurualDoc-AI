import { Heart } from "lucide-react";
import { type Lang } from "@/lib/i18n";

export function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="mt-12 border-t pt-6 pb-10 text-center text-xs text-muted-foreground">
      <div className="flex items-center justify-center gap-1 mb-1">
        Built with <Heart className="h-3 w-3 text-emergency fill-emergency" /> for rural Karnataka
      </div>
      <div>
        {lang === "kn"
          ? "ಇದು ವೈದ್ಯರ ಬದಲಿಯಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭಗಳಲ್ಲಿ 108 ಗೆ ಕರೆ ಮಾಡಿ."
          : "Not a substitute for a doctor. For emergencies dial 108."}
      </div>
    </footer>
  );
}