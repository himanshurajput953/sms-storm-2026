import { LogIn, LogOut, Menu, Moon, Shield, Sun, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const PAGE_TITLES = {
  dashboard: { title: 'Command Dashboard', subtitle: 'Real-time local simulation telemetry' },
  simulator: { title: 'SMS Simulator & Terminal', subtitle: 'High-speed local payload burst engine' },
  console: { title: 'Live Message Console', subtitle: 'Isolated sandbox output terminal' },
  templates: { title: 'Message Templates', subtitle: 'Fictional, non-routable SMS presets' },
  analytics: { title: 'Simulation Analytics', subtitle: 'Chart.js throughput & session metrics' },
  admin: { title: 'Admin Control Center', subtitle: 'Sessions, logs, demo users & settings' },
};

export function Header({ activeTab, onOpenMobileMenu, demoBannerText, simStatus }) {
  const { isDark, toggleTheme } = useTheme();
  const { user, openAuthModal, logout } = useAuth();
  const pageInfo = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-cyan-500/15 dark:bg-[#050a18]/80">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Hamburger + Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-xl border border-slate-300 bg-white/80 p-2 text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              {pageInfo.title}
            </h1>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              {pageInfo.subtitle}
            </p>
          </div>
        </div>

        {/* Center/Right: Persistent DEMO MODE badge + Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            data-testid="demo-mode-badge"
            className="flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold tracking-wide text-amber-700 dark:border-cyan-400/40 dark:bg-cyan-500/10 dark:text-cyan-300"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500 dark:bg-cyan-400" />
            <span className="hidden md:inline">
              {demoBannerText || 'DEMO MODE • LOCAL SANDBOX SIMULATION ONLY'}
            </span>
            <span className="md:hidden">DEMO MODE</span>
          </div>

          {simStatus === 'running' && (
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 sm:flex">
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              SIMULATING
            </div>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            data-testid="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white/80 text-slate-700 transition hover:border-cyan-500 hover:text-cyan-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Auth Status Button */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 sm:flex">
                {user.role === 'admin' ? (
                  <Shield className="h-3.5 w-3.5 text-purple-400" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-cyan-400" />
                )}
                <span>{user.name}</span>
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 font-mono text-[10px] uppercase">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                data-testid="logout-button"
                onClick={logout}
                className="cyber-btn-secondary h-9 px-3 py-1.5 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="open-auth-button"
              onClick={() => openAuthModal('login')}
              className="cyber-btn-primary h-9 px-3.5 py-1.5 text-xs"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
