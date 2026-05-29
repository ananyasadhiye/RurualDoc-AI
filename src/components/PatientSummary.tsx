import { useState } from "react";
import { Copy, MessageCircle, Printer, FileDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { TriageResult } from "@/lib/triage.functions";
import { t, type Lang } from "@/lib/i18n";

export type SummaryMeta = {
  symptoms: string;
  duration: string;
  ageGroup: string;
  pregnant: boolean;
  phc?: { name: string; distance: number; phone: string } | null;
};

export function PatientSummary({ result, meta, lang }: { result: TriageResult; meta: SummaryMeta; lang: Lang }) {
  const [copied, setCopied] = useState(false);
  const now = new Date();
  const stamp = now.toLocaleString();

  const text = [
    `${t[lang].patientSummary} — ${t[lang].brand}`,
    `${t[lang].timestamp}: ${stamp}`,
    "",
    `${t[lang].age}: ${meta.ageGroup}${meta.pregnant ? " (" + t[lang].pregnant + ")" : ""}`,
    `${t[lang].duration}: ${meta.duration || "-"}`,
    `Symptoms: ${meta.symptoms}`,
    "",
    `${t[lang].severity}: ${result.severity}`,
    `${t[lang].action}: ${result.recommendedAction}`,
    result.summary,
    "",
    `${t[lang].causes}: ${result.causes.join(", ")}`,
    `${t[lang].firstAid}:\n- ${result.firstAid.join("\n- ")}`,
    `${t[lang].redFlags}:\n- ${result.redFlags.join("\n- ")}`,
    meta.phc ? `${t[lang].phc}: ${meta.phc.name} (${meta.phc.distance.toFixed(1)} km) — ${meta.phc.phone}` : "",
    "",
    `⚠ ${result.disclaimer}`,
  ].filter(Boolean).join("\n");

  const onCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(t[lang].copied);
    setTimeout(() => setCopied(false), 2000);
  };

  const onWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const onPrint = () => {
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) { window.print(); return; }
    const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t[lang].patientSummary)} — ${esc(t[lang].brand)}</title><style>
      html, body { background:#ffffff !important; color:#000000 !important; }
      body { margin:0; padding:24px; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size:12pt; color:#000; background:#fff; }
      .ps-card { max-width:760px; margin:0 auto; border:1px solid #ccc; border-radius:8px; padding:24px; background:#fff; color:#000; }
      h1 { font-size:18pt; margin:0 0 4pt; color:#000; }
      h2 { font-size:12pt; margin:14pt 0 4pt; color:#333; }
      p, li, dd, dt, div { color:#000; }
      .muted { color:#555; font-size:10pt; }
      .row { display:flex; justify-content:space-between; border-bottom:1px solid #ccc; padding-bottom:8pt; margin-bottom:12pt; }
      .meta { display:grid; grid-template-columns:1fr 1fr; gap:6pt 16pt; margin-bottom:12pt; }
      .meta b { display:block; font-size:10pt; color:#555; font-weight:500; }
      ul { padding-left:20pt; margin:4pt 0; }
      .disc { font-size:10pt; font-style:italic; color:#444; border-top:1px solid #ccc; margin-top:16pt; padding-top:8pt; }
      @page { size:A4; margin:16mm; }
    </style></head><body><div class="ps-card">
      <div class="row">
        <div><h1>${esc(t[lang].brand)}</h1><div class="muted">${esc(t[lang].patientSummary)}</div></div>
        <div style="text-align:right"><div class="muted">${esc(t[lang].timestamp)}</div><div>${esc(stamp)}</div></div>
      </div>
      <div class="meta">
        <div><b>Patient</b>${esc(meta.ageGroup)}${meta.pregnant ? " · " + esc(t[lang].pregnant) : ""}</div>
        <div><b>${esc(t[lang].duration)}</b>${esc(meta.duration || "-")}</div>
        <div style="grid-column:1/-1"><b>Symptoms</b>${esc(meta.symptoms)}</div>
        <div><b>${esc(t[lang].severity)}</b><span style="text-transform:uppercase;font-weight:700">${esc(result.severity)}</span></div>
        ${meta.phc ? `<div><b>${esc(t[lang].phc)}</b>${esc(meta.phc.name)} · ${meta.phc.distance.toFixed(1)} km</div>` : ""}
      </div>
      <p><strong>${esc(result.summary)}</strong></p>
      <h2>${esc(t[lang].action)}</h2><p>${esc(result.recommendedAction)}</p>
      <h2>${esc(t[lang].causes)}</h2><p>${esc(result.causes.join(", "))}</p>
      <h2>${esc(t[lang].firstAid)}</h2><ul>${result.firstAid.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
      <h2>${esc(t[lang].redFlags)}</h2><ul>${result.redFlags.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
      <p class="disc">⚠ ${esc(result.disclaimer)}</p>
    </div></body></html>`;
    w.document.write(html);
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch {} }, 300);
  };

  return (
    <div className="space-y-3">
      <div id="patient-summary-print" className="print-summary rounded-2xl border bg-white text-neutral-900 p-6 shadow-soft">
        <header className="border-b pb-3 mb-3 flex items-center justify-between">
          <div>
            <div className="text-lg font-bold">{t[lang].brand}</div>
            <div className="text-xs text-neutral-600">{t[lang].patientSummary}</div>
          </div>
          <div className="text-xs text-neutral-600 text-right">
            <div>{t[lang].timestamp}</div>
            <div className="font-medium">{stamp}</div>
          </div>
        </header>
        <dl className="grid grid-cols-2 gap-2 text-sm mb-3">
          <div><dt className="text-neutral-500 text-xs">{t[lang].age}</dt><dd className="font-medium">{meta.ageGroup}{meta.pregnant ? ` · ${t[lang].pregnant}` : ""}</dd></div>
          <div><dt className="text-neutral-500 text-xs">{t[lang].duration}</dt><dd className="font-medium">{meta.duration || "-"}</dd></div>
          <div className="col-span-2"><dt className="text-neutral-500 text-xs">Symptoms</dt><dd className="font-medium">{meta.symptoms}</dd></div>
          <div><dt className="text-neutral-500 text-xs">{t[lang].severity}</dt><dd className="font-bold uppercase">{result.severity}</dd></div>
          {meta.phc && (
            <div><dt className="text-neutral-500 text-xs">{t[lang].phc}</dt><dd className="font-medium">{meta.phc.name} · {meta.phc.distance.toFixed(1)} km</dd></div>
          )}
        </dl>
        <div className="space-y-2 text-sm">
          <p className="font-medium">{result.summary}</p>
          <div>
            <div className="text-xs text-neutral-500 mb-1">{t[lang].action}</div>
            <p>{result.recommendedAction}</p>
          </div>
          <div>
            <div className="text-xs text-neutral-500 mb-1">{t[lang].firstAid}</div>
            <ul className="list-disc pl-5">{result.firstAid.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </div>
          <div>
            <div className="text-xs text-neutral-500 mb-1">{t[lang].redFlags}</div>
            <ul className="list-disc pl-5">{result.redFlags.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </div>
        </div>
        <p className="text-[10px] italic text-neutral-500 border-t mt-3 pt-2">⚠ {result.disclaimer}</p>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={onCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {t[lang].copy}
        </Button>
        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={onWhatsApp}>
          <MessageCircle className="h-4 w-4" /> {t[lang].shareWhatsapp}
        </Button>
        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={onPrint}>
          <Printer className="h-4 w-4" /> {t[lang].downloadPdf}
        </Button>
      </div>
    </div>
  );
}
