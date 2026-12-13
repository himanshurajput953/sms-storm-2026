import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Clock,
  Cpu,
  Database,
  Gauge,
  MessageSquareText,
  Radio,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { formatDateTimeShort, formatDuration, formatNumber } from '../../utils/formatters';
import { StatCard } from '../common/StatCard';

const SEVERITY_BADGE = {
  success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  security: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  info: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
};

export function DashboardView({
  data,
  loading,
  onRefresh,
  onNavigate,
  onQuickBurst,
  simStatus,
  activeGeneratedCount,
}) {
  const kpis = data?.kpis || {
    totalSimulatedMessages: 0,
    activeSessions: 0,
    totalSessions: 0,
    totalDurationMs: 0,
    messagesPerSession: 0,
    averageSpeedMsgPerSec: 0,
    peakSpeedMsgPerSec: 0,
  };

  const system = data?.systemStatus || {
    engine: 'ONLINE',
    mode: 'DEMO MODE • LOCAL ONLY',
    telecomTransmission: 'BLOCKED (SANDBOX)',
    dbStatus: 'HEALTHY',
    dbLatencyMs: 1,
    rateLimiter: 'ARMED',
    maxAllowedSpeed: 500,
  };

  const displayTotalMsgs =
    kpis.totalSimulatedMessages + (simStatus === 'running' ? activeGeneratedCount : 0);

  return (
    <div className="space-y-6">
      {/* Hero Telemetry Strip */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card relative overflow-hidden border border-cyan-500/25 p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              SANDBOX ENGINE READY • UP TO {system.maxAllowedSpeed} SIM MSG/SEC
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Controlled SMS Simulation Command Center
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Generate high-speed fictional SMS streams inside an isolated local environment.
              Zero external telecom gateways or real phone transmissions ever occur.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="dashboard-quick-burst"
              onClick={onQuickBurst}
              className="cyber-btn-primary"
            >
              <Zap className="h-4 w-4" />
              Quick 150-Msg Turbo Burst
            </button>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="cyber-btn-secondary"
            >
              Open Simulator
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh dashboard metrics"
              className="cyber-btn-secondary px-3"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </motion.section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Simulated Messages"
          value={formatNumber(displayTotalMsgs)}
          subtitle={`Across ${formatNumber(kpis.totalSessions)} sandbox sessions`}
          icon={MessageSquareText}
          accent="cyan"
          badge="100% LOCAL SANDBOX"
          onClick={() => onNavigate('console')}
        />
        <StatCard
          title="Active Simulation Sessions"
          value={simStatus === 'running' ? Math.max(1, kpis.activeSessions) : kpis.activeSessions}
          subtitle={
            simStatus === 'running'
              ? 'Live high-speed stream active'
              : 'Ready for instant burst launch'
          }
          icon={Activity}
          accent="emerald"
          badge={simStatus === 'running' ? 'STREAMING NOW' : 'STANDBY'}
          onClick={() => onNavigate('simulator')}
        />
        <StatCard
          title="Total Simulation Duration"
          value={formatDuration(kpis.totalDurationMs)}
          subtitle="Cumulative execution runtime"
          icon={Clock}
          accent="purple"
          badge={`PEAK ${kpis.peakSpeedMsgPerSec} MSG/S`}
          onClick={() => onNavigate('analytics')}
        />
        <StatCard
          title="Messages / Session"
          value={kpis.messagesPerSession}
          subtitle={`Avg rate ${kpis.averageSpeedMsgPerSec} msg/sec`}
          icon={Gauge}
          accent="blue"
          badge="VIEW ANALYTICS →"
          onClick={() => onNavigate('analytics')}
        />
      </section>

      {/* Main Content Split: Recent Activity + System Status */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent Activity Feed */}
        <section className="glass-card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Terminal className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Recent Simulation & Security Activity
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
            >
              Full Audit Logs →
            </button>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {(data?.recentActivity || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                No activity recorded yet. Start a demo simulation to generate telemetry.
              </div>
            ) : (
              data.recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800/80 dark:bg-slate-900/50 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.info
                      }`}
                    >
                      {item.eventType}
                    </span>
                    <div>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {item.message}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        Actor: {item.actor}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDateTimeShort(item.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* System Status & Sandbox Guard */}
        <section className="glass-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-purple-500 dark:text-purple-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                System Status & Guardrails
              </h3>
            </div>

            <div className="space-y-3">
              <StatusRow
                label="Simulation Engine"
                value={system.engine}
                tone="emerald"
              />
              <StatusRow
                label="Operating Mode"
                value={system.mode}
                tone="cyan"
              />
              <StatusRow
                label="Telecom Network TX"
                value={system.telecomTransmission}
                tone="purple"
              />
              <StatusRow
                label="SQLite WAL Store"
                value={`${system.dbStatus} (${system.dbLatencyMs}ms)`}
                tone="emerald"
                icon={Database}
              />
              <StatusRow
                label="API Rate Limiter"
                value={system.rateLimiter}
                tone="cyan"
                icon={ShieldCheck}
              />
            </div>
          </div>

          {/* Recent Sessions Mini Preview */}
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Latest Sessions
            </p>
            <div className="space-y-2">
              {(data?.recentSessions || []).slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  onClick={() => onNavigate('simulator')}
                  className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-100/80 px-3 py-2 text-xs transition hover:bg-cyan-500/10 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-300">
                      {s.senderName}
                    </span>
                    <span className="ml-2 text-slate-500">{s.targetSink}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {s.generatedCount} msgs
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatusRow({ label, value, tone = 'emerald', icon: Icon }) {
  const dotClass =
    tone === 'emerald'
      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
      : tone === 'purple'
        ? 'bg-purple-400 shadow-[0_0_8px_#c084fc]'
        : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]';

  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800/80 dark:bg-slate-900/60">
      <span className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-400" />}
        {label}
      </span>
      <span className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
        <span className={`h-2 w-2 rounded-full ${dotClass}`} />
        {value}
      </span>
    </div>
  );
}
