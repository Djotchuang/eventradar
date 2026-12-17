import { mkdirSync } from 'node:fs';
import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { errorHandler } from './lib/errors.js';
import authRouter from './routes/auth.js';
import eventsRouter, { categoriesRouter } from './routes/events.js';
import meRouter from './routes/me.js';
import uploadsRouter from './routes/uploads.js';

mkdirSync(config.uploadsDir, { recursive: true });

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Log every request so students can see what the app sends
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`));
  next();
});

app.get('/', (_req, res) => {
  res.json({ name: 'EventRadar API', docs: 'See README.md', health: '/v1/health' });
});
app.get('/v1/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use('/uploads', express.static(config.uploadsDir));
app.use('/v1/auth', authRouter);
app.use('/v1/me', meRouter);
app.use('/v1/categories', categoriesRouter);
app.use('/v1/events', eventsRouter);
app.use('/v1/uploads', uploadsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'No such route. Check the URL and method.' });
});
app.use(errorHandler);

export default app;
