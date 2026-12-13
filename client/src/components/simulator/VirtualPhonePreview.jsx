import { Smartphone, Wifi } from 'lucide-react';
import { formatTimestampMs } from '../../utils/formatters';

export function VirtualPhonePreview({ messages, targetPhone }) {
  const latestFour = messages.slice(-4).reverse();

  return (
    <div className="glass-card overflow-hidden border border-purple-500/25 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-purple-400" />
          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Virtual Sandbox Handset
          </span>
        </div>
        <span className="rounded-full bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-600 dark:text-purple-300">
          DEMO DISPLAY
        </span>
      </div>

      {/* Handset Frame */}
      <div className="mx-auto max-w-[300px] rounded-[26px] border-2 border-slate-700/80 bg-[#050914] p-3 shadow-2xl">
        {/* Status Bar */}
        <div className="mb-3 flex items-center justify-between px-2 font-mono text-[10px] text-slate-400">
          <span>SANDBOX-5G</span>
          <div className="h-3 w-16 rounded-full bg-slate-800" />
          <span className="flex items-center gap-1 text-cyan-400">
            <Wifi className="h-3 w-3" /> DEMO
          </span>
        </div>

        {/* Target Label */}
        <div className="mb-3 rounded-xl border border-cyan-500/20 bg-slate-900/90 px-3 py-1.5 text-center font-mono text-[11px] text-cyan-300">
          {targetPhone || '+1 (555) 010-0042'}
        </div>

        {/* Incoming Bubbles */}
        <div className="h-[220px] space-y-2 overflow-y-auto pr-1">
          {latestFour.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center font-mono text-[11px] text-slate-500">
              No simulated SMS received yet
            </div>
          ) : (
            latestFour.map((m) => (
              <div
                key={m.id || `${m.sequenceNo}-${m.createdAt}`}
                className="rounded-2xl rounded-tl-sm border border-cyan-500/25 bg-gradient-to-br from-slate-800/95 to-slate-900/95 p-2.5 text-left"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-bold text-cyan-300">{m.senderName}</span>
                  <span className="text-slate-500">{formatTimestampMs(m.createdAt)}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-200">{m.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
