import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Phone, Navigation, Loader2, MessageCircle, Clock, Star, Video } from "lucide-react";
import { nearestPHCs, PHCS, waitMinutes } from "@/lib/phc-data";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { LeafletMap } from "./LeafletMap";
import { VideoCall } from "./VideoCall";
import { t, type Lang } from "@/lib/i18n";

type Result = ReturnType<typeof nearestPHCs>[number];
type PHC = (typeof PHCS)[number];

export function PHCLocator({
  lang,
  lastSymptoms,
  triageContext,
}: {
  lang: Lang;
  lastSymptoms?: string;
  triageContext?: { ageGroup?: string; duration?: string; severity?: string; recommendedAction?: string };
}) {
  const [loading, setLoading] = useState(false);
  const [phcs, setPhcs] = useState<Result[]>([]);
  const [denied, setDenied] = useState(false);
  const [selected, setSelected] = useState<PHC | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      setPhcs(PHCS.slice(0, 5).map((p) => ({ ...p, distance: 0 })));
      setDenied(true); return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPhcs(nearestPHCs({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 5));
        setLoading(false);
      },
      () => {
        setPhcs(PHCS.slice(0, 5).map((p) => ({ ...p, distance: 0 })));
        setDenied(true); setLoading(false);
      },
      { timeout: 8000 },
    );
  };

  useEffect(() => { locate(); /* eslint-disable-next-line */ }, []);

  const withWait = useMemo(() => phcs.map((p) => ({ ...p, wait: waitMinutes(p.id) })), [phcs]);
  const nearestOpen = useMemo(() => {
    if (!withWait.length) return null;
    return [...withWait].sort((a, b) => (a.distance + a.wait / 30) - (b.distance + b.wait / 30))[0];
  }, [withWait]);

  const tomorrow = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const bookMsg = (name: string) => {
    if (lastSymptoms && triageContext?.severity) {
      return `Patient: ${triageContext.ageGroup || "adult"}
Symptoms: ${lastSymptoms}
Duration: ${triageContext.duration || "n/a"}
Severity: ${triageContext.severity}
RuralDoc AI recommends: ${triageContext.recommendedAction || "PHC visit"}
Booking at ${name} for ${tomorrow}. Please advise.`;
    }
    return `Namaskara, I would like to book an appointment at ${name}. My symptoms: ${lastSymptoms || "(please ask)"}. Preferred date: ${tomorrow}.`;
  };


  const hasTriage = !!triageContext?.severity;

  return (
    <div className="rounded-3xl border bg-card/80 backdrop-blur p-6 shadow-soft space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-primary/10 p-2 text-primary"><MapPin className="h-5 w-5" /></div>
          <h3 className="font-semibold">{t[lang].phc}</h3>
        </div>
        <Button variant="outline" size="sm" onClick={locate} disabled={loading} aria-label="Find nearest PHC">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t[lang].findPhc}
        </Button>
      </div>
      {denied && <p className="text-xs text-muted-foreground">{t[lang].locDenied}</p>}
      {!hasTriage && !lastSymptoms && (
        <div className="rounded-xl border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
          💡 Run a symptom check first for personalised PHC recommendations.
        </div>
      )}

      <LeafletMap nearestId={nearestOpen?.id} onSelect={(p) => setSelected(p)} />

      {loading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      )}


      {nearestOpen && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-3">
          <div className="flex items-center gap-2 text-xs text-primary font-semibold mb-1">
            <Star className="h-3.5 w-3.5 fill-primary" /> {t[lang].nearestOpen}
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold truncate">{nearestOpen.name}</div>
              <div className="text-xs text-muted-foreground">
                {nearestOpen.distance > 0
                  ? `${nearestOpen.distance.toFixed(1)} ${t[lang].km} · `
                  : (denied ? "Distance unavailable — location access denied · " : "")}
                <span className="text-primary font-medium">{t[lang].estWait}: {nearestOpen.wait} min</span>
                <span className="text-muted-foreground italic"> (simulated)</span>
              </div>
            </div>
            <a href={`tel:${nearestOpen.phone}`}>
              <Button size="sm" className="rounded-full"><Phone className="h-4 w-4" /></Button>
            </a>
          </div>
        </motion.div>
      )}

      <ul className="space-y-2">
        {withWait.map((p, i) => (
          <motion.li key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border bg-background/60 p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-medium truncate flex items-center gap-1.5">
                  {p.name}
                  {hasTriage && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-success/15 text-success border border-success/30 px-1.5 py-0.5 text-[9px] font-semibold">
                      <MessageCircle className="h-2.5 w-2.5" /> Refer
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.district}{p.distance > 0
                    ? ` · ${p.distance.toFixed(1)} ${t[lang].km}`
                    : (denied ? " · Distance unavailable" : "")}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-[10px] font-medium px-2 py-0.5 whitespace-nowrap">
                <Clock className="h-3 w-3" /> {p.wait}m
              </span>
            </div>

            {hasTriage && (
              <div className="rounded-lg border border-success/40 bg-success/5 p-2 text-[11px] text-foreground/80 line-clamp-3 whitespace-pre-line">
                {bookMsg(p.name)}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <a href={`tel:${p.phone}`} className="flex-1 min-w-[100px]">
                <Button size="sm" variant="outline" className="w-full rounded-full gap-1 h-8 text-xs">
                  <Phone className="h-3.5 w-3.5" /> {t[lang].callPhc}
                </Button>
              </a>
              <a href={`https://wa.me/${p.whatsapp}?text=${encodeURIComponent(bookMsg(p.name))}`}
                 target="_blank" rel="noreferrer" className="flex-1 min-w-[100px]">
                <Button size="sm" className={`w-full rounded-full gap-1 h-8 text-xs ${hasTriage ? "bg-success hover:bg-success/90 text-white border-0" : ""}`} variant={hasTriage ? "default" : "outline"}>
                  <MessageCircle className="h-3.5 w-3.5" />
                  {hasTriage ? "Refer via WhatsApp" : t[lang].bookWhatsapp}
                </Button>
              </a>
              <a href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">
                <Button size="icon" variant="ghost" className="rounded-full h-8 w-8"><Navigation className="h-4 w-4" /></Button>
              </a>
            </div>
          </motion.li>
        ))}
      </ul>
      <p className="text-[10px] text-muted-foreground italic">* Wait times are estimates only. {t[lang].waitNote}</p>

      <Sheet open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          {selected && (
            <>
              <SheetHeader className="text-left">
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>{selected.district}</SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-3">
                <div className="text-sm text-muted-foreground">
                  <span className="text-primary font-medium">{t[lang].estWait}: {waitMinutes(selected.id)} min</span>
                </div>

                {hasTriage && (
                  <div className="rounded-xl border-2 border-success/40 bg-success/5 p-3 text-xs whitespace-pre-line line-clamp-3">
                    {bookMsg(selected.name)}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <a href={`tel:${selected.phone}`} className="flex-1 min-w-[120px]">
                    <Button className="w-full rounded-full gap-1">
                      <Phone className="h-4 w-4" /> {t[lang].callPhc}
                    </Button>
                  </a>
                  <a href={`https://wa.me/${selected.whatsapp}?text=${encodeURIComponent(bookMsg(selected.name))}`}
                     target="_blank" rel="noreferrer" className="flex-1 min-w-[120px]">
                    <Button className={`w-full rounded-full gap-2 ${hasTriage ? "bg-success hover:bg-success/90 text-white border-0" : ""}`} variant={hasTriage ? "default" : "outline"}>
                      <MessageCircle className="h-4 w-4" />
                      {hasTriage ? "Send referral to PHC via WhatsApp" : t[lang].bookWhatsapp}
                    </Button>
                  </a>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`} target="_blank" rel="noreferrer">
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <Navigation className="h-4 w-4" />
                    </Button>
                  </a>
                </div>

                <Button
                  variant="outline"
                  onClick={() => setVideoOpen(true)}
                  className="w-full rounded-full gap-2 border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <Video className="h-4 w-4" /> {t[lang].videoConsult ?? "Video Consult"}
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={videoOpen} onOpenChange={setVideoOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[92vh] overflow-y-auto">
          {selected && (
            <VideoCall phcName={selected.name} lang={lang} onClose={() => setVideoOpen(false)} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
