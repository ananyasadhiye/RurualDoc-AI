import { useEffect, useState } from "react";
import type { HistoryItem } from "@/components/HistoryDrawer";

const KEY = "ruraldoc.history";

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  const add = (item: HistoryItem) => {
    setItems((prev) => {
      const next = [item, ...prev].slice(0, 30);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const clear = () => {
    setItems([]);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  };

  return { items, add, clear };
}
