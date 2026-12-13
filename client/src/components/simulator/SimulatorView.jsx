import {
  Dices,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { DEMO_PHONE_PRESETS } from '../../utils/demoGenerator';
import { formatDuration } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { LiveConsolePanel } from '../console/LiveConsolePanel';
import { VirtualPhonePreview } from './VirtualPhonePreview';

const SPEED_PRESETS = [
  { label: '1/s', value: 1, tag: 'Standard' },
  { label: '15/s', value: 15, tag: 'Fast' },
  { label: '60/s', value: 60, tag: 'Turbo' },
  { label: '150/s', value: 150, tag: 'Hyper' },
  { label: '500/s', value: 500, tag: 'STORM MAX' },
];

const QUANTITY_PRESETS = [10, 50, 100, 500, 1000, 2500];

export function SimulatorView({ engine, maxSpeedAllowed = 500, maxQuantityAllowed = 5000 }) {
  const {
    config,
    setConfig,
    status,
    generatedCount,
    elapsedMs,
    actualSpeed,
    consoleMessages,
    starting,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    resetSimulation,
    generateRandomMessage,
    clearConsoleView,
  } = engine;

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const isRunning = status === 'running';
  const isPaused = status === 'paused';
  const isLocked = isRunning || isPaused;

  const progressPct = Math.min(
    100,
    Math.round((generatedCount / Math.max(1, Number(config.quantity) || 1)) * 100)
  );

  const insertToken = (token) => {
    setConfig((prev) => ({
      ...prev,
      messageTemplate: `${prev.messageTemplate}${prev.messageTemplate.endsWith(' ') ? '' : ' '}${token}`.slice(
        0,
        320
      ),
    }));
  };

  const handleResetClick = () => {
    if (isLocked || consoleMessages.length > 0 || generatedCount > 0) {
      setResetConfirmOpen(true);
    } else {
      resetSimulation();
    }
  };

  const remainingMsgs = Math.max(0, (Number(config.quantity) || 0) - generatedCount);
  const etaSeconds =
    isRunning && config.speedMsgPerSec > 0
      ? (remainingMsgs / config.speedMsgPerSec).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      {/* Safety Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-cyan-800 dark:text-cyan-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-cyan-500" />
          <span>
            <strong>Controlled Demo Environment:</strong> All generated SMS messages and fictional{' '}
            <code className="rounded bg-slate-900/60 px-1.5 py-0.5 font-mono text-purple-300">
              DEMO-XXXX-VOID
            </code>{' '}
            OTPs stay strictly inside this app.
          </span>
        </div>
        <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
          MAX SPEED: {maxSpeedAllowed} MSG/S
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Simulator Controls */}
        <section className="glass-card space-y-5 p-5 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
              <Zap className="h-5 w-5 text-cyan-500" />
              Simulation Configurator
            </h2>
            <span
              data-testid="sim-status-pill"
              className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                isRunning
                  ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40'
                  : isPaused
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : status === 'completed'
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                      : 'bg-slate-500/15 text-slate-400 border border-slate-600/30'
              }`}
            >
              {status}
            </span>
          </div>

          {/* Demo Phone Number */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Demo Phone Number / Virtual Sink ID
            </label>
            <input
              type="text"
              data-testid="sim-phone-input"
              disabled={isLocked}
              value={config.targetPhone}
              onChange={(e) => setConfig((p) => ({ ...p, targetPhone: e.target.value }))}
              placeholder="+1 (555) 010-0042"
              className="cyber-input font-mono"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_PHONE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setConfig((p) => ({ ...p, targetPhone: preset.value }))}
                  className="rounded-lg border border-slate-300/80 bg-slate-100/80 px-2 py-1 font-mono text-[10px] text-slate-700 transition hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {preset.value}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Sender Name */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Custom Sender Name
            </label>
            <input
              type="text"
              data-testid="sim-sender-input"
              disabled={isLocked}
              maxLength={20}
              value={config.senderName}
              onChange={(e) => setConfig((p) => ({ ...p, senderName: e.target.value }))}
              placeholder="CYBER-LAB"
              className="cyber-input font-mono"
            />
          </div>

          {/* Custom SMS Message + Random Generator */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Custom SMS Message
              </label>
              <button
                type="button"
                data-testid="sim-random-btn"
                disabled={isLocked}
                onClick={generateRandomMessage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/35 bg-purple-500/10 px-2.5 py-1 text-[11px] font-semibold text-purple-600 transition hover:bg-purple-500/20 disabled:opacity-40 dark:text-purple-300"
              >
                <Dices className="h-3.5 w-3.5" />
                Random Fictional SMS
              </button>
            </div>
            <textarea
              rows={3}
              data-testid="sim-message-input"
              disabled={isLocked}
              maxLength={320}
              value={config.messageTemplate}
              onChange={(e) => setConfig((p) => ({ ...p, messageTemplate: e.target.value }))}
              placeholder="Enter demo SMS payload..."
              className="cyber-input resize-none font-mono text-xs"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {['{{SEQ}}', '{{DEMO_OTP}}', '{{TIME}}'].map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    disabled={isLocked}
                    onClick={() => insertToken(tok)}
                    className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-600 hover:bg-cyan-500/20 disabled:opacity-40 dark:text-cyan-300"
                  >
                    + {tok}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {config.messageTemplate.length}/320 chars
              </span>
            </div>

            <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={config.randomize}
                onChange={(e) => setConfig((p) => ({ ...p, randomize: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-600 accent-cyan-500"
              />
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                Randomize fictional sender & message on every packet
              </span>
            </label>
          </div>

          {/* Ultra-Fast Speed Slider */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Gauge className="h-4 w-4 text-cyan-500" />
                Simulation Speed
              </span>
              <span className="font-mono text-sm font-bold text-cyan-600 dark:text-cyan-300">
                {config.speedMsgPerSec} msg/sec
              </span>
            </div>
            <input
              type="range"
              data-testid="sim-speed-slider"
              min={1}
              max={maxSpeedAllowed}
              value={Math.min(config.speedMsgPerSec, maxSpeedAllowed)}
              onChange={(e) =>
                setConfig((p) => ({ ...p, speedMsgPerSec: Number(e.target.value) }))
              }
              className="w-full accent-cyan-500"
            />
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {SPEED_PRESETS.filter((s) => s.value <= maxSpeedAllowed).map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  data-testid={`speed-preset-${preset.value}`}
                  onClick={() => setConfig((p) => ({ ...p, speedMsgPerSec: preset.value }))}
                  className={`rounded-lg border px-1.5 py-1.5 text-center font-mono text-[10px] font-bold transition ${
                    config.speedMsgPerSec === preset.value
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-600 dark:text-cyan-300'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <div>{preset.label}</div>
                  <div className="text-[9px] font-normal opacity-80">{preset.tag}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selector */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Message Quantity
              </label>
              <span className="font-mono text-xs text-slate-500">Max {maxQuantityAllowed}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {QUANTITY_PRESETS.filter((q) => q <= maxQuantityAllowed).map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setConfig((p) => ({ ...p, quantity: qty }))}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition disabled:opacity-40 ${
                    Number(config.quantity) === qty
                      ? 'border-purple-400 bg-purple-500/20 text-purple-600 dark:text-purple-300'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {qty}
                </button>
              ))}
              <input
                type="number"
                data-testid="sim-quantity-input"
                disabled={isLocked}
                min={1}
                max={maxQuantityAllowed}
                value={config.quantity}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    quantity: Math.max(1, Math.min(maxQuantityAllowed, Number(e.target.value) || 1)),
                  }))
                }
                className="cyber-input w-24 py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          {/* Control Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
            {isPaused ? (
              <button
                type="button"
                data-testid="sim-resume-btn"
                onClick={resumeSimulation}
                className="cyber-btn-primary col-span-2 sm:col-span-1"
              >
                <Play className="h-4 w-4" />
                Resume
              </button>
            ) : (
              <button
                type="button"
                data-testid="sim-start-btn"
                disabled={isRunning || starting}
                onClick={() => startSimulation()}
                className="cyber-btn-primary col-span-2 sm:col-span-1"
              >
                <Play className="h-4 w-4" />
                {starting ? 'Starting...' : 'Start'}
              </button>
            )}

            <button
              type="button"
              data-testid="sim-pause-btn"
              disabled={!isRunning}
              onClick={pauseSimulation}
              className="cyber-btn-secondary"
            >
              <Pause className="h-4 w-4" />
              Pause
            </button>

            <button
              type="button"
              data-testid="sim-stop-btn"
              disabled={!isLocked}
              onClick={stopSimulation}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-300"
            >
              <Square className="h-4 w-4" />
              Stop
            </button>

            <button
              type="button"
              data-testid="sim-reset-btn"
              onClick={handleResetClick}
              className="cyber-btn-secondary"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          {/* Live Progress Telemetry */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="mb-2 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                Progress:{' '}
                <strong data-testid="sim-progress-count" className="text-slate-900 dark:text-white">
                  {generatedCount} / {config.quantity}
                </strong>
              </span>
              <span className="font-bold text-cyan-600 dark:text-cyan-300">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <div>
                Speed: <strong className="text-slate-900 dark:text-slate-200">{actualSpeed} /s</strong>
              </div>
              <div>
                Elapsed:{' '}
                <strong className="text-slate-900 dark:text-slate-200">
                  {formatDuration(elapsedMs)}
                </strong>
              </div>
              <div>
                ETA: <strong className="text-slate-900 dark:text-slate-200">{etaSeconds}s</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Embedded Live Console + Virtual Device Preview */}
        <div className="space-y-6 xl:col-span-7">
          <LiveConsolePanel
            messages={consoleMessages}
            simStatus={status}
            speedMsgPerSec={config.speedMsgPerSec}
            onClearView={clearConsoleView}
            heightClass="h-[430px]"
          />

          <VirtualPhonePreview
            messages={consoleMessages}
            targetPhone={config.targetPhone}
          />
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Simulation Buffer?"
        description="This will halt any active simulation stream and clear the live console counter and terminal output."
        confirmLabel="Reset Simulator"
        danger={false}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={async () => {
          setResetConfirmOpen(false);
          await resetSimulation();
        }}
      />
    </div>
  );
}
