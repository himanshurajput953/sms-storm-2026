import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STYLE_MAP = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-500/40',
    iconColor: 'text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    border: 'border-rose-500/40',
    iconColor: 'text-rose-400',
  },
  warning: {
    icon: TriangleAlert,
    border: 'border-amber-500/40',
    iconColor: 'text-amber-400',
  },
  info: {
    icon: Info,
    border: 'border-cyan-500/40',
    iconColor: 'text-cyan-400',
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const style = STYLE_MAP[t.type] || STYLE_MAP.info;
          const Icon = style.icon;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              className={`pointer-events-auto glass-card flex items-start gap-3 border p-3.5 shadow-xl ${style.border}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
                {t.message && (
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
