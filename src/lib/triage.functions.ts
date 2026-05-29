import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  symptoms: z.string().trim().min(2).max(2000),
  language: z.enum(["en", "kn", "te", "hi"]).default("en"),
  ageGroup: z.enum(["child", "adult", "elderly"]).default("adult"),
  duration: z.string().max(60).optional().default(""),
  pregnant: z.boolean().optional().default(false),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) }))
    .max(10).optional().default([]),
});

export type Condition = { name: string; confidence: number; color: "high" | "medium" | "low" };

export type TriageResult = {
  severity: "mild" | "moderate" | "emergency";
  summary: string;
  causes: string[];
  firstAid: string[];
  redFlags: string[];
  recommendedAction: string;
  followUpQuestions: string[];
  disclaimer: string;
  conditions?: Condition[];
  pregnancyDanger?: boolean;
};

const LANG_NAMES: Record<string, string> = {
  en: "English", kn: "Kannada (ಕನ್ನಡ)", te: "Telugu (తెలుగు)", hi: "Hindi (हिन्दी)",
};

function disclaimerFor(lang: string) {
  switch (lang) {
    case "kn": return "ಇದು ವೈದ್ಯರ ಬದಲಿಯಲ್ಲ. ನಿಮ್ಮ ಹತ್ತಿರದ PHC ಗೆ ಭೇಟಿ ನೀಡಿ.";
    case "te": return "ఇది వైద్యునికి ప్రత్యామ్నాయం కాదు. సమీప PHC ని సందర్శించండి.";
    case "hi": return "यह डॉक्टर का विकल्प नहीं है। नज़दीकी PHC जाएं।";
    default: return "This is not a substitute for a doctor. Visit your nearest PHC.";
  }
}

export const triageSymptoms = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<TriageResult> => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("Health service is temporarily unavailable. Please try again later.");

    const pregSection = data.pregnant
      ? `\nIMPORTANT: The patient is pregnant. Flag any symptoms that could indicate preeclampsia (severe headache, vision changes, swelling), ectopic pregnancy (sharp lower abdominal pain, vaginal bleeding early pregnancy), placental abruption (abdominal pain + bleeding), severe anaemia (extreme fatigue, pallor), or any bleeding. If any danger sign is present set pregnancyDanger=true, severity="emergency", and recommend immediate PHC visit.`
      : "";

    const SYSTEM_PROMPT = `You are RuralDoc AI, a careful triage assistant for villages in rural India where doctors are far away. You are NOT a doctor.

Rules:
- Be conservative. When in doubt, escalate severity.
- Use simple words. Write ALL user-facing strings in the requested language script. For Kannada use ಕನ್ನಡ script, for Telugu తెలుగు, for Hindi हिन्दी, otherwise plain English.
- firstAid must be safe home steps only (rest, fluids, ORS, paracetamol dose ranges for adults, cold compress, clean wound with boiled water). Never recommend antibiotics or prescription drugs.
- severity="emergency" for chest pain, stroke signs, severe bleeding, breathing difficulty, unconsciousness, snake bite, severe burns, sepsis signs, pregnancy bleeding, infant <2 months with fever, severe dehydration.
- recommendedAction: clear next step like "Go to nearest PHC today" or "Call 108 ambulance immediately".
- followUpQuestions: 2-3 short clarifying questions.
- conditions: 3 differential diagnoses with confidence percentages that sum to ~100. Color is "high" if confidence>60, "medium" if 30-60, "low" if <30.
${pregSection}
- Respond ONLY with valid JSON matching the schema. No prose, no markdown.`;

    const SCHEMA_HINT = `{
  "severity": "mild" | "moderate" | "emergency",
  "summary": string,
  "causes": string[3-5],
  "firstAid": string[3-6],
  "redFlags": string[2-4],
  "recommendedAction": string,
  "followUpQuestions": string[2-3],
  "conditions": [{ "name": string, "confidence": number, "color": "high"|"medium"|"low" }] (exactly 3, sorted by confidence desc),
  "pregnancyDanger": boolean
}`;

    const userMsg = `Language: ${LANG_NAMES[data.language] || "English"}
Age group: ${data.ageGroup}
Duration: ${data.duration || "not specified"}
Pregnant: ${data.pregnant ? "yes" : "no"}

Symptoms: ${data.symptoms}

Return JSON only, matching: ${SCHEMA_HINT}`;

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...data.history,
      { role: "user", content: userMsg },
    ];

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.2,
        response_format: { type: "json_object" },
        max_tokens: 1400,
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      console.error("Groq error", res.status, t);
      throw new Error(`Triage service error (${res.status})`);
    }

    const json = await res.json();
    const content = json.choices?.[0]?.message?.content ?? "{}";
    let parsed: TriageResult;
    try { parsed = JSON.parse(content); }
    catch { throw new Error("Triage returned invalid response"); }

    parsed.disclaimer = disclaimerFor(data.language);
    if (!Array.isArray(parsed.conditions)) parsed.conditions = [];
    parsed.pregnancyDanger = !!parsed.pregnancyDanger && data.pregnant;
    return parsed;
  });
