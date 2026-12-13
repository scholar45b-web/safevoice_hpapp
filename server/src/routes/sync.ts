import { Router } from 'express';
import { z } from 'zod';
import { currentUser } from '../middleware/auth.js';
import { applyPush, pushSchema } from '../sync/push.js';
import { pullChanges } from '../sync/pull.js';

export const syncRouter = Router();

syncRouter.post('/push', async (req, res) => {
  const body = pushSchema.parse(req.body);
  res.json(await applyPush(currentUser(req), body));
});

syncRouter.get('/pull', async (req, res) => {
  const { since } = z.object({ since: z.string().optional() }).parse(req.query);
  res.json(await pullChanges(currentUser(req), since));
});
