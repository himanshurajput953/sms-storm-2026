import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
let jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  if (nodeEnv === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[SECURITY] JWT_SECRET not set in .env; using ephemeral dev secret for this process.');
}

const rawOrigins = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';
const corsOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const serverRoot = path.resolve(import.meta.dirname, '../..');
const rawDbPath = process.env.DB_PATH || './data/sms_storm.db';
const dbPath = path.isAbsolute(rawDbPath) ? rawDbPath : path.resolve(serverRoot, rawDbPath);

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv,
  jwtSecret,
  corsOrigins,
  dbPath,
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 180,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  simRateLimitMax: Number(process.env.SIM_RATE_LIMIT_MAX) || 360,
};
