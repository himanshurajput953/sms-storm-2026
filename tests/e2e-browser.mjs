import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(import.meta.dirname, '..');
const chromeCandidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
if (!executablePath) {
  throw new Error('Neither Chrome nor Edge executable found for E2E verification.');
}

const tempDbPath = path.join(os.tmpdir(), `sms_storm_e2e_${Date.now()}.db`);

async function waitForUrl(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for server startup
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function run() {
  const serverProc = spawn(process.execPath, ['server/src/index.js'], {
    cwd: rootDir,
    env: {
      ...process.env,
      PORT: '4000',
      DB_PATH: tempDbPath,
      NODE_ENV: 'development',
    },
    stdio: 'pipe',
  });

  const viteBin = path.join(rootDir, 'client', 'node_modules', 'vite', 'bin', 'vite.js');
  const clientProc = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
    {
      cwd: path.join(rootDir, 'client'),
      env: { ...process.env },
      stdio: 'pipe',
    }
  );
  clientProc.stderr.on('data', (d) => process.stderr.write(`[VITE] ${d}`));
  serverProc.stderr.on('data', (d) => process.stderr.write(`[API] ${d}`));

  let browser;
  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];
  try {
    await waitForUrl('http://127.0.0.1:4000/api/health');
    await waitForUrl('http://127.0.0.1:5173');

    browser = await chromium.launch({
      executablePath,
      headless: true,
    });

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('/favicon')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    console.log('1. Loading SMS STORM 2026 Dashboard...');
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });

    const demoBadge = await page.getByTestId('demo-mode-badge').textContent();
    assert.ok(demoBadge.includes('DEMO MODE'), 'DEMO MODE badge must be visible');

    console.log('2. Testing Dashboard Quick 150-Msg Turbo Burst (500 msg/s)...');
    const burstStart = Date.now();
    await page.getByTestId('dashboard-quick-burst').click();
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="sim-progress-count"]');
      return el && el.textContent.includes('150 / 150');
    }, { timeout: 10_000 });
    const burstMs = Date.now() - burstStart;
    console.log(`   -> 150 messages simulated & streamed in ${burstMs}ms`);
    assert.ok(burstMs < 6000, 'High-speed burst should finish swiftly');

    const streamText = await page.getByTestId('live-console-stream').textContent();
    assert.ok(streamText.includes('SIM_DELIVERED'), 'Console must show delivery status');

    console.log('3. Testing Simulator Reset + Confirmation Dialog...');
    await page.getByTestId('sim-reset-btn').click();
    await page.getByTestId('confirm-dialog-accept').click();
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="sim-progress-count"]');
      return el && el.textContent.startsWith('0 /');
    });

    console.log('4. Testing Random Generator + Pause / Resume / Stop lifecycle...');
    await page.getByTestId('sim-random-btn').click();
    await page.getByTestId('speed-preset-15').click();
    await page.getByTestId('sim-quantity-input').fill('80');
    await page.getByTestId('sim-start-btn').click();
    await page.waitForTimeout(350);
    await page.getByTestId('sim-pause-btn').click();
    assert.equal((await page.getByTestId('sim-status-pill').textContent()).trim().toLowerCase(), 'paused');

    await page.getByTestId('sim-resume-btn').click();
    assert.equal((await page.getByTestId('sim-status-pill').textContent()).trim().toLowerCase(), 'running');
    await page.waitForTimeout(250);
    await page.getByTestId('sim-stop-btn').click();
    assert.equal((await page.getByTestId('sim-status-pill').textContent()).trim().toLowerCase(), 'stopped');

    console.log('5. Testing Dedicated Live Console Tab, Search Filter & Light/Dark Theme Toggle...');
    await page.getByTestId('nav-console').click();
    await page.getByPlaceholder('Filter logs...').fill('DEMO');
    await page.getByLabel('Clear console filter').click();
    await page.getByTestId('theme-toggle').click();
    const isLight = await page.evaluate(() => !document.documentElement.classList.contains('dark'));
    assert.equal(isLight, true, 'Theme toggle should switch to light mode');
    await page.getByTestId('theme-toggle').click();
    const isDarkAgain = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    assert.equal(isDarkAgain, true, 'Theme toggle should switch back to dark mode');

    console.log('6. Testing Templates Module, Custom Template Creation & Loading into Simulator...');
    await page.getByTestId('nav-templates').click();
    await page.getByTestId('new-template-btn').click();
    await page.getByPlaceholder('e.g. Demo Vault Notice').fill('E2E Cyber Notice');
    await page.getByPlaceholder('Supports {{SEQ}}, {{DEMO_OTP}}, {{TIME}}').fill('E2E verified #{{SEQ}} {{DEMO_OTP}}');
    await page.getByRole('button', { name: 'Save Template' }).click();
    await page.waitForTimeout(300);
    await page.getByTestId('tpl-cat-otp').click();
    await page.getByTestId('use-template-tpl-otp-01').click();
    // Should redirect to Simulator with template loaded
    await page.waitForSelector('[data-testid="sim-sender-input"]');
    const loadedSender = await page.getByTestId('sim-sender-input').inputValue();
    assert.equal(loadedSender, 'SIM-AUTH');

    console.log('7. Testing Analytics Module (4 Chart.js canvases)...');
    await page.getByTestId('nav-analytics').click();
    await page.waitForTimeout(450);
    const canvasCount = await page.locator('canvas').count();
    assert.equal(canvasCount, 4, 'Expected 4 Chart.js canvases on Analytics view');
    const allCanvasesSized = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('canvas')).every((c) => {
        const rect = c.getBoundingClientRect();
        return rect.width > 100 && rect.height > 100;
      });
    });
    assert.equal(allCanvasesSized, true, 'All 4 charts must render with valid dimensions');

    console.log('8. Testing Admin Authentication, Sub-Tabs, Settings Save & Clear History...');
    await page.getByTestId('nav-admin').click();
    await page.getByTestId('admin-gate-demo-login').click();
    await page.waitForSelector('[data-testid="admin-tab-settings"]');

    await page.getByTestId('admin-tab-logs').click();
    await page.getByTestId('admin-tab-users').click();
    await page.getByTestId('admin-tab-settings').click();
    await page.getByTestId('admin-save-settings').click();

    await page.getByTestId('admin-tab-sessions').click();
    await page.getByTestId('admin-clear-history-btn').click();
    await page.getByTestId('confirm-dialog-accept').click();
    await page.waitForTimeout(400);

    console.log('9. Testing Responsive Tablet (768x1024) & Mobile (390x844) Layouts...');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(200);
    const tabletNoOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth + 2;
    });
    assert.equal(tabletNoOverflow, true, 'Tablet layout must not overflow horizontally');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    const noHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth + 2;
    });
    assert.equal(noHorizontalOverflow, true, 'Mobile layout must not overflow horizontally');

    // Open mobile menu and navigate back to dashboard
    await page.getByLabel('Open navigation menu').click();
    await page.getByTestId('mobile-nav-dashboard').click();
    await page.waitForTimeout(300);

    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedResponses, [], `Unexpected HTTP errors: ${failedResponses.join('; ')}`);

    console.log('\nALL E2E BROWSER VERIFICATION CHECKS PASSED WITH ZERO ERRORS!');
  } catch (err) {
    if (browser) {
      try {
        console.error('[E2E CONSOLE ERRORS]', consoleErrors);
        console.error('[E2E PAGE ERRORS]', pageErrors);
        const pages = browser.contexts()[0]?.pages() || [];
        if (pages[0]) {
          const text = await pages[0].evaluate(() => document.body.innerText.slice(0, 600));
          console.error('[E2E PAGE SNAPSHOT]', text);
        }
      } catch {
        // Ignore snapshot error
      }
    }
    throw err;
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
    clientProc.kill('SIGTERM');
    try {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
      if (fs.existsSync(`${tempDbPath}-wal`)) fs.unlinkSync(`${tempDbPath}-wal`);
      if (fs.existsSync(`${tempDbPath}-shm`)) fs.unlinkSync(`${tempDbPath}-shm`);
    } catch {
      // Ignore temp cleanup
    }
  }
}

run().catch((err) => {
  console.error('E2E Verification Failed:', err);
  process.exit(1);
});
