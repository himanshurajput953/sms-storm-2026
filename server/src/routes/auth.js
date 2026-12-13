import crypto from 'node:crypto';
import express from 'express';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { signToken } from '../auth/jwt.js';
import { recordActivity } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { loginSchema, registerSchema, sanitizeText } from '../utils/validators.js';

export function createAuthRouter(db, authLimiter) {
  const router = express.Router();

  router.post('/register', authLimiter, (req, res, next) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const name = sanitizeText(parsed.name);
      const email = parsed.email.toLowerCase();

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return res.status(409).json({
          error: 'An account with this email already exists',
          code: 'EMAIL_EXISTS',
        });
      }

      const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      const passwordHash = hashPassword(parsed.password);

      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, role, status, created_at, last_login_at)
        VALUES (?, ?, ?, ?, 'operator', 'active', ?, ?)
      `).run(id, name, email, passwordHash, now, now);

      recordActivity(db, {
        eventType: 'AUTH_REGISTER',
        severity: 'info',
        actor: email,
        message: `New demo operator registered: ${name}`,
      });

      const user = { id, name, email, role: 'operator', status: 'active' };
      const token = signToken({ sub: user.id, role: user.role, email: user.email });

      return res.status(201).json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', authLimiter, (req, res, next) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const email = parsed.email.toLowerCase();

      const row = db
        .prepare('SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?')
        .get(email);

      if (!row || !verifyPassword(parsed.password, row.password_hash)) {
        recordActivity(db, {
          eventType: 'AUTH_FAILED',
          severity: 'security',
          actor: email,
          message: `Failed login attempt for ${email}`,
        });
        return res.status(401).json({
          error: 'Invalid email or password',
          code: 'INVALID_CREDENTIALS',
        });
      }

      if (row.status !== 'active') {
        return res.status(403).json({
          error: 'This demo account has been suspended by an administrator',
          code: 'ACCOUNT_SUSPENDED',
        });
      }

      const now = new Date().toISOString();
      db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, row.id);

      recordActivity(db, {
        eventType: 'AUTH_LOGIN',
        severity: 'success',
        actor: row.email,
        message: `${row.role.toUpperCase()} signed in (${row.name})`,
      });

      const user = {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        status: row.status,
      };
      const token = signToken({ sub: user.id, role: user.role, email: user.email });

      return res.json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/logout', (req, res) => {
    if (req.user) {
      recordActivity(db, {
        eventType: 'AUTH_LOGOUT',
        severity: 'info',
        actor: req.user.email,
        message: `User signed out (${req.user.name})`,
      });
    }
    res.json({ ok: true });
  });

  return router;
}
