import { motion } from "framer-motion";
import { Mic, Languages, MapPin, Activity, History, ShieldCheck, Phone, WifiOff } from "lucide-react";
import { type Lang } from "@/lib/i18n";

const EN = [
  { icon: Mic, title: "Voice input", desc: "Speak symptoms in Kannada or English. No typing needed." },
  { icon: Languages, title: "Bilingual", desc: "Full UI and AI answers in ಕನ್ನಡ or English." },
  { icon: Activity, title: "Smart triage", desc: "Severity scoring: Mild · Moderate · Emergency." },
  { icon: MapPin, title: "PHC locator", desc: "Nearest Primary Health Centre with directions and phone." },
  { icon: History, title: "Symptom history", desc: "Past checks saved on device for follow-ups." },
  { icon: ShieldCheck, title: "Safe first aid", desc: "Only home-safe steps. Never prescribes medicines." },
  { icon: Phone, title: "108 quick call", desc: "One tap to call ambulance during emergencies." },
  { icon: WifiOff, title: "Works on low signal", desc: "Lightweight and fast even on 2G connections." },
];
const KN = [
  { icon: Mic, title: "ಧ್ವನಿ ಇನ್‌ಪುಟ್", desc: "ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ." },
  { icon: Languages, title: "ದ್ವಿಭಾಷಾ", desc: "ಸಂಪೂರ್ಣ UI ಮತ್ತು AI ಉತ್ತರಗಳು ಕನ್ನಡದಲ್ಲಿ." },
  { icon: Activity, title: "ಬುದ್ಧಿವಂತ ಟ್ರಯಾಜ್", desc: "ಸೌಮ್ಯ · ಮಧ್ಯಮ · ತುರ್ತು." },
  { icon: MapPin, title: "PHC ಲೊಕೇಟರ್", desc: "ಹತ್ತಿರದ ಆರೋಗ್ಯ ಕೇಂದ್ರ, ದಿಕ್ಕು, ಫೋನ್." },
  { icon: History, title: "ಲಕ್ಷಣ ಇತಿಹಾಸ", desc: "ಎಲ್ಲಾ ಪರಿಶೀಲನೆಗಳು ಸಾಧನದಲ್ಲಿ ಉಳಿಯುತ್ತವೆ." },
  { icon: ShieldCheck, title: "ಸುರಕ್ಷಿತ ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ", desc: "ಮನೆಯಲ್ಲಿ ಸುರಕ್ಷಿತ ಸಲಹೆಗಳು." },
  { icon: Phone, title: "108 ಕರೆ", desc: "ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್ ಒಂದು ಸ್ಪರ್ಶದಲ್ಲಿ." },
  { icon: WifiOff, title: "ಕಡಿಮೆ ನೆಟ್‌ವರ್ಕ್‌ನಲ್ಲಿ", desc: "2G ನಲ್ಲೂ ತ್ವರಿತ ಮತ್ತು ಹಗುರ." },
];

export function FeatureGrid({ lang }: { lang: Lang }) {
  const features = lang === "kn" ? KN : EN;
  return (
    <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {features.map((f, i) => (
        <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4 }}
          className="rounded-2xl border bg-card/80 backdrop-blur p-5 shadow-soft">
          <div className="rounded-xl bg-primary/10 text-primary inline-flex p-2.5 mb-3"><f.icon className="h-5 w-5" /></div>
          <h3 className="font-semibold mb-1">{f.title}</h3>
          <p className="text-sm text-muted-foreground">{f.desc}</p>
        </motion.div>
      ))}
    </section>
  );
}