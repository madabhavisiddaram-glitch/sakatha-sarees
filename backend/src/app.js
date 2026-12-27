import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, HttpError } from './errors.js';
import { adminRouter } from './routes/admin.js';
import { shopRouter } from './routes/shop.js';

export const app = express();

app.set('trust proxy', config.trustProxy);
app.use(
  helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    crossOriginResourcePolicy: { policy: config.clientOrigin ? 'cross-origin' : 'same-origin' },
  }),
);
if (config.clientOrigin) app.use('/api', cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/admin', adminRouter);
app.use('/api', shopRouter);
app.use('/api', () => {
  throw new HttpError(404, 'Not found.');
});

// After "npm run build", this server also serves the React site.
if (fs.existsSync(config.frontendDist)) {
  app.use(express.static(config.frontendDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || path.extname(req.path)) return next();
    res.sendFile(path.join(config.frontendDist, 'index.html'));
  });
}

app.use(errorHandler);
