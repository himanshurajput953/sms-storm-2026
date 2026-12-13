import crypto from 'node:crypto';
import express from 'express';
import { getAppSettings, recordActivity } from '../db/database.js';
import { buildSimulatedMessage } from '../utils/messageGenerator.js';
import {
  batchMessagesSchema,
  createSimulationSchema,
  maskDemoPhone,
  sanitizeText,
  simulationStateSchema,
} from '../utils/validators.js';

export function createSimulationsRouter(db, simLimiter) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const rows = db
      .prepare(`
        SELECT
          id, actor_label as actorLabel, target_sink as targetSink,
          sender_name as senderName, category,
          target_quantity as targetQuantity, generated_count as generatedCount,
          speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
          randomize, started_at as startedAt, updated_at as updatedAt, ended_at as endedAt
        FROM simulation_sessions
        ORDER BY started_at DESC
        LIMIT ?
      `)
      .all(limit);

    res.json({ sessions: rows });
  });

  router.get('/messages/recent', (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 60));
    const rows = db
      .prepare(`
        SELECT
          id, session_id as sessionId, sequence_no as sequenceNo,
          sender_name as senderName, target_sink as targetSink, body,
          category, delivery_status as deliveryStatus, sim_latency_ms as simLatencyMs,
          created_at as createdAt
        FROM simulated_messages
        ORDER BY id DESC
        LIMIT ?
      `)
      .all(limit);

    res.json({ messages: rows.reverse() });
  });

  router.get('/:id', (req, res) => {
    const session = db
      .prepare(`
        SELECT
          id, actor_label as actorLabel, target_sink as targetSink,
          sender_name as senderName, category,
          target_quantity as targetQuantity, generated_count as generatedCount,
          speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
          randomize, started_at as startedAt, updated_at as updatedAt, ended_at as endedAt
        FROM simulation_sessions
        WHERE id = ?
      `)
      .get(req.params.id);

    if (!session) {
      return res.status(404).json({ error: 'Simulation session not found', code: 'NOT_FOUND' });
    }

    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 200));
    const messages = db
      .prepare(`
        SELECT
          id, session_id as sessionId, sequence_no as sequenceNo,
          sender_name as senderName, target_sink as targetSink, body,
          category, delivery_status as deliveryStatus, sim_latency_ms as simLatencyMs,
          created_at as createdAt
        FROM simulated_messages
        WHERE session_id = ?
        ORDER BY sequence_no ASC
        LIMIT ?
      `)
      .all(req.params.id, limit);

    return res.json({ session, messages });
  });

  router.post('/', simLimiter, (req, res, next) => {
    try {
      const settings = getAppSettings(db);
      if (!settings.enablePublicSimulator && !req.user) {
        return res.status(401).json({
          error: 'Public sandbox is disabled by administrator. Please sign in.',
          code: 'AUTH_REQUIRED',
        });
      }

      const parsed = createSimulationSchema.parse(req.body);
      if (parsed.speedMsgPerSec > settings.maxSpeedMsgPerSec) {
        return res.status(400).json({
          error: `Speed exceeds configured cap of ${settings.maxSpeedMsgPerSec} msg/s`,
          code: 'SPEED_CAP_EXCEEDED',
        });
      }
      if (parsed.quantity > settings.maxBatchQuantity) {
        return res.status(400).json({
          error: `Quantity exceeds configured cap of ${settings.maxBatchQuantity} messages per session`,
          code: 'QUANTITY_CAP_EXCEEDED',
        });
      }

      const rawTarget = sanitizeText(parsed.targetPhone);
      if (settings.strictDemoPrefixOnly) {
        const digits = rawTarget.replace(/\D/g, '');
        const allowed = /^1?55501\d{2}$/.test(digits) || rawTarget.toUpperCase().startsWith('DEMO-');
        if (!allowed) {
          return res.status(400).json({
            error: 'Strict Demo Prefix mode requires a fictional 555-01xx number or DEMO- node ID.',
            code: 'DEMO_PREFIX_REQUIRED',
          });
        }
      }

      const targetSink = maskDemoPhone(rawTarget);
      const senderName = sanitizeText(parsed.senderName);
      const id = `sim-${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      const actorLabel = req.user ? req.user.name : 'Public Sandbox Operator';

      db.prepare(`
        INSERT INTO simulation_sessions (
          id, user_id, actor_label, target_sink, sender_name, category,
          target_quantity, generated_count, speed_msg_per_sec, status,
          elapsed_ms, randomize, started_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'running', 0, ?, ?, ?)
      `).run(
        id,
        req.user?.id || null,
        actorLabel,
        targetSink,
        senderName,
        parsed.category,
        parsed.quantity,
        parsed.speedMsgPerSec,
        parsed.randomize ? 1 : 0,
        now,
        now
      );

      recordActivity(db, {
        eventType: 'SIM_STARTED',
        severity: 'info',
        actor: req.user?.email || actorLabel,
        message: `Started demo simulation ${id} (${parsed.quantity} msgs @ ${parsed.speedMsgPerSec} msg/s -> ${targetSink})`,
      });

      const session = db
        .prepare(`
          SELECT
            id, actor_label as actorLabel, target_sink as targetSink,
            sender_name as senderName, category,
            target_quantity as targetQuantity, generated_count as generatedCount,
            speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
            randomize, started_at as startedAt, updated_at as updatedAt
          FROM simulation_sessions WHERE id = ?
        `)
        .get(id);

      return res.status(201).json({ session });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/batch', simLimiter, (req, res, next) => {
    try {
      const session = db
        .prepare('SELECT id, target_sink, target_quantity, generated_count, status FROM simulation_sessions WHERE id = ?')
        .get(req.params.id);

      if (!session) {
        return res.status(404).json({ error: 'Simulation session not found', code: 'NOT_FOUND' });
      }

      if (session.status === 'stopped') {
        return res.status(409).json({
          error: 'Simulation session is already stopped',
          code: 'SESSION_STOPPED',
        });
      }

      const parsed = batchMessagesSchema.parse(req.body);
      const remainingAllowance = Math.max(0, session.target_quantity - session.generated_count);
      const accepted = parsed.messages.slice(0, remainingAllowance);
      const now = new Date().toISOString();

      const insertMsg = db.prepare(`
        INSERT INTO simulated_messages (
          session_id, sequence_no, sender_name, target_sink, body,
          category, delivery_status, sim_latency_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      db.exec('BEGIN');
      try {
        for (const msg of accepted) {
          insertMsg.run(
            session.id,
            msg.sequenceNo,
            sanitizeText(msg.senderName),
            session.target_sink,
            sanitizeText(msg.body),
            sanitizeText(msg.category),
            sanitizeText(msg.deliveryStatus),
            msg.simLatencyMs ?? 1,
            msg.createdAt || now
          );
        }

        const newCount = session.generated_count + accepted.length;
        const resolvedStatus =
          parsed.status || (newCount >= session.target_quantity ? 'completed' : session.status);
        const endedAt =
          resolvedStatus === 'completed' || resolvedStatus === 'stopped' ? now : null;

        db.prepare(`
          UPDATE simulation_sessions
          SET generated_count = ?, elapsed_ms = COALESCE(?, elapsed_ms),
              status = ?, updated_at = ?, ended_at = COALESCE(?, ended_at)
          WHERE id = ?
        `).run(newCount, parsed.elapsedMs ?? null, resolvedStatus, now, endedAt, session.id);

        if (resolvedStatus === 'completed' && session.status !== 'completed') {
          recordActivity(db, {
            eventType: 'SIM_COMPLETED',
            severity: 'success',
            actor: req.user?.email || 'Sandbox Engine',
            message: `Completed demo simulation ${session.id} (${newCount} simulated messages)`,
          });
        }

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const updated = db
        .prepare(`
          SELECT
            id, actor_label as actorLabel, target_sink as targetSink,
            sender_name as senderName, category,
            target_quantity as targetQuantity, generated_count as generatedCount,
            speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
            started_at as startedAt, ended_at as endedAt
          FROM simulation_sessions WHERE id = ?
        `)
        .get(session.id);

      return res.json({ inserted: accepted.length, session: updated });
    } catch (err) {
      return next(err);
    }
  });

  // Server-side batch generation helper for direct API usage & testing
  router.post('/:id/generate', simLimiter, (req, res, next) => {
    try {
      const session = db
        .prepare('SELECT * FROM simulation_sessions WHERE id = ?')
        .get(req.params.id);

      if (!session) {
        return res.status(404).json({ error: 'Simulation session not found', code: 'NOT_FOUND' });
      }

      const countRequested = Math.min(
        500,
        Math.max(1, Number(req.body?.count) || session.target_quantity - session.generated_count)
      );
      const remaining = Math.max(0, session.target_quantity - session.generated_count);
      const toGenerate = Math.min(countRequested, remaining);

      const generated = [];
      const now = new Date().toISOString();
      const insertMsg = db.prepare(`
        INSERT INTO simulated_messages (
          session_id, sequence_no, sender_name, target_sink, body,
          category, delivery_status, sim_latency_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      db.exec('BEGIN');
      try {
        for (let i = 1; i <= toGenerate; i++) {
          const seq = session.generated_count + i;
          const msg = buildSimulatedMessage({
            template: req.body?.template,
            senderName: session.sender_name,
            sequenceNo: seq,
            randomize: Boolean(session.randomize),
            category: session.category,
          });
          insertMsg.run(
            session.id,
            seq,
            msg.senderName,
            session.target_sink,
            msg.body,
            msg.category,
            msg.deliveryStatus,
            msg.simLatencyMs,
            now
          );
          generated.push({ sequenceNo: seq, ...msg, createdAt: now });
        }

        const newTotal = session.generated_count + toGenerate;
        const newStatus = newTotal >= session.target_quantity ? 'completed' : session.status;
        db.prepare(`
          UPDATE simulation_sessions
          SET generated_count = ?, status = ?, updated_at = ?, ended_at = CASE WHEN ? = 'completed' THEN ? ELSE ended_at END
          WHERE id = ?
        `).run(newTotal, newStatus, now, newStatus, now, session.id);

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      return res.json({ generatedCount: generated.length, messages: generated });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/state', simLimiter, (req, res, next) => {
    try {
      const session = db
        .prepare('SELECT id, status, generated_count FROM simulation_sessions WHERE id = ?')
        .get(req.params.id);

      if (!session) {
        return res.status(404).json({ error: 'Simulation session not found', code: 'NOT_FOUND' });
      }

      const parsed = simulationStateSchema.parse(req.body);
      const now = new Date().toISOString();
      const endedAt =
        parsed.status === 'stopped' || parsed.status === 'completed' ? now : null;

      db.prepare(`
        UPDATE simulation_sessions
        SET status = ?, elapsed_ms = COALESCE(?, elapsed_ms), updated_at = ?,
            ended_at = COALESCE(?, ended_at)
        WHERE id = ?
      `).run(parsed.status, parsed.elapsedMs ?? null, now, endedAt, session.id);

      recordActivity(db, {
        eventType: `SIM_${parsed.status.toUpperCase()}`,
        severity: parsed.status === 'stopped' ? 'warning' : 'info',
        actor: req.user?.email || 'Sandbox Operator',
        message: `Simulation ${session.id} transitioned to ${parsed.status.toUpperCase()} (${session.generated_count} msgs)`,
      });

      const updated = db
        .prepare(`
          SELECT
            id, actor_label as actorLabel, target_sink as targetSink,
            sender_name as senderName, category,
            target_quantity as targetQuantity, generated_count as generatedCount,
            speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
            started_at as startedAt, ended_at as endedAt
          FROM simulation_sessions WHERE id = ?
        `)
        .get(session.id);

      return res.json({ session: updated });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
