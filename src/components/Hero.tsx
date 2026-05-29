import { motion, useAnimate, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import { t, type Lang } from "@/lib/i18n";

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [scope, animate] = useAnimate();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(scope, { once: true });
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration: 1.5,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = Math.round(v) + suffix;
      },
    });
    return () => controls.stop();
  }, [inView, to, suffix, animate]);
  return (
    <span ref={scope}>
      <span ref={ref}>0{suffix}</span>
    </span>
  );
}

const STATS: { value: number; suffix: string; label: Record<Lang, string> }[] = [
  { value: 12400, suffix: "+", label: { en: "Consultations", kn: "ಸಮಾಲೋಚನೆಗಳು", te: "సంప్రదింపులు", hi: "परामर्श" } },
  { value: 340,   suffix: "",  label: { en: "Villages",      kn: "ಗ್ರಾಮಗಳು",     te: "గ్రామాలు",      hi: "गाँव" } },
  { value: 4,     suffix: "",  label: { en: "Languages",     kn: "ಭಾಷೆಗಳು",      te: "భాషలు",         hi: "भाषाएँ" } },
];

export function Hero({ lang }: { lang: Lang }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border bg-card/60 backdrop-blur p-8 md:p-14 shadow-soft">
      {/* Layered organic mesh background */}
      <div className="absolute inset-0 -z-10 gradient-hero opacity-90" />
      <div
        className="absolute inset-0 -z-10 opacity-40 mix-blend-screen"
        style={{
          backgroundImage: `
            radial-gradient(circle at 30% 20%, var(--primary-glow), transparent 55%),
            radial-gradient(circle at 70% 80%, var(--success), transparent 60%)
          `,
        }}
      />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_30%_20%,white,transparent_50%)] opacity-25" />

      <div className="relative max-w-3xl text-primary-foreground">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-medium mb-5 border border-white/20"
        >
          <span className="relative inline-flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-white/70 opacity-75 animate-hero-pulse" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          {t[lang].tagline}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="text-4xl md:text-6xl font-bold text-balance leading-tight"
        >
          {t[lang].heroTitle}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="mt-4 text-lg text-white/90 max-w-2xl text-balance"
        >
          {t[lang].heroSub}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-8 grid grid-cols-3 gap-4 max-w-xl"
        >
          {STATS.map((s) => (
            <div key={s.label.en} className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-white tabular-nums">
                <Counter to={s.value} suffix={s.suffix} />
              </div>
              <div className="text-xs md:text-sm text-white/80 mt-1">{s.label[lang]}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Pulsing animated ring replacing the floating Heart */}
      <div className="hidden md:flex absolute right-12 top-12 items-center justify-center">
        <span className="absolute h-44 w-44 rounded-full border-2 border-white/30 animate-hero-ring" />
        <span
          className="absolute h-32 w-32 rounded-full border-2 border-white/40 animate-hero-ring"
          style={{ animationDelay: "0.6s" }}
        />
        <span className="h-20 w-20 rounded-full bg-white/20 backdrop-blur border border-white/40 shadow-glow" />
      </div>
    </section>
  );
}
