import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Baby, CheckCircle2, Bell, Plus, Trash2, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";

const KEY = "ruraldoc.children";

type Child = { id: string; name: string; dob: string };

// NIP schedule (weeks after birth)
const VACCINES: { name: string; week: number }[] = [
  { name: "BCG", week: 0 },
  { name: "OPV-0 + Hep B-0", week: 0 },
  { name: "OPV-1 + Pentavalent-1", week: 6 },
  { name: "OPV-2 + Pentavalent-2", week: 10 },
  { name: "OPV-3 + Pentavalent-3", week: 14 },
  { name: "Measles-Rubella 1", week: 39 }, // 9 months
  { name: "JE-1 / Vit A", week: 39 },
  { name: "DPT booster-1 + OPV booster", week: 72 }, // 16-24 months
  { name: "Measles-Rubella 2", week: 72 },
  { name: "DPT booster-2", week: 260 }, // 5-6 years
];

const TXT: Record<Lang, Record<string, string>> = {
  en: { tab1:"Immunisation", tab2:"MUAC Check", name:"Child name", dob:"Date of birth", add:"Add child", noChildren:"No children added yet.", schedule:"NIP Vaccine Schedule", done:"Done", due:"Due now", upcoming:"Upcoming", remind:"Set reminder", muacTitle:"MUAC Malnutrition Check", muacSub:"Mid-Upper Arm Circumference (cm) for children 6-59 months", measure:"Enter MUAC in cm", result:"Result", normal:"Normal nutrition status — keep up the balanced diet.", mam:"Moderate Acute Malnutrition (MAM) — visit PHC for supplementary feeding.", sam:"Severe Acute Malnutrition (SAM) — URGENT PHC visit required.", phc:"Find nearest PHC" },
  kn: { tab1:"ಲಸಿಕೆ", tab2:"MUAC ಪರಿಶೀಲನೆ", name:"ಮಗುವಿನ ಹೆಸರು", dob:"ಜನ್ಮ ದಿನಾಂಕ", add:"ಸೇರಿಸಿ", noChildren:"ಮಗು ಸೇರಿಸಿಲ್ಲ.", schedule:"ಲಸಿಕೆ ವೇಳಾಪಟ್ಟಿ", done:"ಮುಗಿದಿದೆ", due:"ಈಗ ಬಾಕಿ", upcoming:"ಮುಂಬರುವ", remind:"ನೆನಪು", muacTitle:"MUAC ಅಪೌಷ್ಟಿಕತೆ ಪರಿಶೀಲನೆ", muacSub:"6-59 ತಿಂಗಳ ಮಕ್ಕಳಿಗೆ ಮಧ್ಯ-ಮೇಲಿನ ತೋಳಿನ ಸುತ್ತಳತೆ", measure:"MUAC cm ನಮೂದಿಸಿ", result:"ಫಲಿತಾಂಶ", normal:"ಸಾಮಾನ್ಯ ಪೌಷ್ಟಿಕ ಸ್ಥಿತಿ.", mam:"ಮಧ್ಯಮ ಅಪೌಷ್ಟಿಕತೆ — PHC ಗೆ ಭೇಟಿ ನೀಡಿ.", sam:"ತೀವ್ರ ಅಪೌಷ್ಟಿಕತೆ — ತಕ್ಷಣ PHC ಗೆ ಹೋಗಿ.", phc:"PHC ಹುಡುಕಿ" },
  te: { tab1:"టీకాలు", tab2:"MUAC తనిఖీ", name:"పిల్లల పేరు", dob:"పుట్టిన తేదీ", add:"జోడించు", noChildren:"పిల్లలు లేరు.", schedule:"టీకా షెడ్యూల్", done:"పూర్తయింది", due:"ఇప్పుడు బకాయి", upcoming:"రాబోయే", remind:"రిమైండర్", muacTitle:"MUAC పోషకాహార తనిఖీ", muacSub:"6-59 నెలల పిల్లలకు మధ్య-పైచేయి కొలత", measure:"MUAC cm లో నమోదు చేయండి", result:"ఫలితం", normal:"సాధారణ పోషక స్థితి.", mam:"మధ్యస్థ పోషకాహార లోపం — PHC కి వెళ్లండి.", sam:"తీవ్ర పోషకాహార లోపం — తక్షణం PHC.", phc:"PHC కనుగొనండి" },
  hi: { tab1:"टीकाकरण", tab2:"MUAC जांच", name:"बच्चे का नाम", dob:"जन्म तिथि", add:"जोड़ें", noChildren:"कोई बच्चा नहीं जोड़ा।", schedule:"NIP टीका सूची", done:"पूर्ण", due:"अभी देय", upcoming:"आगामी", remind:"रिमाइंडर", muacTitle:"MUAC कुपोषण जांच", muacSub:"6-59 माह के बच्चों के लिए मध्य-ऊपरी बाजू माप", measure:"MUAC cm में दर्ज करें", result:"परिणाम", normal:"सामान्य पोषण स्थिति।", mam:"मध्यम कुपोषण — PHC जाएं।", sam:"गंभीर कुपोषण — तुरंत PHC जाएं।", phc:"PHC खोजें" },
};

export function ChildHealth({ lang }: { lang: Lang }) {
  const tx = TXT[lang];
  const [tab, setTab] = useState<"vacc"|"muac">("vacc");
  const [children, setChildren] = useState<Child[]>([]);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");

  useEffect(() => { try { setChildren(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} }, []);
  const save = (n: Child[]) => { setChildren(n); localStorage.setItem(KEY, JSON.stringify(n)); };
  const add = () => {
    if (!name.trim() || !dob) return;
    save([{ id: crypto.randomUUID(), name, dob }, ...children]);
    setName(""); setDob("");
  };
  const del = (id: string) => save(children.filter(c => c.id !== id));

  const setReminder = async (vacName: string, dueDate: Date) => {
    if (!("Notification" in window)) { toast.error("Notifications not supported"); return; }
    if (Notification.permission !== "granted") {
      const p = await Notification.requestPermission();
      if (p !== "granted") { toast.error("Allow notifications"); return; }
    }
    const ms = dueDate.getTime() - Date.now();
    if (ms <= 0) {
      new Notification("RuralDoc", { body: `${vacName} is due now.` });
    } else if (ms < 2_147_483_647) {
      setTimeout(() => new Notification("RuralDoc", { body: `${vacName} is due today.` }), ms);
    }
    toast.success("Reminder set");
  };

  return (
    <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:0.3}}
      className="rounded-3xl border gradient-card p-6 shadow-soft space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-xl font-bold flex items-center gap-2"><Baby className="h-5 w-5 text-primary"/>Child Health</h3>
        <div className="inline-flex rounded-full border bg-background/60 p-1">
          {(["vacc","muac"] as const).map((id) => (
            <button key={id} onClick={()=>setTab(id)}
              className={`px-3 py-1.5 text-xs rounded-full ${tab===id?"bg-primary text-primary-foreground":"text-muted-foreground"}`}>
              {id==="vacc"?tx.tab1:tx.tab2}
            </button>
          ))}
        </div>
      </div>

      {tab==="vacc" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input value={name} onChange={(e)=>setName(e.target.value)} placeholder={tx.name} className="rounded-full flex-1 min-w-[140px]"/>
            <Input type="date" value={dob} onChange={(e)=>setDob(e.target.value)} className="rounded-full"/>
            <Button onClick={add} className="rounded-full"><Plus className="h-4 w-4 mr-1"/>{tx.add}</Button>
          </div>
          {children.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-3">{tx.noChildren}</p>
          ) : children.map((c) => <ChildSchedule key={c.id} child={c} tx={tx} onDelete={()=>del(c.id)} onRemind={setReminder} />)}
        </div>
      )}

      {tab==="muac" && <MuacCheck tx={tx} />}
    </motion.div>
  );
}

function ChildSchedule({ child, tx, onDelete, onRemind }: { child: Child; tx: Record<string,string>; onDelete: ()=>void; onRemind: (n:string,d:Date)=>void }) {
  const dobMs = new Date(child.dob).getTime();
  const now = Date.now();
  const schedule = useMemo(() => VACCINES.map(v => {
    const dueAt = dobMs + v.week * 7 * 86400_000;
    const diff = dueAt - now;
    const status: "done"|"due"|"upcoming" = diff < -14*86400_000 ? "done" : diff < 7*86400_000 ? "due" : "upcoming";
    return { ...v, dueAt: new Date(dueAt), status };
  }), [child.dob]);

  return (
    <div className="rounded-2xl border bg-background/60 backdrop-blur p-4 space-y-3">
      <div className="flex justify-between items-center">
        <div>
          <div className="font-bold">{child.name}</div>
          <div className="text-xs text-muted-foreground">DOB: {child.dob}</div>
        </div>
        <button onClick={onDelete} className="text-muted-foreground hover:text-emergency"><Trash2 className="h-4 w-4"/></button>
      </div>
      <div className="space-y-1.5">
        {schedule.map((s) => (
          <div key={s.name} className="flex items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 min-w-0">
              {s.status === "done" && <CheckCircle2 className="h-4 w-4 text-success shrink-0"/>}
              {s.status === "due" && <span className="h-2 w-2 rounded-full bg-emergency animate-pulse shrink-0"/>}
              {s.status === "upcoming" && <span className="h-2 w-2 rounded-full bg-muted shrink-0"/>}
              <span className="truncate">{s.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-xs ${s.status==="due"?"text-emergency font-semibold":"text-muted-foreground"}`}>
                {s.status === "done" ? tx.done : s.dueAt.toLocaleDateString()}
              </span>
              {s.status !== "done" && (
                <button onClick={() => onRemind(s.name, s.dueAt)} className="text-primary hover:underline text-xs flex items-center gap-1">
                  <Bell className="h-3 w-3"/>{tx.remind}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MuacCheck({ tx }: { tx: Record<string,string> }) {
  const [cm, setCm] = useState("");
  const n = parseFloat(cm);
  const cls = isNaN(n) ? null : n >= 13.5 ? "normal" : n >= 11.5 ? "mam" : "sam";
  const color = cls === "normal" ? "bg-success" : cls === "mam" ? "bg-amber-500" : "bg-emergency";
  const msg = cls === "normal" ? tx.normal : cls === "mam" ? tx.mam : cls === "sam" ? tx.sam : "";

  return (
    <div className="space-y-4">
      <div>
        <div className="font-semibold flex items-center gap-2"><Ruler className="h-4 w-4 text-primary"/>{tx.muacTitle}</div>
        <p className="text-xs text-muted-foreground">{tx.muacSub}</p>
      </div>

      {/* Tape illustration */}
      <div className="relative h-10 rounded-full overflow-hidden border flex">
        <div className="flex-1 bg-emergency/70 flex items-center justify-center text-[10px] text-white font-bold">&lt;11.5 SAM</div>
        <div className="flex-1 bg-amber-500/80 flex items-center justify-center text-[10px] text-white font-bold">11.5-13.4 MAM</div>
        <div className="flex-1 bg-success/80 flex items-center justify-center text-[10px] text-white font-bold">≥13.5 Normal</div>
      </div>

      <Input value={cm} onChange={(e)=>setCm(e.target.value)} type="number" step="0.1" placeholder={tx.measure} className="rounded-full"/>

      {cls && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
          className={`rounded-2xl p-4 text-white ${color} ${cls==="sam" ? "animate-pulse" : ""}`}>
          <div className="text-xs uppercase opacity-80">{tx.result}</div>
          <div className="font-bold">{msg}</div>
        </motion.div>
      )}
    </div>
  );
}
