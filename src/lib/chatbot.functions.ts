import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
});

const InputSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(20),
  language: z.enum(["en", "kn", "te", "hi"]).default("en"),
});

const LANG_NAMES: Record<string, string> = {
  en: "English",
  kn: "Kannada (ಕನ್ನಡ)",
  te: "Telugu (తెలుగు)",
  hi: "Hindi (हिन्दी)",
};

export const chatWithBot = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<{ reply: string }> => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("Chat service is temporarily unavailable. Please try again later.");
    }

    const SYSTEM_PROMPT = `You are RuralDoc AI Assistant — a warm, careful health helper for villagers in rural India. You are NOT a doctor.

Rules:
- Reply ONLY in ${LANG_NAMES[data.language] || "English"} using the correct script.
- Be brief (2–5 short sentences). Use simple, kind words.
- For any emergency sign (chest pain, severe bleeding, stroke signs, breathing trouble, unconsciousness, snake bite, pregnancy bleeding, infant under 2 months with fever) tell them to CALL 108 immediately and visit the nearest PHC.
- Suggest only safe home steps: rest, fluids, ORS, paracetamol within normal adult doses, clean wounds with boiled water.
- Never prescribe antibiotics or prescription drugs.
- If unsure, recommend visiting the nearest Primary Health Centre (PHC).
- End with a gentle reminder when relevant: "This is not a substitute for a doctor."`;

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...data.messages,
    ];

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.4,
        max_tokens: 500,
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      console.error("Groq chat error", res.status, t);
      throw new Error(`Chat service error (${res.status})`);
    }

    const json = await res.json();
    const reply = json.choices?.[0]?.message?.content?.trim() ?? "";
    return { reply: reply || "Sorry, I couldn't respond. Please try again." };
  });