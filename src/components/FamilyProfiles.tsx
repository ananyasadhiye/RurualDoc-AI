import { useEffect, useState } from "react";
import { Plus, Users, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/i18n";

export type FamilyProfile = {
  id: string;
  name: string;
  ageGroup: "child" | "adult" | "elderly";
  relation: string;
  pregnant?: boolean;
  gender?: "male" | "female" | "other";
};

const KEY = "ruraldoc.family";
const ACTIVE_KEY = "ruraldoc.family.active";

function load(): FamilyProfile[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function save(p: FamilyProfile[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

const COLORS = [
  "bg-primary text-primary-foreground",
  "bg-warning text-foreground",
  "bg-success text-foreground",
  "bg-accent text-accent-foreground",
  "bg-emergency text-emergency-foreground",
];

export function FamilyProfiles({
  lang,
  onActive,
}: {
  lang: Lang;
  onActive: (p: FamilyProfile | null) => void;
}) {
  const [profiles, setProfiles] = useState<FamilyProfile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [ageGroup, setAgeGroup] = useState<FamilyProfile["ageGroup"]>("adult");
  const [gender, setGender] = useState<NonNullable<FamilyProfile["gender"]>>("female");
  const [pregnant, setPregnant] = useState(false);

  useEffect(() => {
    setProfiles(load());
    try {
      setActiveId(localStorage.getItem(ACTIVE_KEY));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const p = profiles.find((x) => x.id === activeId) || null;
    onActive(p);
    try {
      if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
    } catch {
      /* ignore */
    }
  }, [activeId, profiles, onActive]);

  const add = () => {
    if (!name.trim() || profiles.length >= 5) return;
    const next: FamilyProfile = {
      id: crypto.randomUUID(),
      name: name.trim(),
      relation: relation.trim() || "—",
      ageGroup,
      gender,
      pregnant: pregnant && gender === "female" && (ageGroup === "adult" || ageGroup === "elderly"),
    };
    const all = [...profiles, next];
    setProfiles(all);
    save(all);
    setActiveId(next.id);
    setName("");
    setRelation("");
    setAgeGroup("adult");
    setGender("female");
    setPregnant(false);
    setAdding(false);
  };

  const remove = (id: string) => {
    const all = profiles.filter((p) => p.id !== id);
    setProfiles(all);
    save(all);
    if (activeId === id) setActiveId(null);
  };

  const labels = {
    en: { who: "Who is this for?", add: "Add member", name: "Name", relation: "Relation (e.g. Father)", save: "Save" },
    kn: { who: "ಯಾರಿಗಾಗಿ?", add: "ಸದಸ್ಯ ಸೇರಿಸಿ", name: "ಹೆಸರು", relation: "ಸಂಬಂಧ", save: "ಉಳಿಸಿ" },
    te: { who: "ఎవరికి?", add: "సభ్యుడిని జోడించు", name: "పేరు", relation: "సంబంధం", save: "సేవ్" },
    hi: { who: "किसके लिए?", add: "सदस्य जोड़ें", name: "नाम", relation: "रिश्ता", save: "सहेजें" },
  }[lang];

  return (
    <div className="rounded-2xl border bg-background/60 p-3" style={{ fontFeatureSettings: '"kern" 1' }}>
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
        <Users className="h-3.5 w-3.5" /> {labels.who}
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {profiles.map((p, i) => {
          const active = activeId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setActiveId(active ? null : p.id)}
              className={`relative group shrink-0 flex flex-col items-center gap-1 transition-transform ${
                active ? "scale-105" : "opacity-80 hover:opacity-100"
              }`}
            >
              <div
                className={`h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold ring-2 ${
                  active ? "ring-primary" : "ring-transparent"
                } ${COLORS[i % COLORS.length]}`}
              >
                {initials(p.name)}
              </div>
              <span className="text-[10px] max-w-[64px] truncate">{p.name}</span>
              <span
                role="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(p.id);
                }}
                className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-background border text-[10px] hidden group-hover:flex items-center justify-center"
              >
                <X className="h-2.5 w-2.5" />
              </span>
            </button>
          );
        })}
        {profiles.length < 5 && (
          <button
            onClick={() => setAdding((v) => !v)}
            className="shrink-0 flex flex-col items-center gap-1 text-muted-foreground hover:text-primary"
          >
            <div className="h-12 w-12 rounded-full border-2 border-dashed flex items-center justify-center">
              <Plus className="h-5 w-5" />
            </div>
            <span className="text-[10px]">{labels.add}</span>
          </button>
        )}
      </div>
      <AnimatePresence>
        {adding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 grid sm:grid-cols-3 gap-2 overflow-hidden"
          >
            <Input
              placeholder={labels.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-full"
            />
            <Input
              placeholder={labels.relation}
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="rounded-full"
            />
            <div className="flex gap-1">
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as any)}
                className="flex-1 rounded-full border bg-background px-3 text-sm"
              >
                <option value="child">child</option>
                <option value="adult">adult</option>
                <option value="elderly">elderly</option>
              </select>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                className="flex-1 rounded-full border bg-background px-3 text-sm"
                aria-label="Gender"
              >
                <option value="female">female</option>
                <option value="male">male</option>
                <option value="other">other</option>
              </select>
              <Button size="sm" className="rounded-full" onClick={add}>
                {labels.save}
              </Button>
            </div>
            {gender === "female" && (ageGroup === "adult" || ageGroup === "elderly") && (
              <label className="sm:col-span-3 inline-flex items-center gap-2 text-sm px-2">
                <input
                  type="checkbox"
                  checked={pregnant}
                  onChange={(e) => setPregnant(e.target.checked)}
                  className="rounded"
                />
                Pregnant
              </label>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
