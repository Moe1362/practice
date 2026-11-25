import express, { type NextFunction, type Request, type Response } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { explainLetter, RefusalError, summarizeVisit, translate } from "./claude.js";

const app = express();
app.use(express.json({ limit: "12mb" })); // room for one base64 photo

// Simple shared token so random people can't spend your API credits.
// Set APP_TOKEN on the server and the same value in the app's settings.
const APP_TOKEN = process.env.APP_TOKEN;
app.use((req, res, next) => {
  if (req.path === "/health") return next();
  if (APP_TOKEN && req.header("x-app-token") !== APP_TOKEN) {
    return res.status(401).json({ error: "Wrong or missing app token." });
  }
  next();
});

app.get("/health", (_req, res) => res.json({ ok: true }));

const TranslateBody = z.object({
  text: z.string().min(1).max(4000),
  from: z.enum(["fa", "en"]),
  to: z.enum(["fa", "en"]),
});
app.post("/translate", async (req, res, next) => {
  try {
    const { text, from, to } = TranslateBody.parse(req.body);
    res.json({ translation: await translate(text, from, to) });
  } catch (e) {
    next(e);
  }
});

const SummaryBody = z.object({
  turns: z
    .array(
      z.object({
        speaker: z.enum(["clinician", "parent"]),
        original: z.string(),
        translation: z.string(),
      }),
    )
    .min(1)
    .max(300),
});
app.post("/summarize", async (req, res, next) => {
  try {
    const { turns } = SummaryBody.parse(req.body);
    res.json(await summarizeVisit(turns));
  } catch (e) {
    next(e);
  }
});

const LetterBody = z.object({
  imageBase64: z.string().min(100),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
});
app.post("/explain-letter", async (req, res, next) => {
  try {
    const { imageBase64, mediaType } = LetterBody.parse(req.body);
    res.json(await explainLetter(imageBase64, mediaType));
  } catch (e) {
    next(e);
  }
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: "Invalid request.", details: err.issues });
  if (err instanceof RefusalError) return res.status(422).json({ error: err.message });
  if (err instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "Busy right now. Try again in a minute." });
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("Anthropic authentication failed - check ANTHROPIC_API_KEY");
    return res.status(500).json({ error: "Server is not configured." });
  }
  if (err instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${err.status}:`, err.message);
    return res.status(502).json({ error: "Translation service error. Try again." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => console.log(`Hamrah server listening on http://localhost:${port}`));
