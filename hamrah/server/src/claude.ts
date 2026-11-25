import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

// Reads ANTHROPIC_API_KEY (or an `ant auth login` profile) from the environment.
// The key lives only on this server, never in the mobile app.
const client = new Anthropic();

const MODEL = "claude-opus-5-5";
// If the primary model declines a request, the API retries it on a fallback model.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

export type Lang = "fa" | "en";
const LANG_NAME: Record<Lang, string> = { fa: "Persian (Farsi)", en: "English" };

export class RefusalError extends Error {}

function textOf(msg: Anthropic.Beta.BetaMessage): string {
  if (msg.stop_reason === "refusal") throw new RefusalError("The request was declined.");
  return msg.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

const TRANSLATE_SYSTEM = `You are a medical interpreter in a doctor's office in California.
You translate one spoken utterance at a time between a clinician (English) and an older patient (Persian/Farsi).

Rules:
- Translate faithfully and completely. Do not add advice, opinions or explanations of your own.
- Keep numbers, doses, units and drug names exact. Keep drug names in Latin letters inside Persian text.
- Into Persian: use clear, polite, everyday Persian (formal "شما"), as spoken in Iran, for someone without medical training.
  If the clinician uses a medical term, translate it and add the plain-word meaning in parentheses once.
- Into English: use plain, natural English the clinician can act on.
- The input comes from speech recognition and may have small errors. Fix obvious recognition mistakes silently; if a word is unclear, keep it and mark it with [?].
- Output only the translation, nothing else.`;

export async function translate(text: string, from: Lang, to: Lang): Promise<string> {
  const msg = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    output_config: { effort: "low" }, // live conversation: speed matters most
    system: TRANSLATE_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Translate from ${LANG_NAME[from]} to ${LANG_NAME[to]}:\n\n<utterance>\n${text}\n</utterance>`,
      },
    ],
    ...FALLBACK,
  });
  return textOf(msg);
}

export const VisitSummarySchema = z.object({
  parent_summary_fa: z
    .string()
    .describe("Short summary for the patient, in simple Persian, addressed to them with شما."),
  family_summary_en: z
    .string()
    .describe("Short English summary for the adult child: results, decisions, open questions."),
  medications: z.array(
    z.object({
      name: z.string().describe("Drug name in Latin letters"),
      dose: z.string(),
      schedule_en: z.string(),
      schedule_fa: z.string(),
      change: z.enum(["new", "changed", "stopped", "unchanged"]),
    }),
  ),
  follow_ups: z.array(
    z.object({ what_en: z.string(), what_fa: z.string(), when: z.string() }),
  ),
  unclear_points: z
    .array(z.string())
    .describe("Things that were not clear in the conversation and the family should confirm with the clinic. English."),
});
export type VisitSummary = z.infer<typeof VisitSummarySchema>;

export type Turn = { speaker: "clinician" | "parent"; original: string; translation: string };

export async function summarizeVisit(turns: Turn[]): Promise<VisitSummary> {
  const transcript = turns
    .map((t) => `${t.speaker.toUpperCase()}: ${t.original}\n(translation: ${t.translation})`)
    .join("\n\n");
  const msg = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "medium", format: betaZodOutputFormat(VisitSummarySchema) },
    system: `You summarize a translated doctor's visit for an immigrant parent and their adult child.
Report only what was said in the transcript. Do not add medical advice, diagnoses or doses that were not stated.
If something is ambiguous (for example a dose or a date), put it in unclear_points instead of guessing.`,
    messages: [{ role: "user", content: `<transcript>\n${transcript}\n</transcript>` }],
    ...FALLBACK,
  });
  if (msg.stop_reason === "refusal") throw new RefusalError("The request was declined.");
  if (!msg.parsed_output) throw new Error("Could not read the summary.");
  return msg.parsed_output;
}

export const LetterSchema = z.object({
  kind_en: z.string().describe("What kind of document this is, e.g. 'Medi-Cal renewal notice'"),
  explanation_fa: z.string().describe("Plain Persian explanation of what the letter says"),
  action_items_fa: z.array(z.string()).describe("What the family needs to do, in Persian"),
  deadline: z.string().nullable().describe("Deadline exactly as written, or null if none"),
  amount_due: z.string().nullable().describe("Amount due as written, or null"),
  note_for_family_en: z.string().describe("One or two English sentences for the adult child"),
  looks_like_scam: z.boolean().describe("True if the document shows common scam signs"),
});
export type LetterExplanation = z.infer<typeof LetterSchema>;

export type ImageType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export async function explainLetter(base64: string, mediaType: ImageType): Promise<LetterExplanation> {
  const msg = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "medium", format: betaZodOutputFormat(LetterSchema) },
    system: `You help an older Persian-speaking immigrant in California understand a letter, bill or form they photographed.
Explain it in simple Persian. Copy dates, amounts and reference numbers exactly. Do not give legal or medical advice;
if the letter needs a decision, say who to call according to the letter itself.`,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: "Explain this document." },
        ],
      },
    ],
    ...FALLBACK,
  });
  if (msg.stop_reason === "refusal") throw new RefusalError("The request was declined.");
  if (!msg.parsed_output) throw new Error("Could not read the document.");
  return msg.parsed_output;
}
