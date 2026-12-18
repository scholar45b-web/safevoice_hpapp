import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errors.js';
import { aiRouter } from './routes/ai.js';
import { authRouter } from './routes/auth.js';
import { clientsRouter } from './routes/clients.js';
import { staffRouter } from './routes/staff.js';
import { syncRouter } from './routes/sync.js';
import { uploadsRouter } from './routes/uploads.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : false }));
  app.use(express.json({ limit: '5mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/auth', authRouter);
  app.use('/clients', requireAuth, clientsRouter);
  app.use('/sync', requireAuth, syncRouter);
  app.use('/staff', requireAuth, staffRouter);
  app.use('/uploads', requireAuth, uploadsRouter);
  app.use('/ai', requireAuth, aiRouter);

  app.use(errorHandler);
  return app;
}
