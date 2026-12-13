import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  FileCode2,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, desc: 'Telemetry & KPIs' },
  { id: 'simulator', label: 'SMS Simulator', icon: Zap, desc: 'High-speed generator' },
  { id: 'console', label: 'Live Console', icon: Terminal, desc: 'Real-time terminal' },
  { id: 'templates', label: 'Templates', icon: FileCode2, desc: 'Fictional presets' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, desc: 'Chart.js metrics' },
  { id: 'admin', label: 'Admin Panel', icon: ShieldAlert, desc: 'Control & security' },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  simStatus,
  generatedCount,
  targetQuantity,
}) {
  const renderNavList = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <div className="mb-6 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-600 to-purple-600 text-white shadow-neon-cyan">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                SMS STORM
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-600 dark:text-cyan-300">
                  2026
                </span>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Cyber Sim Platform
              </p>
            </div>
          </div>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={isMobile ? `mobile-nav-${item.id}` : `nav-${item.id}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-purple-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-cyan-500 dark:text-cyan-400' : ''
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-tight">{item.label}</div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </div>
                </div>
                {item.id === 'simulator' && simStatus === 'running' && (
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Sandbox Guard Card */}
      <div className="space-y-3 pt-4">
        {simStatus === 'running' || simStatus === 'paused' ? (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-cyan-600 dark:text-cyan-300">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 animate-pulse" />
                {simStatus === 'running' ? 'STREAM ACTIVE' : 'PAUSED'}
              </span>
              <span className="font-mono">
                {generatedCount}/{targetQuantity}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-150"
                style={{
                  width: `${Math.min(100, Math.round((generatedCount / Math.max(1, targetQuantity)) * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : null}

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
          <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            DEMO MODE ACTIVE
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300/90">
            100% isolated local simulation. Zero telecom APIs or real SMS transmissions.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-slate-200/80 bg-white/75 backdrop-blur-xl dark:border-cyan-500/15 dark:bg-[#060b19]/80 lg:block">
        <div className="sticky top-0 h-screen">{renderNavList(false)}</div>
      </aside>

      {/* Mobile Slide-over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-cyan-500/20 bg-white dark:bg-[#060b19]"
            >
              {renderNavList(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
