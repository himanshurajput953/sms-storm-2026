import crypto from 'node:crypto';
import express from 'express';
import { hashPassword } from '../auth/password.js';
import { getAppSettings, recordActivity } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  sanitizeText,
  updateSettingsSchema,
} from '../utils/validators.js';

export function createAdminRouter(db) {
  const router = express.Router();

  // Every Admin endpoint strictly requires Admin JWT authorization
  router.use(requireAdmin);

  router.get('/overview', (_req, res) => {
    const stats = db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM simulated_messages) as totalMessages,
          (SELECT COUNT(*) FROM simulation_sessions) as totalSessions,
          (SELECT COUNT(*) FROM simulation_sessions WHERE status IN ('running', 'paused')) as activeSessions,
          (SELECT COUNT(*) FROM users) as totalUsers,
          (SELECT COUNT(*) FROM templates) as totalTemplates,
          (SELECT COUNT(*) FROM activity_logs) as totalLogs,
          (SELECT COALESCE(MAX(speed_msg_per_sec), 0) FROM simulation_sessions) as peakSpeedMsgPerSec
      `)
      .get();

    const sessions = db
      .prepare(`
        SELECT
          id, actor_label as actorLabel, target_sink as targetSink,
          sender_name as senderName, category,
          target_quantity as targetQuantity, generated_count as generatedCount,
          speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
          started_at as startedAt, ended_at as endedAt
        FROM simulation_sessions
        ORDER BY started_at DESC
        LIMIT 50
      `)
      .all();

    const users = db
      .prepare(`
        SELECT id, name, email, role, status, created_at as createdAt, last_login_at as lastLoginAt
        FROM users
        ORDER BY created_at ASC
      `)
      .all();

    const logs = db
      .prepare(`
        SELECT id, event_type as eventType, severity, actor, message, created_at as createdAt
        FROM activity_logs
        ORDER BY id DESC
        LIMIT 100
      `)
      .all();

    const settings = getAppSettings(db);

    res.json({ stats, sessions, users, logs, settings });
  });

  router.patch('/sessions/:id/stop', (req, res) => {
    const existing = db.prepare('SELECT id, status FROM simulation_sessions WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Session not found', code: 'NOT_FOUND' });
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE simulation_sessions SET status = 'stopped', updated_at = ?, ended_at = COALESCE(ended_at, ?)
      WHERE id = ?
    `).run(now, now, req.params.id);

    recordActivity(db, {
      eventType: 'ADMIN_SESSION_STOPPED',
      severity: 'warning',
      actor: req.user.email,
      message: `Admin force-stopped simulation session ${req.params.id}`,
    });

    return res.json({ ok: true, id: req.params.id, status: 'stopped' });
  });

  router.delete('/sessions/:id', (req, res) => {
    const existing = db.prepare('SELECT id FROM simulation_sessions WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Session not found', code: 'NOT_FOUND' });
    }

    db.prepare('DELETE FROM simulation_sessions WHERE id = ?').run(req.params.id);

    recordActivity(db, {
      eventType: 'ADMIN_SESSION_DELETED',
      severity: 'warning',
      actor: req.user.email,
      message: `Admin deleted simulation session ${req.params.id}`,
    });

    return res.json({ deleted: true, id: req.params.id });
  });

  router.post('/history/clear', (req, res) => {
    const msgCount = db.prepare('SELECT COUNT(*) as c FROM simulated_messages').get().c;
    const sesCount = db.prepare('SELECT COUNT(*) as c FROM simulation_sessions').get().c;

    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM simulated_messages').run();
      db.prepare('DELETE FROM simulation_sessions').run();
      recordActivity(db, {
        eventType: 'HISTORY_CLEARED',
        severity: 'security',
        actor: req.user.email,
        message: `Admin cleared simulation history (${sesCount} sessions, ${msgCount} simulated messages removed).`,
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return res.json({ cleared: true, removedSessions: sesCount, removedMessages: msgCount });
  });

  router.get('/logs', (req, res) => {
    const severity = req.query.severity;
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));

    let rows;
    if (severity && severity !== 'all') {
      rows = db
        .prepare(`
          SELECT id, event_type as eventType, severity, actor, message, created_at as createdAt
          FROM activity_logs
          WHERE severity = ?
          ORDER BY id DESC
          LIMIT ?
        `)
        .all(String(severity), limit);
    } else {
      rows = db
        .prepare(`
          SELECT id, event_type as eventType, severity, actor, message, created_at as createdAt
          FROM activity_logs
          ORDER BY id DESC
          LIMIT ?
        `)
        .all(limit);
    }

    res.json({ logs: rows });
  });

  router.get('/users', (_req, res) => {
    const users = db
      .prepare(
        'SELECT id, name, email, role, status, created_at as createdAt, last_login_at as lastLoginAt FROM users ORDER BY created_at ASC'
      )
      .all();
    res.json({ users });
  });

  router.post('/users', (req, res, next) => {
    try {
      const parsed = adminCreateUserSchema.parse(req.body);
      const email = parsed.email.toLowerCase();
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return res.status(409).json({ error: 'Email already registered', code: 'EMAIL_EXISTS' });
      }

      const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, role, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'active', ?)
      `).run(id, sanitizeText(parsed.name), email, hashPassword(parsed.password), parsed.role, now);

      recordActivity(db, {
        eventType: 'ADMIN_USER_CREATED',
        severity: 'info',
        actor: req.user.email,
        message: `Admin created demo user ${email} (${parsed.role})`,
      });

      const user = db
        .prepare('SELECT id, name, email, role, status, created_at as createdAt FROM users WHERE id = ?')
        .get(id);

      return res.status(201).json({ user });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/users/:id', (req, res, next) => {
    try {
      const parsed = adminUpdateUserSchema.parse(req.body);
      const target = db.prepare('SELECT id, email, role, status FROM users WHERE id = ?').get(req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'User not found', code: 'NOT_FOUND' });
      }
      if (target.id === req.user.id && (parsed.role === 'operator' || parsed.status === 'suspended')) {
        return res.status(400).json({
          error: 'You cannot demote or suspend your currently signed-in admin account',
          code: 'SELF_LOCKOUT_BLOCKED',
        });
      }

      db.prepare(`
        UPDATE users
        SET role = COALESCE(?, role), status = COALESCE(?, status)
        WHERE id = ?
      `).run(parsed.role ?? null, parsed.status ?? null, target.id);

      recordActivity(db, {
        eventType: 'ADMIN_USER_UPDATED',
        severity: 'security',
        actor: req.user.email,
        message: `Updated user ${target.email} (role=${parsed.role ?? target.role}, status=${parsed.status ?? target.status})`,
      });

      const updated = db
        .prepare('SELECT id, name, email, role, status, created_at as createdAt, last_login_at as lastLoginAt FROM users WHERE id = ?')
        .get(target.id);

      return res.json({ user: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/users/:id', (req, res) => {
    const target = db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'User not found', code: 'NOT_FOUND' });
    }
    if (target.id === req.user.id || target.id === 'usr-admin-demo') {
      return res.status(400).json({
        error: 'Cannot delete primary demo admin or active user account',
        code: 'PROTECTED_ACCOUNT',
      });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(target.id);
    recordActivity(db, {
      eventType: 'ADMIN_USER_DELETED',
      severity: 'warning',
      actor: req.user.email,
      message: `Deleted demo account ${target.email}`,
    });

    return res.json({ deleted: true, id: target.id });
  });

  router.get('/settings', (_req, res) => {
    res.json({ settings: getAppSettings(db) });
  });

  router.patch('/settings', (req, res, next) => {
    try {
      const parsed = updateSettingsSchema.parse(req.body);
      const now = new Date().toISOString();
      const upsert = db.prepare(`
        INSERT INTO app_settings (key, value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
      `);

      db.exec('BEGIN');
      try {
        for (const [key, val] of Object.entries(parsed)) {
          if (val !== undefined) {
            upsert.run(key, String(val), now);
          }
        }
        recordActivity(db, {
          eventType: 'SETTINGS_UPDATED',
          severity: 'security',
          actor: req.user.email,
          message: `Updated application settings: ${Object.keys(parsed).join(', ')}`,
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      return res.json({ settings: getAppSettings(db) });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
