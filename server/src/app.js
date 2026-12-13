import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { initDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { extractUser } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiters } from './middleware/rateLimiter.js';
import { createAdminRouter } from './routes/admin.js';
import { createAnalyticsRouter } from './routes/analytics.js';
import { createAuthRouter } from './routes/auth.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createHealthRouter } from './routes/health.js';
import { createSimulationsRouter } from './routes/simulations.js';
import { createTemplatesRouter } from './routes/templates.js';

/**
 * Create and configure the Express application instance.
 */
export function createApp(options = {}) {
  const db = options.db || initDatabase(options.dbPath || env.dbPath);
  seedDatabase(db);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        // Support wildcard subdomains such as https://*.vercel.app in CORS_ORIGIN
        const wildcardAllowed = env.corsOrigins.some((pattern) => {
          if (!pattern.includes('*')) return false;
          const regex = new RegExp(
            `^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '[a-zA-Z0-9-]+')}$`
          );
          return regex.test(origin);
        });
        if (wildcardAllowed) return callback(null, true);
        // Allow local dev ports seamlessly
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        const err = new Error(`CORS policy blocked origin: ${origin}`);
        err.statusCode = 403;
        err.code = 'CORS_BLOCKED';
        return callback(err);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '512kb' }));
  app.use(extractUser(db));

  const { apiLimiter, authLimiter, simLimiter } = createRateLimiters(
    db,
    options.rateLimitOverrides
  );

  app.use('/api', apiLimiter);

  app.get('/', (_req, res) => {
    res.json({
      name: 'SMS STORM 2026 API',
      demoMode: true,
      message: 'Local SMS Simulation Platform API — No live SMS messages are ever transmitted.',
      health: '/api/health',
    });
  });

  app.use('/api/health', createHealthRouter(db));
  app.use('/api/auth', createAuthRouter(db, authLimiter));
  app.use('/api/dashboard', createDashboardRouter(db));
  app.use('/api/simulations', createSimulationsRouter(db, simLimiter));
  app.use('/api/templates', createTemplatesRouter(db));
  app.use('/api/analytics', createAnalyticsRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, db };
}
