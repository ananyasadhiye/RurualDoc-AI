import { AnimatePresence, motion } from "framer-motion";
import { Phone } from "lucide-react";

export function Floating108({ visible }: { visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          key="floating-108"
          href="tel:108"
          aria-label="Call 108 emergency"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 22 }}
          className="fixed right-4 z-50 bottom-[88px] md:bottom-6 flex flex-col items-center"
        >
          <motion.span
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-emergency text-emergency-foreground shadow-glow ring-4 ring-emergency/30"
          >
            <Phone className="h-6 w-6" />
          </motion.span>
          <span className="mt-1 rounded-full bg-emergency text-emergency-foreground text-[10px] font-bold px-2 py-0.5 shadow">
            108
          </span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}
