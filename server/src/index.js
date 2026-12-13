import { createApp } from './app.js';
import { env } from './config/env.js';

const { app } = createApp();

app.listen(env.port, () => {
  console.log(`\n====================================================`);
  console.log(`  SMS STORM 2026 — Local Simulation Backend`);
  console.log(`  Status   : ONLINE (DEMO MODE / ZERO REAL SMS TX)`);
  console.log(`  Port     : http://localhost:${env.port}`);
  console.log(`  Env      : ${env.nodeEnv}`);
  console.log(`====================================================\n`);
});
