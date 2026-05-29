import { useEffect, useRef, useState } from "react";
import type * as LType from "leaflet";
import { PHCS } from "@/lib/phc-data";

type PHC = (typeof PHCS)[number];

export function LeafletMap({
  nearestId,
  onSelect,
}: {
  nearestId?: string;
  onSelect?: (phc: PHC) => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const LRef = useRef<typeof LType | null>(null);
  const [ready, setReady] = useState(false);

  // Initialize map only on the client (dynamic import avoids SSR `window is not defined`).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof window === "undefined") return;
      const mod = await import("leaflet");
      const L = (mod.default ?? mod) as typeof LType;
      if (cancelled || !elRef.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(elRef.current, { scrollWheelZoom: false }).setView([14.5, 75.7], 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = LRef.current;
    if (!map || !L || !ready) return;
    const layer = L.layerGroup().addTo(map);

    PHCS.forEach((p) => {
      const isNearest = p.id === nearestId;
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: isNearest ? 11 : 6,
        color: isNearest ? "#ef4444" : "#0d9488",
        fillColor: isNearest ? "#ef4444" : "#14b8a6",
        fillOpacity: 0.85,
        weight: 2,
      }).addTo(layer);
      marker.bindTooltip(p.name, { direction: "top" });
      marker.on("click", () => onSelect?.(p));
      if (isNearest) {
        marker
          .bindPopup(
            `<div style="font-family:inherit;min-width:160px">
              <div style="font-weight:600;margin-bottom:4px">${p.name}</div>
              <div style="font-size:11px;color:#666">${p.district}</div>
              <div style="display:flex;gap:6px;margin-top:8px">
                <a href="tel:${p.phone}" style="flex:1;background:#0d9488;color:#fff;padding:6px 8px;border-radius:8px;text-decoration:none;font-size:12px;text-align:center">Call</a>
                <a href="https://wa.me/${p.whatsapp}" target="_blank" style="flex:1;background:#22c55e;color:#fff;padding:6px 8px;border-radius:8px;text-decoration:none;font-size:12px;text-align:center">WhatsApp</a>
              </div>
            </div>`
          )
          .openPopup();
      }
    });

    return () => {
      layer.remove();
    };
  }, [nearestId, onSelect, ready]);

  return (
    <div
      ref={elRef}
      className="w-full h-64 rounded-2xl border overflow-hidden z-0"
      style={{ background: "var(--muted)" }}
    />
  );
}
