import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownToLine,
  CheckCircle2,
  Download,
  Search,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  exportMessagesAsCsv,
  exportMessagesAsJson,
  formatTimestampMs,
} from '../../utils/formatters';

function highlightDemoOtp(text) {
  const parts = String(text).split(/(DEMO-\d{4}-VOID|SIM-[A-Z0-9-]+|TEST-[A-Z0-9-]+)/g);
  return parts.map((part, idx) =>
    /^(DEMO-\d{4}-VOID|SIM-[A-Z0-9-]+|TEST-[A-Z0-9-]+)$/.test(part) ? (
      <span
        key={idx}
        className="mx-0.5 rounded bg-purple-500/20 px-1.5 py-0.5 font-bold text-purple-300 border border-purple-400/30"
      >
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function LiveConsolePanel({
  messages,
  simStatus,
  speedMsgPerSec,
  onClearView,
  heightClass = 'h-[520px]',
}) {
  const [search, setSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.body?.toLowerCase().includes(q) ||
        m.senderName?.toLowerCase().includes(q) ||
        String(m.sequenceNo).includes(q)
    );
  }, [messages, search]);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filtered.length, autoScroll]);

  const highThroughputMode = speedMsgPerSec > 30;

  return (
    <div className="glass-card flex flex-col overflow-hidden border border-cyan-500/25 bg-[#040916]/95 text-slate-100">
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 bg-[#070f24] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <Terminal className="ml-1 h-4 w-4 text-cyan-400" />
          <span className="font-mono text-xs font-bold tracking-wider text-cyan-300">
            LIVE MESSAGE CONSOLE // SANDBOX
          </span>
          {simStatus === 'running' && (
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
              LIVE TX
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter logs..."
              className="w-36 rounded-lg border border-slate-700 bg-slate-900/90 py-1 pl-8 pr-7 font-mono text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-cyan-400 sm:w-44"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear console filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            title="Toggle auto-scroll"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              autoScroll
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            <ArrowDownToLine className="h-3 w-3" />
            Tail {autoScroll ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            disabled={messages.length === 0}
            onClick={() => exportMessagesAsJson(messages)}
            title="Export simulated logs as JSON"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/40 disabled:opacity-40"
          >
            <Download className="h-3 w-3" /> JSON
          </button>

          <button
            type="button"
            disabled={messages.length === 0}
            onClick={() => exportMessagesAsCsv(messages)}
            title="Export simulated logs as CSV"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/40 disabled:opacity-40"
          >
            <Download className="h-3 w-3" /> CSV
          </button>

          <button
            type="button"
            onClick={onClearView}
            title="Clear terminal screen"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Terminal Output Stream */}
      <div
        ref={scrollRef}
        data-testid="live-console-stream"
        className={`${heightClass} overflow-y-auto p-3 font-mono text-xs space-y-2 bg-[#030712]`}
      >
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
            <Terminal className="mb-2 h-8 w-8 text-cyan-500/40" />
            <p className="text-sm font-semibold text-slate-400">
              {messages.length === 0
                ? 'Awaiting simulation packets...'
                : 'No messages match your search filter.'}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Start a simulation to observe real-time local SMS delivery telemetry.
            </p>
          </div>
        ) : highThroughputMode ? (
          // Zero-overhead rendering during ultra-fast bursts (>30 msg/s)
          filtered.map((msg) => (
            <ConsoleMessageRow key={msg.id || `${msg.sequenceNo}-${msg.createdAt}`} msg={msg} />
          ))
        ) : (
          <AnimatePresence initial={false}>
            {filtered.map((msg) => (
              <motion.div
                key={msg.id || `${msg.sequenceNo}-${msg.createdAt}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.16 }}
              >
                <ConsoleMessageRow msg={msg} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Terminal Footer Bar */}
      <div className="flex items-center justify-between border-t border-cyan-500/15 bg-[#070f24] px-4 py-2 font-mono text-[11px] text-slate-400">
        <span>
          Buffer: <strong className="text-cyan-300">{filtered.length}</strong> visible entries
        </span>
        <span className="text-emerald-400">LOCAL SINK ONLY • ZERO CARRIER ROUTE</span>
      </div>
    </div>
  );
}

function ConsoleMessageRow({ msg }) {
  return (
    <div className="rounded-lg border border-slate-800/90 bg-[#070e20]/90 px-3 py-2 transition-colors hover:border-cyan-500/35">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-bold text-cyan-300">
            #{String(msg.sequenceNo).padStart(4, '0')}
          </span>
          <span className="font-bold text-blue-300">{msg.senderName}</span>
          <span className="text-slate-500">→</span>
          <span className="text-slate-400">{msg.targetSink || '+1 (555) 010-0042'}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">{formatTimestampMs(msg.createdAt)}</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-2.5 w-2.5" />
            {msg.deliveryStatus || 'SIM_DELIVERED'} ({msg.simLatencyMs ?? 1}ms)
          </span>
        </div>
      </div>
      <p className="mt-1.5 break-words leading-relaxed text-slate-200">
        {highlightDemoOtp(msg.body)}
      </p>
    </div>
  );
}
