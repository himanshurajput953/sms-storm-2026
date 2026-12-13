import express from 'express';
import { getAppSettings } from '../db/database.js';

export function createDashboardRouter(db) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    const t0 = performance.now();

    const msgStats = db
      .prepare('SELECT COUNT(*) as totalMessages FROM simulated_messages')
      .get();

    const sessionStats = db
      .prepare(`
        SELECT
          COUNT(*) as totalSessions,
          COALESCE(SUM(CASE WHEN status IN ('running', 'paused') THEN 1 ELSE 0 END), 0) as activeSessions,
          COALESCE(SUM(elapsed_ms), 0) as totalDurationMs,
          COALESCE(AVG(generated_count), 0) as avgMessagesPerSession,
          COALESCE(AVG(speed_msg_per_sec), 0) as avgSpeed,
          COALESCE(MAX(speed_msg_per_sec), 0) as peakSpeed
        FROM simulation_sessions
      `)
      .get();

    const recentActivity = db
      .prepare(`
        SELECT id, event_type as eventType, severity, actor, message, created_at as createdAt
        FROM activity_logs
        ORDER BY id DESC
        LIMIT 12
      `)
      .all();

    const recentSessions = db
      .prepare(`
        SELECT
          id, actor_label as actorLabel, target_sink as targetSink,
          sender_name as senderName, category,
          target_quantity as targetQuantity, generated_count as generatedCount,
          speed_msg_per_sec as speedMsgPerSec, status, elapsed_ms as elapsedMs,
          started_at as startedAt, ended_at as endedAt
        FROM simulation_sessions
        ORDER BY started_at DESC
        LIMIT 6
      `)
      .all();

    const dbLatencyMs = Math.max(1, Math.round(performance.now() - t0));
    const settings = getAppSettings(db);

    res.json({
      kpis: {
        totalSimulatedMessages: msgStats.totalMessages,
        activeSessions: sessionStats.activeSessions,
        totalSessions: sessionStats.totalSessions,
        totalDurationMs: sessionStats.totalDurationMs,
        messagesPerSession: Number(sessionStats.avgMessagesPerSession.toFixed(1)),
        averageSpeedMsgPerSec: Number(sessionStats.avgSpeed.toFixed(1)),
        peakSpeedMsgPerSec: sessionStats.peakSpeed,
      },
      recentActivity,
      recentSessions,
      systemStatus: {
        engine: 'ONLINE',
        mode: 'DEMO MODE • LOCAL ONLY',
        telecomTransmission: 'BLOCKED (SANDBOX)',
        dbStatus: 'HEALTHY',
        dbLatencyMs,
        rateLimiter: 'ARMED',
        maxAllowedSpeed: settings.maxSpeedMsgPerSec,
      },
    });
  });

  return router;
}
