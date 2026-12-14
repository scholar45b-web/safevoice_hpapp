import { Router } from 'express';
import { z } from 'zod';
import { decodeText, LlmError, llmConfig } from '../ai/decode.js';
import { HttpError } from '../middleware/errors.js';

export const aiRouter = Router();

const decodeSchema = z.object({
  text: z.string().trim().min(1).max(8000),
  hint: z.string().trim().max(200).optional(),
});

/** Tells the phone whether the server fallback is switched on, without revealing the provider key. */
aiRouter.get('/status', (_req, res) => {
  const cfg = llmConfig();
  res.json({ configured: !!cfg, model: cfg?.model ?? null, redact: cfg?.redact ?? true });
});

/** Translate a mixed Malay/English/Chinese/Iban transcript into plain English. Stateless: nothing is stored. */
aiRouter.post('/decode', async (req, res) => {
  const { text, hint } = decodeSchema.parse(req.body);
  const cfg = llmConfig();
  if (!cfg) throw new HttpError(503, 'The server translator is not set up (LLM_BASE_URL and LLM_MODEL)');
  try {
    res.json(await decodeText(text, cfg, hint));
  } catch (err) {
    if (err instanceof LlmError) throw new HttpError(err.status, err.message);
    throw err;
  }
});
