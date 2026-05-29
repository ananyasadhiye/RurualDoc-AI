import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { t, type Lang } from "@/lib/i18n";

const STORE_KEY = "ruraldoc.reminders";

type Reminder = { id: string; at: number; symptoms: string };

function saveReminder(r: Reminder) {
  const list: Reminder[] = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
  list.push(r);
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
}

export function ReminderPicker({ lang, symptoms }: { lang: Lang; symptoms: string }) {
  const [set, setSet] = useState(false);
  const [activeCount, setActiveCount] = useState(0);

  const refreshCount = () => {
    try {
      const list: Reminder[] = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      setActiveCount(list.filter((r) => r.at > Date.now()).length);
    } catch { setActiveCount(0); }
  };

  useEffect(() => { refreshCount(); }, []);

  const schedule = async (days: number) => {
    if (typeof Notification === "undefined") {
      toast.error("Notifications not supported");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm !== "granted") { toast.error(t[lang].notifBlocked); return; }
    const at = Date.now() + days * 24 * 60 * 60 * 1000;
    saveReminder({ id: crypto.randomUUID(), at, symptoms });
    refreshCount();
    const ms = Math.min(at - Date.now(), 2 ** 31 - 1);
    setTimeout(() => {
      try {
        new Notification(t[lang].brand, {
          body: lang === "kn" ? "ಲಕ್ಷಣಗಳನ್ನು ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ." :
                 lang === "te" ? "మీ లక్షణాలను మళ్లీ తనిఖీ చేయండి." :
                 lang === "hi" ? "अपने लक्षण फिर से जांचें।" :
                 "Time to check your symptoms. Tap to re-assess.",
        });
      } catch {}
    }, ms);
    setSet(true);
    toast.success(t[lang].reminderSet);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border bg-background/60 p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="relative rounded-lg p-1.5 bg-primary/10 text-primary"><Bell className="h-4 w-4" />{activeCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-emergency text-white text-[10px] font-bold flex items-center justify-center px-1">{activeCount}</span>
        )}</span>
        <h4 className="font-semibold text-sm">{t[lang].setReminder}</h4>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          { d: 1, label: t[lang].in1day },
          { d: 2, label: t[lang].in2days },
          { d: 7, label: t[lang].in1week },
        ].map((o) => (
          <Button key={o.d} size="sm" variant="outline" className="rounded-full gap-1"
            onClick={() => schedule(o.d)} disabled={set}>
            <Bell className="h-3.5 w-3.5" /> {o.label}
          </Button>
        ))}
      </div>
    </motion.div>
  );
}
