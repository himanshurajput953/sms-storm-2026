import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

async function startTestServer(rateLimitOverrides) {
  const { app, db } = createApp({
    dbPath: ':memory:',
    rateLimitOverrides,
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    db,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
}

async function jsonReq(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

test('SMS STORM 2026 Backend API & Security Suite', async (t) => {
  const ctx = await startTestServer({ apiMax: 500, simMax: 500, authMax: 50 });

  t.after(async () => {
    await ctx.close();
  });

  await t.test('GET /api/health reports DEMO MODE and zero live SMS sending', async () => {
    const { status, data } = await jsonReq(ctx.baseUrl, '/api/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.demoMode, true);
    assert.equal(data.realSmsSendingEnabled, false);
    assert.equal(typeof data.dbLatencyMs, 'number');
  });

  await t.test('GET /api/templates returns all 6 fictional categories and random sample', async () => {
    const { status, data } = await jsonReq(ctx.baseUrl, '/api/templates');
    assert.equal(status, 200);
    const categories = new Set(data.templates.map((tpl) => tpl.category));
    for (const expected of ['welcome', 'shopping', 'banking', 'delivery', 'education', 'otp']) {
      assert.ok(categories.has(expected), `Expected category ${expected}`);
    }

    const sampleRes = await jsonReq(ctx.baseUrl, '/api/templates/random-sample');
    assert.equal(sampleRes.status, 200);
    assert.ok(sampleRes.data.sample.body.length > 0);
  });

  await t.test('Simulation input validation rejects malformed or over-limit payloads', async () => {
    const badSpeed = await jsonReq(ctx.baseUrl, '/api/simulations', {
      method: 'POST',
      body: {
        targetPhone: '+1 (555) 010-0042',
        senderName: 'CYBER-LAB',
        messageTemplate: 'Hello demo',
        quantity: 20,
        speedMsgPerSec: 9999,
      },
    });
    assert.equal(badSpeed.status, 400);

    const badSender = await jsonReq(ctx.baseUrl, '/api/simulations', {
      method: 'POST',
      body: {
        targetPhone: '+1 (555) 010-0042',
        senderName: '<script>alert(1)</script>',
        messageTemplate: 'Hello demo',
        quantity: 10,
        speedMsgPerSec: 10,
      },
    });
    assert.equal(badSender.status, 400);
  });

  await t.test('PII protection masks non-555 phone numbers before persistence', async () => {
    const res = await jsonReq(ctx.baseUrl, '/api/simulations', {
      method: 'POST',
      body: {
        targetPhone: '+1 415 890 4321',
        senderName: 'PRIVACY-TEST',
        messageTemplate: 'Demo test message #{{SEQ}}',
        quantity: 5,
        speedMsgPerSec: 50,
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.data.session.targetSink.includes('VIRTUAL-SINK'));
    assert.ok(!res.data.session.targetSink.includes('415'));
    assert.ok(!res.data.session.targetSink.includes('890'));
  });

  await t.test('High-speed batch ingestion & lifecycle controls (start, batch, pause, stop)', async () => {
    const createRes = await jsonReq(ctx.baseUrl, '/api/simulations', {
      method: 'POST',
      body: {
        targetPhone: '+1 (555) 012-0077',
        senderName: 'TURBO-SIM',
        messageTemplate: 'Turbo payload #{{SEQ}} OTP {{DEMO_OTP}}',
        quantity: 250,
        speedMsgPerSec: 250,
        category: 'otp',
      },
    });
    assert.equal(createRes.status, 201);
    const simId = createRes.data.session.id;

    const batch = Array.from({ length: 150 }, (_, idx) => ({
      sequenceNo: idx + 1,
      senderName: 'TURBO-SIM',
      body: `Turbo payload #${idx + 1} OTP DEMO-0001-VOID`,
      category: 'otp',
      deliveryStatus: 'SIM_DELIVERED',
      simLatencyMs: 1,
    }));

    const batchRes = await jsonReq(ctx.baseUrl, `/api/simulations/${simId}/batch`, {
      method: 'POST',
      body: { messages: batch, elapsedMs: 600 },
    });
    assert.equal(batchRes.status, 200);
    assert.equal(batchRes.data.inserted, 150);
    assert.equal(batchRes.data.session.generatedCount, 150);

    const pauseRes = await jsonReq(ctx.baseUrl, `/api/simulations/${simId}/state`, {
      method: 'PATCH',
      body: { status: 'paused', elapsedMs: 620 },
    });
    assert.equal(pauseRes.status, 200);
    assert.equal(pauseRes.data.session.status, 'paused');

    const genRes = await jsonReq(ctx.baseUrl, `/api/simulations/${simId}/generate`, {
      method: 'POST',
      body: { count: 100 },
    });
    assert.equal(genRes.status, 200);
    assert.equal(genRes.data.generatedCount, 100);

    const detailRes = await jsonReq(ctx.baseUrl, `/api/simulations/${simId}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.session.generatedCount, 250);
    assert.equal(detailRes.data.session.status, 'completed');
  });

  await t.test('Dashboard and Analytics endpoints return updated aggregates', async () => {
    const dash = await jsonReq(ctx.baseUrl, '/api/dashboard');
    assert.equal(dash.status, 200);
    assert.ok(dash.data.kpis.totalSimulatedMessages >= 250);

    const analytics = await jsonReq(ctx.baseUrl, '/api/analytics?range=all');
    assert.equal(analytics.status, 200);
    assert.ok(Array.isArray(analytics.data.messagesOverTime));
    assert.ok(Array.isArray(analytics.data.sessionHistory));
    assert.ok(Array.isArray(analytics.data.messagesPerMinute));
    assert.ok(Array.isArray(analytics.data.categoryDistribution));
  });

  await t.test('Authentication & RBAC protect Admin endpoints', async () => {
    // Unauthenticated admin request blocked
    const unauth = await jsonReq(ctx.baseUrl, '/api/admin/overview');
    assert.equal(unauth.status, 401);

    // Operator login works, but admin route returns 403
    const opLogin = await jsonReq(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'operator@smsstorm.demo', password: 'OperatorDemo!2026' },
    });
    assert.equal(opLogin.status, 200);
    const opForbidden = await jsonReq(ctx.baseUrl, '/api/admin/overview', {
      token: opLogin.data.token,
    });
    assert.equal(opForbidden.status, 403);

    // Bad password returns 401
    const badLogin = await jsonReq(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@smsstorm.demo', password: 'WrongPassword123' },
    });
    assert.equal(badLogin.status, 401);

    // Admin login succeeds and unlocks admin routes
    const adminLogin = await jsonReq(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@smsstorm.demo', password: 'AdminDemo!2026' },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const overview = await jsonReq(ctx.baseUrl, '/api/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.users.every((u) => u.password_hash === undefined));

    // Create & update a demo user
    const createdUser = await jsonReq(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'QA Analyst',
        email: 'qa@smsstorm.demo',
        password: 'QaPassword!2026',
        role: 'operator',
      },
    });
    assert.equal(createdUser.status, 201);

    // Update settings
    const settingsRes = await jsonReq(ctx.baseUrl, '/api/admin/settings', {
      method: 'PATCH',
      token: adminToken,
      body: { maxSpeedMsgPerSec: 250, maxBatchQuantity: 4000 },
    });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.data.settings.maxBatchQuantity, 4000);

    // Clear history
    const clearRes = await jsonReq(ctx.baseUrl, '/api/admin/history/clear', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.data.cleared, true);
  });
});

test('Rate limiter triggers HTTP 429 on excessive simulation bursts', async () => {
  const ctx = await startTestServer({ apiMax: 200, simMax: 3, windowMs: 60_000 });
  try {
    const payload = {
      targetPhone: '+1 (555) 010-0042',
      senderName: 'LIMIT-TEST',
      messageTemplate: 'Rate check #{{SEQ}}',
      quantity: 5,
      speedMsgPerSec: 10,
    };

    const r1 = await jsonReq(ctx.baseUrl, '/api/simulations', { method: 'POST', body: payload });
    const r2 = await jsonReq(ctx.baseUrl, '/api/simulations', { method: 'POST', body: payload });
    const r3 = await jsonReq(ctx.baseUrl, '/api/simulations', { method: 'POST', body: payload });
    const r4 = await jsonReq(ctx.baseUrl, '/api/simulations', { method: 'POST', body: payload });

    assert.equal(r1.status, 201);
    assert.equal(r2.status, 201);
    assert.equal(r3.status, 201);
    assert.equal(r4.status, 429);
    assert.equal(r4.data.code, 'SIM_RATE_LIMITED');
  } finally {
    await ctx.close();
  }
});
