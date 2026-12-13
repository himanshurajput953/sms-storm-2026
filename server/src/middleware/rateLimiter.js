import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { getAppSettings, recordActivity } from '../db/database.js';

/**
 * Build tiered rate limiters protecting auth and simulation endpoints.
 */
export function createRateLimiters(db, overrides = {}) {
  const windowMs = overrides.windowMs ?? env.rateLimitWindowMs;

  const logLimitHit = (req, scope) => {
    try {
      recordActivity(db, {
        eventType: 'RATE_LIMIT_HIT',
        severity: 'warning',
        actor: req.user?.email || 'Anonymous Client',
        message: `Rate limit triggered on ${scope} (${req.method} ${req.originalUrl})`,
      });
    } catch {
      // Non-fatal if DB closed during test teardown
    }
  };

  const apiLimiter = rateLimit({
    windowMs,
    max: () => overrides.apiMax ?? env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many API requests. Please wait briefly before retrying.',
      code: 'RATE_LIMITED',
    },
    handler: (req, res, _next, options) => {
      logLimitHit(req, 'API');
      res.status(options.statusCode).json(options.message);
    },
  });

  const authLimiter = rateLimit({
    windowMs: overrides.authWindowMs ?? 15 * 60_000,
    max: () => overrides.authMax ?? env.authRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please try again later.',
      code: 'AUTH_RATE_LIMITED',
    },
    handler: (req, res, _next, options) => {
      logLimitHit(req, 'AUTH');
      res.status(options.statusCode).json(options.message);
    },
  });

  const simLimiter = rateLimit({
    windowMs,
    max: () => {
      if (typeof overrides.simMax === 'number') return overrides.simMax;
      try {
        return getAppSettings(db).rateLimitMaxRequests;
      } catch {
        return env.simRateLimitMax;
      }
    },
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Simulation rate limit reached for this window. Slow down or wait a moment.',
      code: 'SIM_RATE_LIMITED',
    },
    handler: (req, res, _next, options) => {
      logLimitHit(req, 'SIMULATION');
      res.status(options.statusCode).json(options.message);
    },
  });

  return { apiLimiter, authLimiter, simLimiter };
}
