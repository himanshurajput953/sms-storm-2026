import express from 'express';

export function createAnalyticsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const range = String(req.query.range || 'all');
    let cutoffIso = null;
    if (range === '1h') {
      cutoffIso = new Date(Date.now() - 3_600_000).toISOString();
    } else if (range === '24h') {
      cutoffIso = new Date(Date.now() - 86_400_000).toISOString();
    }

    const msgWhere = cutoffIso ? 'WHERE created_at >= ?' : '';
    const msgParams = cutoffIso ? [cutoffIso] : [];

    // 1. Messages generated over time (bucketed by minute/hour label)
    const timeSeriesRaw = db
      .prepare(`
        SELECT strftime('%H:%M', created_at) as bucket, COUNT(*) as count
        FROM simulated_messages
        ${msgWhere}
        GROUP BY strftime('%Y-%m-%d %H:%M', created_at)
        ORDER BY MIN(created_at) ASC
        LIMIT 30
      `)
      .all(...msgParams);

    // 2. Simulation session history
    const sessionHistory = db
      .prepare(`
        SELECT
          id, sender_name as senderName, category,
          generated_count as generatedCount, target_quantity as targetQuantity,
          speed_msg_per_sec as speedMsgPerSec, elapsed_ms as elapsedMs,
          status, started_at as startedAt
        FROM simulation_sessions
        ORDER BY started_at DESC
        LIMIT 12
      `)
      .all()
      .reverse();

    // 3. Messages per minute (recent 12 minute windows)
    const mpmRows = db
      .prepare(`
        SELECT strftime('%H:%M', created_at) as minuteLabel, COUNT(*) as count
        FROM simulated_messages
        ${msgWhere}
        GROUP BY strftime('%Y-%m-%d %H:%M', created_at)
        ORDER BY MIN(created_at) DESC
        LIMIT 12
      `)
      .all(...msgParams)
      .reverse();

    // 4. Category distribution & speed metrics
    const categoryStats = db
      .prepare(`
        SELECT category, COUNT(*) as count
        FROM simulated_messages
        ${msgWhere}
        GROUP BY category
        ORDER BY count DESC
      `)
      .all(...msgParams);

    const summary = db
      .prepare(`
        SELECT
          COUNT(*) as totalSessions,
          COALESCE(SUM(generated_count), 0) as totalMessages,
          COALESCE(AVG(speed_msg_per_sec), 0) as avgSpeedMsgPerSec,
          COALESCE(MAX(speed_msg_per_sec), 0) as peakSpeedMsgPerSec,
          COALESCE(SUM(elapsed_ms), 0) as totalDurationMs
        FROM simulation_sessions
      `)
      .get();

    const avgMpm =
      mpmRows.length > 0
        ? Math.round(mpmRows.reduce((acc, r) => acc + r.count, 0) / mpmRows.length)
        : 0;

    res.json({
      range,
      messagesOverTime: timeSeriesRaw,
      sessionHistory,
      messagesPerMinute: mpmRows,
      categoryDistribution: categoryStats,
      summary: {
        totalSessions: summary.totalSessions,
        totalMessages: summary.totalMessages,
        avgSpeedMsgPerSec: Number(summary.avgSpeedMsgPerSec.toFixed(1)),
        peakSpeedMsgPerSec: summary.peakSpeedMsgPerSec,
        totalDurationMs: summary.totalDurationMs,
        avgMessagesPerMinute: avgMpm,
        simulatedSuccessRate: 100,
      },
    });
  });

  return router;
}
