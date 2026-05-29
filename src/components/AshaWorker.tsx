import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, Plus, Trash2, AlertTriangle, ClipboardCheck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { VideoCall } from "./VideoCall";
import type { Lang } from "@/lib/i18n";

type Member = { id: string; name: string; age: number; gender: "M"|"F"|"O"; atRisk: boolean; lastVisit?: string };
type Household = { id: string; head: string; village: string; members: Member[] };

const KEY = (worker: string) => `ruraldoc.asha.${worker}`;

export function AshaWorker({ lang, onCountChange }: { lang: Lang; onCountChange?: (n: number) => void }) {
  const [workerId, setWorkerId] = useState<string>("");
  const [input, setInput] = useState("");
  const [houses, setHouses] = useState<Household[]>([]);
  const [head, setHead] = useState(""); const [village, setVillage] = useState("");
  const [hhSel, setHhSel] = useState<string|null>(null);
  const [mName, setMName] = useState(""); const [mAge, setMAge] = useState (""); const [mGender, setMGender] = useState<"M"|"F"|"O">("F");
  const [videoFor, setVideoFor] = useState<{ name: string } | null>(null);

  useEffect(() => {
    const w = localStorage.getItem("ruraldoc.asha.workerId");
    if (w) { setWorkerId(w); loadFor(w); }
  }, []);

  useEffect(() => {
    onCountChange?.(houses.reduce((a, h) => a + h.members.length, 0));
  }, [houses, onCountChange]);

  const loadFor = (w: string) => {
    try { setHouses(JSON.parse(localStorage.getItem(KEY(w)) || "[]")); } catch { setHouses([]); }
  };
  const persist = (n: Household[]) => { setHouses(n); localStorage.setItem(KEY(workerId), JSON.stringify(n)); };
  const login = () => {
    if (!input.trim()) return;
    setWorkerId(input.trim());
    localStorage.setItem("ruraldoc.asha.workerId", input.trim());
    loadFor(input.trim());
  };

  const addHousehold = () => {
    if (!head.trim() || !village.trim()) return;
    persist([{ id: crypto.randomUUID(), head, village, members: [] }, ...houses]);
    setHead(""); setVillage("");
  };
  const delHousehold = (id: string) => persist(houses.filter(h => h.id !== id));
  const addMember = (hhid: string) => {
    if (!mName.trim() || !mAge) return;
    persist(houses.map(h => h.id === hhid
      ? { ...h, members: [...h.members, { id: crypto.randomUUID(), name: mName, age: +mAge, gender: mGender, atRisk: false }] }
      : h));
    setMName(""); setMAge("");
  };
  const toggleRisk = (hhid: string, mid: string) => persist(houses.map(h => h.id === hhid
    ? { ...h, members: h.members.map(m => m.id === mid ? { ...m, atRisk: !m.atRisk } : m) }
    : h));
  const logVisit = (hhid: string, mid: string) => persist(houses.map(h => h.id === hhid
    ? { ...h, members: h.members.map(m => m.id === mid ? { ...m, lastVisit: new Date().toISOString().slice(0,10) } : m) }
    : h));
  const logout = () => { localStorage.removeItem("ruraldoc.asha.workerId"); setWorkerId(""); setHouses([]); };

  // Stats
  const totalHouseholds = houses.length;
  const totalMembers = houses.reduce((a, h) => a + h.members.length, 0);
  const atRiskCount = houses.reduce((a, h) => a + h.members.filter(m => m.atRisk).length, 0);
  const pendingVisits = houses.reduce((a, h) => a + h.members.filter(m => !m.lastVisit).length, 0);
  const immunDue = houses.reduce((a, h) => a + h.members.filter(m => m.age < 5).length, 0);

  if (!workerId) {
    return (
      <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
        className="rounded-3xl border gradient-card p-6 shadow-soft max-w-md mx-auto space-y-4">
        <h2 className="text-2xl font-bold flex items-center gap-2"><Users className="h-5 w-5 text-primary"/>ASHA Worker Login</h2>
        <p className="text-sm text-muted-foreground">Enter your worker ID to start a household register. Data stays on this device.</p>
        <Input value={input} onChange={(e)=>setInput(e.target.value)} placeholder="Worker ID (e.g. ASHA-1234)" className="rounded-full"/>
        <Button onClick={login} className="w-full rounded-full">Continue</Button>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold flex items-center gap-2"><Users className="h-5 w-5 text-primary"/>ASHA Dashboard <span className="text-sm font-normal text-muted-foreground">— {workerId}</span></h2>
        <Button variant="outline" onClick={logout} className="rounded-full">Switch worker</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Households" value={totalHouseholds} />
        <Stat label="Members" value={totalMembers} />
        <Stat label="Pending visits" value={pendingVisits} accent="amber" />
        <Stat label="At-risk" value={atRiskCount} accent="emergency" />
      </div>

      <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
        className="rounded-3xl border gradient-card p-6 shadow-soft space-y-3">
        <h3 className="font-bold">Add household</h3>
        <div className="flex flex-wrap gap-2">
          <Input value={head} onChange={(e)=>setHead(e.target.value)} placeholder="Head of household" className="rounded-full flex-1 min-w-[140px]"/>
          <Input value={village} onChange={(e)=>setVillage(e.target.value)} placeholder="Village" className="rounded-full flex-1 min-w-[140px]"/>
          <Button onClick={addHousehold} className="rounded-full"><Plus className="h-4 w-4 mr-1"/>Add</Button>
        </div>
      </motion.div>

      {houses.length === 0 && <p className="text-sm text-muted-foreground text-center">No households yet.</p>}

      {houses.map((h) => (
        <motion.div key={h.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
          className="rounded-3xl border bg-background/60 backdrop-blur p-5 space-y-3">
          <div className="flex justify-between items-start gap-2 flex-wrap">
            <div>
              <div className="font-bold">{h.head}</div>
              <div className="text-xs text-muted-foreground">{h.village} · {h.members.length} member(s)</div>
            </div>
            <button onClick={()=>delHousehold(h.id)} className="text-muted-foreground hover:text-emergency"><Trash2 className="h-4 w-4"/></button>
          </div>

          {h.members.length > 0 && (
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr><th className="text-left py-1">Name</th><th>Age</th><th>Gender</th><th>Last visit</th><th className="text-right">Actions</th></tr>
              </thead>
              <tbody>
                {h.members.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="py-1.5">{m.name}{m.atRisk && <AlertTriangle className="inline h-3 w-3 text-emergency ml-1"/>}</td>
                    <td className="text-center">{m.age}</td>
                    <td className="text-center">{m.gender}</td>
                    <td className="text-center text-xs">{m.lastVisit || "—"}</td>
                    <td className="text-right space-x-2">
                      <button onClick={()=>logVisit(h.id, m.id)} className="text-primary text-xs hover:underline" aria-label={`Log visit for ${m.name}`}><ClipboardCheck className="inline h-3 w-3"/> Visit</button>
                      <button onClick={()=>toggleRisk(h.id, m.id)} className="text-emergency text-xs hover:underline">{m.atRisk?"Clear":"Flag"}</button>
                      <button onClick={()=>setVideoFor({ name: `${h.head}-${m.name}` })} className="text-primary text-xs hover:underline" aria-label={`Video call ${m.name}`}><Video className="inline h-3 w-3"/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {hhSel === h.id ? (
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Input value={mName} onChange={(e)=>setMName(e.target.value)} placeholder="Name" className="rounded-full flex-1 min-w-[120px]"/>
              <Input value={mAge} onChange={(e)=>setMAge(e.target.value)} type="number" placeholder="Age" className="rounded-full w-24"/>
              <select value={mGender} onChange={(e)=>setMGender(e.target.value as any)} className="rounded-full border bg-background px-3 text-sm">
                <option value="F">F</option><option value="M">M</option><option value="O">Other</option>
              </select>
              <Button onClick={()=>addMember(h.id)} size="sm" className="rounded-full">Add</Button>
              <Button onClick={()=>setHhSel(null)} size="sm" variant="ghost" className="rounded-full">Done</Button>
            </div>
          ) : (
            <Button onClick={()=>setHhSel(h.id)} size="sm" variant="outline" className="rounded-full"><Plus className="h-3 w-3 mr-1"/>Add member</Button>
          )}
        </motion.div>
      ))}

      <Sheet open={!!videoFor} onOpenChange={(v) => !v && setVideoFor(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[92vh] overflow-y-auto">
          {videoFor && (
            <VideoCall phcName={videoFor.name} patientName={videoFor.name} lang={lang} onClose={() => setVideoFor(null)} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: "amber"|"emergency" }) {
  const cls = accent === "amber" ? "from-amber-500/20 to-amber-500/5"
    : accent === "emergency" ? "from-emergency/20 to-emergency/5"
    : "from-primary/20 to-primary/5";
  return (
    <div className={`rounded-2xl border bg-gradient-to-br ${cls} p-3`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}
