import express from 'express';
import { getAppSettings } from '../db/database.js';

export function createHealthRouter(db) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    const t0 = performance.now();
    db.prepare('SELECT 1').get();
    const dbLatencyMs = Math.max(1, Math.round(performance.now() - t0));
    const settings = getAppSettings(db);

    res.json({
      status: 'ok',
      service: 'SMS STORM 2026 Simulation API',
      demoMode: true,
      realSmsSendingEnabled: false,
      uptimeSeconds: Math.round(process.uptime()),
      dbLatencyMs,
      config: {
        maxSpeedMsgPerSec: settings.maxSpeedMsgPerSec,
        maxBatchQuantity: settings.maxBatchQuantity,
        enablePublicSimulator: settings.enablePublicSimulator,
        strictDemoPrefixOnly: settings.strictDemoPrefixOnly,
        demoWatermarkLabel: settings.demoWatermarkLabel,
      },
    });
  });

  return router;
}
