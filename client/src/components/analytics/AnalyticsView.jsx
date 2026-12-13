import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { BarChart3, Clock, Gauge, RefreshCw, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { formatDuration, formatNumber } from '../../utils/formatters';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
);

export function AnalyticsView() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [range, setRange] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.analytics(range);
      setData(res);
    } catch (err) {
      addToast({ type: 'error', title: 'Analytics Error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [addToast, range]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const baseOptions = useMemo(() => {
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.14)';
    const tickColor = isDark ? '#94a3b8' : '#475569';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: tickColor, font: { family: 'JetBrains Mono', size: 11 } },
        },
        tooltip: {
          backgroundColor: isDark ? '#0b1329' : '#0f172a',
          titleColor: '#22d3ee',
          bodyColor: '#f8fafc',
          borderColor: 'rgba(34, 211, 238, 0.35)',
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } },
        },
      },
    };
  }, [isDark]);

  // 1. Messages generated over time
  const overTimeChart = useMemo(() => {
    const rows = data?.messagesOverTime || [];
    return {
      labels: rows.length ? rows.map((r) => r.bucket) : ['No Data'],
      datasets: [
        {
          label: 'Simulated Messages',
          data: rows.length ? rows.map((r) => r.count) : [0],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.18)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
        },
      ],
    };
  }, [data]);

  // 2. Simulation session history
  const sessionHistoryChart = useMemo(() => {
    const rows = data?.sessionHistory || [];
    return {
      labels: rows.length ? rows.map((s) => `${s.senderName} (${s.id.slice(-4)})`) : ['No Sessions'],
      datasets: [
        {
          label: 'Messages Generated',
          data: rows.length ? rows.map((s) => s.generatedCount) : [0],
          backgroundColor: 'rgba(59, 130, 246, 0.72)',
          borderColor: '#3b82f6',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  // 3. Messages per minute
  const mpmChart = useMemo(() => {
    const rows = data?.messagesPerMinute || [];
    return {
      labels: rows.length ? rows.map((r) => r.minuteLabel) : ['Current'],
      datasets: [
        {
          label: 'Messages / Minute',
          data: rows.length ? rows.map((r) => r.count) : [0],
          backgroundColor: 'rgba(168, 85, 247, 0.72)',
          borderColor: '#a855f7',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  // 4. Average simulation speed per session
  const speedChart = useMemo(() => {
    const rows = data?.sessionHistory || [];
    return {
      labels: rows.length ? rows.map((s) => s.id.slice(-6)) : ['No Runs'],
      datasets: [
        {
          label: 'Simulation Speed (msg/sec)',
          data: rows.length ? rows.map((s) => s.speedMsgPerSec) : [0],
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.18)',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    };
  }, [data]);

  const summary = data?.summary || {
    totalSessions: 0,
    totalMessages: 0,
    avgSpeedMsgPerSec: 0,
    peakSpeedMsgPerSec: 0,
    totalDurationMs: 0,
    avgMessagesPerMinute: 0,
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Simulation Telemetry Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chart.js visualizations of local sandbox throughput, session history, and speed curves.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: '1h', label: 'Last 1H' },
            { id: '24h', label: 'Last 24H' },
            { id: 'all', label: 'All Time' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                range === item.id
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-300 bg-white/70 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="cyber-btn-secondary py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricPill
          icon={TrendingUp}
          label="Total Simulated"
          value={formatNumber(summary.totalMessages)}
        />
        <MetricPill
          icon={BarChart3}
          label="Avg Msg / Minute"
          value={formatNumber(summary.avgMessagesPerMinute)}
        />
        <MetricPill
          icon={Gauge}
          label="Avg / Peak Speed"
          value={`${summary.avgSpeedMsgPerSec} / ${summary.peakSpeedMsgPerSec} msg/s`}
        />
        <MetricPill
          icon={Clock}
          label="Cumulative Runtime"
          value={formatDuration(summary.totalDurationMs)}
        />
      </div>

      {/* 2x2 Chart.js Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Messages Generated Over Time" subtitle="Chronological sandbox packet volume">
          <Line data={overTimeChart} options={baseOptions} />
        </ChartCard>

        <ChartCard title="Simulation Session History" subtitle="Messages simulated across recent runs">
          <Bar data={sessionHistoryChart} options={baseOptions} />
        </ChartCard>

        <ChartCard title="Messages Per Minute (MPM)" subtitle="Minute-bucketed local throughput">
          <Bar data={mpmChart} options={baseOptions} />
        </ChartCard>

        <ChartCard title="Average Simulation Speed" subtitle="Configured msg/sec rate across sessions">
          <Line data={speedChart} options={baseOptions} />
        </ChartCard>
      </div>
    </div>
  );
}

function MetricPill({ icon: Icon, label, value }) {
  return (
    <div className="glass-card flex items-center gap-3 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-500">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="truncate font-display text-lg font-bold text-slate-900 dark:text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="glass-card p-5">
      <div className="mb-4">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>
      <div className="h-[270px] w-full">{children}</div>
    </div>
  );
}
