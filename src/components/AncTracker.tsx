import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Calendar, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Lang } from "@/lib/i18n";

const TXT: Record<Lang, Record<string,string>> = {
  en:{title:"ANC Visit Tracker",sub:"Track antenatal care visits.",lmp:"Last menstrual period",last:"Last ANC visit",next:"Next ANC due",weeks:"Pregnancy week",calc:"Auto-calculated",inDays:"in"},
  kn:{title:"ANC ಭೇಟಿ ಟ್ರ್ಯಾಕರ್",sub:"ಗರ್ಭಧಾರಣಾ ಆರೈಕೆ ಭೇಟಿಗಳು.",lmp:"ಕೊನೆಯ ಮಾಸಿಕ",last:"ಕೊನೆಯ ANC ಭೇಟಿ",next:"ಮುಂದಿನ ANC",weeks:"ಗರ್ಭಧಾರಣ ವಾರ",calc:"ಸ್ವಯಂ",inDays:"ರಲ್ಲಿ"},
  te:{title:"ANC సందర్శన ట్రాకర్",sub:"ప్రసవ పూర్వ సందర్శనలు.",lmp:"చివరి రుతుక్రమం",last:"చివరి ANC",next:"తదుపరి ANC",weeks:"గర్భధారణ వారం",calc:"ఆటో",inDays:"లో"},
  hi:{title:"ANC विज़िट ट्रैकर",sub:"प्रसवपूर्व देखभाल विज़िट।",lmp:"अंतिम मासिक",last:"अंतिम ANC विज़िट",next:"अगली ANC",weeks:"गर्भावस्था सप्ताह",calc:"स्वतः",inDays:"में"},
};


function calcNext(lmp: string, last: string) {
  if (!lmp) return null;
  const lmpD = new Date(lmp).getTime();
  const weeks = Math.floor((Date.now() - lmpD) / (7 * 86400_000));
  const lastD = last ? new Date(last).getTime() : Date.now();
  let intervalWeeks = 4;
  if (weeks >= 36) intervalWeeks = 1;
  else if (weeks >= 28) intervalWeeks = 2;
  const next = new Date(lastD + intervalWeeks * 7 * 86400_000);
  return { weeks, next: next.toISOString().slice(0,10), interval: intervalWeeks };
}

export function AncTracker({ lang }: { lang: Lang }) {
  const tx = TXT[lang];
  const [lmp, setLmp] = useState("");
  const [last, setLast] = useState("");
  const info = calcNext(lmp, last);

  return (
    <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
      className="rounded-3xl border gradient-card p-6 shadow-soft space-y-4">
      <div>
        <h3 className="text-xl font-bold flex items-center gap-2"><Heart className="h-5 w-5 text-primary"/>{tx.title}</h3>
        <p className="text-sm text-muted-foreground">{tx.sub}</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs mb-1 block">{tx.lmp}</label>
          <Input type="date" value={lmp} onChange={(e)=>setLmp(e.target.value)} className="rounded-full"/>
        </div>
        <div>
          <label className="text-xs mb-1 block">{tx.last}</label>
          <Input type="date" value={last} onChange={(e)=>setLast(e.target.value)} className="rounded-full"/>
        </div>
      </div>
      {info && (
        <>
          {/* Visit timeline */}
          <div className="rounded-2xl border bg-background/60 p-4">
            <div className="text-xs text-muted-foreground mb-3">Visits</div>
            <div className="flex items-center justify-between">
              {[1, 2, 3, 4].map((v, i) => {
                const visitWeek = [12, 20, 28, 36][i];
                const done = info.weeks >= visitWeek;
                const current = !done && (i === 0 || info.weeks >= [0, 12, 20, 28][i]);
                return (
                  <div key={v} className="flex-1 flex flex-col items-center relative">
                    {i > 0 && (
                      <div
                        className={`absolute top-4 right-1/2 w-full h-0.5 ${
                          done ? "bg-success" : "bg-border"
                        }`}
                      />
                    )}
                    <div
                      className={`relative z-10 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        done
                          ? "bg-success text-white"
                          : current
                          ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : v}
                    </div>
                    <div className="text-[10px] mt-1 text-muted-foreground">
                      Wk {visitWeek}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-background/60 p-3">
              <div className="text-xs text-muted-foreground">{tx.weeks}</div>
              <div className="text-2xl font-bold">{info.weeks} wk</div>
            </div>
            <div className="rounded-2xl border bg-primary/10 p-3">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {tx.next}
              </div>
              <div className="text-lg font-bold text-primary">{info.next}</div>
              {(() => {
                const days = Math.ceil(
                  (new Date(info.next).getTime() - Date.now()) / 86400_000
                );
                return (
                  <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground text-[10px] px-2 py-0.5">
                    {tx.inDays} {Math.max(0, days)} days
                  </div>
                );
              })()}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}

