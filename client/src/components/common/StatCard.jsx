import { motion } from 'framer-motion';

const ACCENT_MAP = {
  cyan: 'from-cyan-500/20 to-blue-500/5 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
  purple: 'from-purple-500/20 to-fuchsia-500/5 text-purple-600 dark:text-purple-300 border-purple-500/25',
  blue: 'from-blue-500/20 to-indigo-500/5 text-blue-600 dark:text-blue-300 border-blue-500/25',
  emerald: 'from-emerald-500/20 to-teal-500/5 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
};

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan', onClick, badge }) {
  const accentStyle = ACCENT_MAP[accent] || ACCENT_MAP.cyan;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`glass-card-hover relative overflow-hidden p-5 ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>

        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${accentStyle}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {badge && (
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
          {badge}
        </div>
      )}
    </motion.div>
  );
}
