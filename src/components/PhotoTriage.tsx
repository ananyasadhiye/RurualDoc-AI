import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Camera, Loader2, Phone, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { photoTriage, type PhotoTriageResult } from "@/lib/photo-triage.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";

const TXT: Record<Lang, Record<string,string>> = {
  en: { title:"Photo Triage", sub:"Wound, rash or skin issue? Take a clear photo.", upload:"Take / Upload photo", analyze:"Analyze photo", analyzing:"Analyzing image…", desc:"Describe (optional)", mild:"Mild", moderate:"Moderate", severe:"Severe", action:"Action", warn:"Watch for", call108:"Call 108", clear:"Clear" },
  kn: { title:"ಫೋಟೋ ಪರಿಶೀಲನೆ", sub:"ಗಾಯ ಅಥವಾ ದದ್ದು? ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆಯಿರಿ.", upload:"ಫೋಟೋ ಅಪ್‌ಲೋಡ್", analyze:"ವಿಶ್ಲೇಷಿಸಿ", analyzing:"ಪರಿಶೀಲಿಸುತ್ತಿದೆ…", desc:"ವಿವರಣೆ", mild:"ಸೌಮ್ಯ", moderate:"ಮಧ್ಯಮ", severe:"ತೀವ್ರ", action:"ಕ್ರಮ", warn:"ಎಚ್ಚರಿಕೆ", call108:"108 ಕರೆ", clear:"ಅಳಿಸಿ" },
  te: { title:"ఫోటో తనిఖీ", sub:"గాయం లేదా దద్దుర్లు? స్పష్టమైన ఫోటో తీయండి.", upload:"ఫోటో అప్‌లోడ్", analyze:"విశ్లేషించు", analyzing:"విశ్లేషిస్తోంది…", desc:"వివరణ", mild:"తక్కువ", moderate:"మధ్యస్థ", severe:"తీవ్ర", action:"చర్య", warn:"హెచ్చరిక", call108:"108 కాల్", clear:"క్లియర్" },
  hi: { title:"फोटो जांच", sub:"घाव या रैश? साफ़ फोटो लें।", upload:"फोटो अपलोड", analyze:"विश्लेषण", analyzing:"जांच हो रही है…", desc:"विवरण", mild:"हल्का", moderate:"मध्यम", severe:"गंभीर", action:"कार्रवाई", warn:"सावधान", call108:"108 कॉल", clear:"हटाएं" },
};

export function PhotoTriage({ lang }: { lang: Lang }) {
  const f = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<string | null>(null);
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<PhotoTriageResult | null>(null);
  const triage = useServerFn(photoTriage);
  const tx = TXT[lang];

  const onFile = async (file: File) => {
    if (file.size > 6_000_000) { toast.error("Image too large (max 6MB)"); return; }
    const reader = new FileReader();
    reader.onload = () => setImg(reader.result as string);
    reader.readAsDataURL(file);
    setRes(null);
  };

  const analyze = async () => {
    if (!img) return;
    setBusy(true);
    try {
      const r = await triage({ data: { imageDataUrl: img, description: desc, language: lang } });
      setRes(r);
      if (r.severity === "severe" && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([200,100,200]);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    } finally { setBusy(false); }
  };

  const sevColor = res?.severity === "severe" ? "bg-emergency text-white"
    : res?.severity === "moderate" ? "bg-amber-500 text-white"
    : "bg-success text-white";

  return (
    <motion.div initial={{opacity:0, y:12}} animate={{opacity:1, y:0}} transition={{duration:0.3}}
      className="rounded-3xl border gradient-card p-6 shadow-soft space-y-4">
      <div>
        <h3 className="text-xl font-bold flex items-center gap-2"><Camera className="h-5 w-5 text-primary"/>{tx.title}</h3>
        <p className="text-sm text-muted-foreground">{tx.sub}</p>
      </div>

      <input ref={f} type="file" accept="image/*" capture="environment" className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />

      {!img ? (
        <button onClick={() => f.current?.click()}
          className="w-full rounded-2xl border-2 border-dashed border-primary/40 p-8 hover:bg-primary/5 transition flex flex-col items-center gap-2">
          <Camera className="h-8 w-8 text-primary"/>
          <span className="text-sm font-medium">{tx.upload}</span>
        </button>
      ) : (
        <div className="relative">
          <img src={img} alt="upload" className="w-full max-h-72 object-contain rounded-2xl border"/>
          <button onClick={() => { setImg(null); setRes(null); }}
            className="absolute top-2 right-2 rounded-full bg-background/80 backdrop-blur p-1.5 hover:bg-background">
            <X className="h-4 w-4"/>
          </button>
        </div>
      )}

      {img && (
        <>
          <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2}
            placeholder={tx.desc} className="rounded-2xl resize-none"/>
          <Button onClick={analyze} disabled={busy} className="w-full rounded-full">
            {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin"/>{tx.analyzing}</> : tx.analyze}
          </Button>
        </>
      )}

      {res && (
        <motion.div initial={{opacity:0, y:8}} animate={{opacity:1, y:0}}
          className="rounded-2xl border bg-background/60 backdrop-blur p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${sevColor} ${res.severity==="severe" ? "animate-pulse" : ""}`}>
              {tx[res.severity]}
            </span>
          </div>
          <p className="text-sm">{res.appearance}</p>
          <div>
            <div className="text-xs font-semibold text-muted-foreground mb-1">{tx.action}</div>
            <div className="text-sm">{res.action}</div>
          </div>
          {res.warnings.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-muted-foreground mb-1">{tx.warn}</div>
              <ul className="text-sm list-disc pl-5 space-y-0.5">{res.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul>
            </div>
          )}
          {res.severity === "severe" && (
            <a href="tel:108" className="inline-flex items-center gap-2 rounded-full bg-emergency text-white px-4 py-2 text-sm font-semibold animate-pulse">
              <Phone className="h-4 w-4"/>{tx.call108}
            </a>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
