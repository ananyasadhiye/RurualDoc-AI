import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  imageDataUrl: z.string().min(20).max(8_000_000),
  description: z.string().max(500).optional().default(""),
  language: z.enum(["en", "kn", "te", "hi"]).default("en"),
});

export type PhotoTriageResult = {
  appearance: string;
  severity: "mild" | "moderate" | "severe";
  action: string;
  warnings: string[];
};

const LANG_NAMES: Record<string, string> = {
  en: "English", kn: "Kannada", te: "Telugu", hi: "Hindi",
};

export const photoTriage = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => Input.parse(i))
  .handler(async ({ data }): Promise<PhotoTriageResult> => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("Health service is temporarily unavailable. Please try again later.");

    const sys = `You are RuralDoc AI vision triage. You look at photos of wounds, rashes, skin conditions, or eye/oral issues from rural patients. You are NOT a doctor. Be conservative. Respond in ${LANG_NAMES[data.language]}. Return ONLY valid JSON with shape: { "appearance": string (2-3 sentences describing what you see), "severity": "mild"|"moderate"|"severe", "action": string (clear next step), "warnings": string[] (2-3 red flags) }. Severe = signs of infection (pus, spreading redness, fever-likely), deep/large wounds, suspicious moles, snake-bite marks, burns >palm size, eye injuries.`;

    const user = `Patient note: ${data.description || "no description"}\nAnalyze the attached image and return JSON only.`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.2-11b-vision-preview",
        temperature: 0.2,
        max_tokens: 700,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: sys },
          { role: "user", content: [
            { type: "text", text: user },
            { type: "image_url", image_url: { url: data.imageDataUrl } },
          ] },
        ],
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      console.error("Groq vision error", res.status, t);
      // Graceful fallback so the UI still works if the vision model is unavailable
      return {
        appearance: "Could not analyze image automatically. Please describe what you see and consult the nearest PHC.",
        severity: "moderate",
        action: "Visit your nearest PHC for in-person evaluation.",
        warnings: ["Increasing pain or redness", "Fever", "Spreading swelling"],
      };
    }

    const json = await res.json();
    const content = json.choices?.[0]?.message?.content ?? "{}";
    try {
      const parsed = JSON.parse(content);
      if (!["mild","moderate","severe"].includes(parsed.severity)) parsed.severity = "moderate";
      if (!Array.isArray(parsed.warnings)) parsed.warnings = [];
      return parsed as PhotoTriageResult;
    } catch {
      throw new Error("Photo triage returned invalid response");
    }
  });
