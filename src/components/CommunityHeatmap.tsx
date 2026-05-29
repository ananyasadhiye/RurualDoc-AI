import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Activity, AlertCircle } from "lucide-react";
import { PHCS } from "@/lib/phc-data";
import type { Lang } from "@/lib/i18n";

// Local "community" reporting using localStorage so the feature works without backend.
// In production this would post to Supabase symptom_reports table.
const KEY = "ruraldoc.reports";

export type Report = { id: string; district: string; symptom: string; severity: string; created_at: number };

export function recordReport(district: string, symptom: string, severity: string) {
  if (typeof window === "undefined") return;
  try {
    const list: Report[] = JSON.parse(localStorage.getItem(KEY) || "[]");
    list.unshift({ id: crypto.randomUUID(), district, symptom, severity, created_at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 500)));
  } catch {}
}

const TXT: Record<Lang, Record<string,string>> = {
  en:{title:"Community Health Map",sub:"Anonymous symptom reports across Karnataka districts.",d7:"Last 7 days",d30:"Last 30 days",legend:"Cases",outbreak:"Possible outbreak alert",empty:"No community reports yet. Use the symptom checker to contribute anonymously."},
  kn:{title:"ಸಮುದಾಯ ಆರೋಗ್ಯ ನಕ್ಷೆ",sub:"ಕರ್ನಾಟಕದಾದ್ಯಂತ ಅನಾಮಧೇಯ ವರದಿಗಳು.",d7:"ಕಳೆದ 7 ದಿನ",d30:"ಕಳೆದ 30 ದಿನ",legend:"ಪ್ರಕರಣ",outbreak:"ಸಂಭವನೀಯ ಸಾಂಕ್ರಾಮಿಕ",empty:"ಯಾವುದೇ ವರದಿ ಇಲ್ಲ."},
  te:{title:"కమ్యూనిటీ హెల్త్ మ్యాప్",sub:"కర్ణాటకలో అనామక లక్షణ నివేదికలు.",d7:"గత 7 రోజులు",d30:"గత 30 రోజులు",legend:"కేసులు",outbreak:"సంభావ్య వ్యాప్తి హెచ్చరిక",empty:"నివేదికలు లేవు."},
  hi:{title:"समुदाय स्वास्थ्य मानचित्र",sub:"कर्नाटक भर में अनाम लक्षण रिपोर्ट।",d7:"पिछले 7 दिन",d30:"पिछले 30 दिन",legend:"मामले",outbreak:"संभावित प्रकोप चेतावनी",empty:"कोई रिपोर्ट नहीं।"},
};

// Karnataka rough bounding box for SVG projection
const BBOX = { minLat: 11.5, maxLat: 18.5, minLng: 74.0, maxLng: 78.6 };

export function CommunityHeatmap({ lang }: { lang: Lang }) {
  const tx = TXT[lang];
  const [reports, setReports] = useState<Report[]>([]);
  const [range, setRange] = useState<7|30>(7);

  useEffect(() => {
    const load = () => { try { setReports(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} };
    load();
    const i = setInterval(load, 5000);
    return () => clearInterval(i);
  }, []);

  const cutoff = Date.now() - range * 86400_000;
  const filtered = reports.filter(r => r.created_at >= cutoff);

  // Aggregate by district
  const counts = useMemo(() => {
    const m = new Map<string, { total: number; top: Map<string, number> }>();
    filtered.forEach(r => {
      const e = m.get(r.district) || { total: 0, top: new Map() };
      e.total++;
      e.top.set(r.symptom, (e.top.get(r.symptom) || 0) + 1);
      m.set(r.district, e);
    });
    return m;
  }, [filtered]);

  // Outbreak detection
  const outbreaks: { district: string; symptom: string; count: number }[] = [];
  counts.forEach((v, district) => {
    v.top.forEach((c, sym) => { if (c > 10) outbreaks.push({ district, symptom: sym, count: c }); });
  });

  // District -> approx lat/lng (use first PHC in that district)
  const distCoords = new Map<string, { lat: number; lng: number }>();
  PHCS.forEach(p => { if (!distCoords.has(p.district)) distCoords.set(p.district, { lat: p.lat, lng: p.lng }); });

  const project = (lat: number, lng: number) => ({
    x: ((lng - BBOX.minLng) / (BBOX.maxLng - BBOX.minLng)) * 100,
    y: (1 - (lat - BBOX.minLat) / (BBOX.maxLat - BBOX.minLat)) * 100,
  });

  return (
    <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
      className="rounded-3xl border gradient-card p-6 shadow-soft space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2"><Activity className="h-5 w-5 text-primary"/>{tx.title}</h3>
          <p className="text-sm text-muted-foreground">{tx.sub}</p>
          <p className="text-xs text-muted-foreground italic mt-0.5">
            {lang === "kn" ? "ವರದಿಗಳು ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಸಂಗ್ರಹಿಸಲಾಗಿದೆ"
              : lang === "te" ? "నివేదికలు ఈ పరికరంలో మాత్రమే నిల్వ చేయబడతాయి"
              : lang === "hi" ? "रिपोर्ट केवल इस डिवाइस पर संग्रहीत हैं"
              : "Reports are stored on this device only"}
          </p>
        </div>
        <div className="inline-flex rounded-full border bg-background/60 p-1">
          {([7,30] as const).map(d => (
            <button key={d} onClick={()=>setRange(d)}
              className={`px-3 py-1.5 text-xs rounded-full ${range===d?"bg-primary text-primary-foreground":"text-muted-foreground"}`}>
              {d===7?tx.d7:tx.d30}
            </button>
          ))}
        </div>
      </div>

      {outbreaks.length > 0 && (
        <div className="space-y-1.5">
          {outbreaks.map((o, i) => (
            <div key={i} className="rounded-full bg-emergency/15 border border-emergency/40 text-emergency px-3 py-1.5 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5"/>{tx.outbreak}: {o.district} — {o.symptom} ({o.count})
            </div>
          ))}
        </div>
      )}

      {/* Karnataka SVG map */}
      <div className="relative aspect-[4/5] sm:aspect-[5/4] w-full rounded-2xl border bg-gradient-to-br from-primary/5 to-secondary/5 overflow-hidden">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <rect width="100" height="100" fill="url(#grid)" opacity="0.3"/>
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.1" className="text-primary"/>
            </pattern>
          </defs>
          {/* PHC dots (faint) */}
          {PHCS.map(p => {
            const { x, y } = project(p.lat, p.lng);
            return <circle key={p.id} cx={x} cy={y} r="0.5" fill="currentColor" className="text-muted-foreground" opacity="0.4"/>;
          })}
          {/* Report bubbles */}
          {Array.from(counts.entries()).map(([dist, v]) => {
            const c = distCoords.get(dist); if (!c) return null;
            const { x, y } = project(c.lat, c.lng);
            const opacity = v.total >= 10 ? 0.9 : v.total >= 4 ? 0.5 : 0.25;
            const r = Math.min(8, 2 + v.total * 0.5);
            return (
              <g key={dist}>
                <circle cx={x} cy={y} r={r} fill="#F97316" opacity={opacity}>
                  <title>{dist}: {v.total} reports</title>
                </circle>
                <text x={x} y={y+0.5} textAnchor="middle" fontSize="2" fontWeight="bold" fill="white">{v.total}</text>
              </g>
            );
          })}
        </svg>
        <div className="absolute top-2 left-2 text-[10px] text-muted-foreground bg-background/80 backdrop-blur rounded px-2 py-1">
          Karnataka
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 text-xs flex-wrap">
        <span className="font-semibold">{tx.legend}:</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-coral" style={{opacity:0.25}}/>1-3</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-coral" style={{opacity:0.5}}/>4-9</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-coral" style={{opacity:0.9}}/>10+</span>
      </div>

      {filtered.length === 0 && (
        <p className="text-xs text-muted-foreground text-center pt-2">{tx.empty}</p>
      )}
    </motion.div>
  );
}
