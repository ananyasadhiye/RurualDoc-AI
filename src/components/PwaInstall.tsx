import { useEffect, useState } from "react";
import { Download, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PwaInstall() {
  const [prompt, setPrompt] = useState<any>(null);
  const [offline, setOffline] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onBIP = (e: any) => {
      e.preventDefault();
      setPrompt(e);
      const visits = parseInt(localStorage.getItem("ruraldoc.visits") || "0", 10) + 1;
      localStorage.setItem("ruraldoc.visits", String(visits));
      if (visits >= 2) setShow(true);
    };
    const onOff = () => setOffline(true);
    const onOn = () => setOffline(false);
    setOffline(typeof navigator !== "undefined" && !navigator.onLine);
    window.addEventListener("beforeinstallprompt", onBIP);
    window.addEventListener("offline", onOff);
    window.addEventListener("online", onOn);
    // bump visits even without BIP
    const v = parseInt(localStorage.getItem("ruraldoc.visits") || "0", 10) + 1;
    localStorage.setItem("ruraldoc.visits", String(v));
    return () => {
      window.removeEventListener("beforeinstallprompt", onBIP);
      window.removeEventListener("offline", onOff);
      window.removeEventListener("online", onOn);
    };
  }, []);

  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null); setShow(false);
  };

  return (
    <>
      {offline && (
        <div className="fixed top-2 inset-x-2 z-50 mx-auto max-w-md rounded-full bg-amber-500/95 text-white text-xs px-4 py-2 shadow-lg flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5"/> You're offline — using cached guidance. AI responses unavailable.
        </div>
      )}
      {show && prompt && (
        <div className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-sm rounded-2xl border bg-background/95 backdrop-blur shadow-2xl p-3 flex items-center gap-3">
          <Download className="h-5 w-5 text-primary"/>
          <div className="flex-1 text-sm">
            <div className="font-semibold">Install RuralDoc</div>
            <div className="text-xs text-muted-foreground">Add to Home Screen for offline access</div>
          </div>
          <Button size="sm" onClick={install} className="rounded-full">Install</Button>
          <button onClick={()=>setShow(false)} className="text-xs text-muted-foreground">✕</button>
        </div>
      )}
    </>
  );
}
