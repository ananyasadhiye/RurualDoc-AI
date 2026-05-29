import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Plus, Trash2, FileText, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";

type Entry = { id: string; date: string; symptoms: string; severity: number; notes: string };
const KEY = "ruraldoc.timeline";

const TXT: Record<Lang, Record<string,string>> = {
  en:{title:"Symptom Timeline",sub:"Track how you feel over time.",date:"Date",symp:"Symptoms",sev:"Severity (1-10)",notes:"Notes",add:"Add entry",empty:"No entries yet.",gen:"Generate Doctor Summary",copy:"Copy summary",copied:"Copied!",del:"Delete"},
  kn:{title:"ಲಕ್ಷಣ ಸಮಯರೇಖೆ",sub:"ಸಮಯದೊಂದಿಗೆ ಲಕ್ಷಣಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.",date:"ದಿನಾಂಕ",symp:"ಲಕ್ಷಣಗಳು",sev:"ತೀವ್ರತೆ (1-10)",notes:"ಟಿಪ್ಪಣಿ",add:"ಸೇರಿಸಿ",empty:"ಯಾವುದೇ ನಮೂದು ಇಲ್ಲ.",gen:"ವೈದ್ಯರ ಸಾರಾಂಶ",copy:"ನಕಲಿಸಿ",copied:"ನಕಲಿಸಲಾಗಿದೆ!",del:"ಅಳಿಸಿ"},
  te:{title:"లక్షణ టైమ్‌లైన్",sub:"మీ లక్షణాలను ట్రాక్ చేయండి.",date:"తేదీ",symp:"లక్షణాలు",sev:"తీవ్రత (1-10)",notes:"గమనికలు",add:"జోడించు",empty:"ఎంట్రీలు లేవు.",gen:"వైద్యుని సారాంశం",copy:"కాపీ",copied:"కాపీ చేయబడింది!",del:"తొలగించు"},
  hi:{title:"लक्षण समयरेखा",sub:"समय के साथ अपने लक्षण ट्रैक करें।",date:"तारीख",symp:"लक्षण",sev:"गंभीरता (1-10)",notes:"नोट्स",add:"जोड़ें",empty:"कोई प्रविष्टि नहीं।",gen:"डॉक्टर सारांश",copy:"कॉपी",copied:"कॉपी हो गया!",del:"हटाएं"},
};

export function SymptomTimeline({ lang }: { lang: Lang }) {
  const tx = TXT[lang];
  const [items, setItems] = useState<Entry[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0,10));
  const [symp, setSymp] = useState("");
  const [sev, setSev] = useState(5);
  const [notes, setNotes] = useState("");

  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} }, []);
  const save = (next: Entry[]) => { setItems(next); localStorage.setItem(KEY, JSON.stringify(next)); };

  const add = () => {
    if (!symp.trim()) return;
    const e: Entry = { id: crypto.randomUUID(), date, symptoms: symp.trim(), severity: sev, notes: notes.trim() };
    save([e, ...items]); setSymp(""); setNotes(""); setSev(5);
  };
  const del = (id: string) => save(items.filter(i => i.id !== id));

  const summary = () => {
    if (items.length === 0) return "";
    const lines = ["RuralDoc Symptom Timeline Summary", ""];
    items.slice().reverse().forEach((e) => {
      lines.push(`• ${e.date} — severity ${e.severity}/10 — ${e.symptoms}${e.notes ? ` (note: ${e.notes})` : ""}`);
    });
    return lines.join("\n");
  };
  const copySummary = async () => {
    await navigator.clipboard.writeText(summary());
    toast.success(tx.copied);
  };

  const dotColor = (s: number) => s >= 7 ? "bg-emergency" : s >= 4 ? "bg-amber-500" : "bg-success";

  return (
    <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:0.3}}
      className="rounded-3xl border gradient-card p-6 shadow-soft space-y-5">
      <div>
        <h3 className="text-xl font-bold flex items-center gap-2"><Activity className="h-5 w-5 text-primary"/>{tx.title}</h3>
        <p className="text-sm text-muted-foreground">{tx.sub}</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs block mb-1">{tx.date}</label>
          <Input type="date" value={date} onChange={(e)=>setDate(e.target.value)} className="rounded-full"/>
        </div>
        <div>
          <label className="text-xs block mb-1">{tx.sev}: <b>{sev}</b></label>
          <Slider value={[sev]} onValueChange={(v)=>setSev(v[0])} min={1} max={10} step={1} className="mt-3"/>
        </div>
      </div>
      <Input value={symp} onChange={(e)=>setSymp(e.target.value)} placeholder={tx.symp} className="rounded-full"/>
      <Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={2} placeholder={tx.notes} className="rounded-2xl resize-none"/>
      <Button onClick={add} className="rounded-full"><Plus className="h-4 w-4 mr-1"/>{tx.add}</Button>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">{tx.empty}</p>
      ) : (
        <div className="relative pl-8 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-primary/40">
          {items.map((e) => (
            <motion.div key={e.id} initial={{opacity:0,x:-8}} animate={{opacity:1,x:0}} className="relative">
              <span className={`absolute -left-[22px] top-1 h-4 w-4 rounded-full ${dotColor(e.severity)} ring-2 ring-background`}/>
              <div className="rounded-2xl border bg-background/60 backdrop-blur p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="text-xs text-muted-foreground">{e.date} · {e.severity}/10</div>
                  <button onClick={()=>del(e.id)} className="text-muted-foreground hover:text-emergency"><Trash2 className="h-4 w-4"/></button>
                </div>
                <div className="text-sm font-medium">{e.symptoms}</div>
                {e.notes && <div className="text-xs text-muted-foreground mt-1">{e.notes}</div>}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t">
          <Button onClick={copySummary} variant="outline" className="rounded-full">
            <FileText className="h-4 w-4 mr-1"/>{tx.gen}
          </Button>
          <Button onClick={copySummary} variant="ghost" className="rounded-full">
            <Copy className="h-4 w-4 mr-1"/>{tx.copy}
          </Button>
        </div>
      )}
    </motion.div>
  );
}
