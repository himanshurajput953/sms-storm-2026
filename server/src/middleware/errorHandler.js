import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: err.issues[0]?.message || 'Invalid input parameters',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON request body',
      code: 'INVALID_JSON',
    });
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status < 500
      ? err.message
      : env.nodeEnv === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error';

  if (status >= 500 && env.nodeEnv !== 'test') {
    console.error('[SERVER ERROR]', err);
  }

  return res.status(status).json({
    error: message,
    code: err.code || 'SERVER_ERROR',
  });
}
