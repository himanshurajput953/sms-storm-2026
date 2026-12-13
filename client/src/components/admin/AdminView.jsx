import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { formatDateTimeShort, formatDuration, formatNumber } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function AdminView({ onSettingsSaved, onHistoryCleared }) {
  const { user, isAdmin, openAuthModal, demoLogin } = useAuth();
  const { addToast } = useToast();

  const [subTab, setSubTab] = useState('sessions'); // sessions | logs | users | settings
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logSeverity, setLogSeverity] = useState('all');

  // Modals & Confirmations
  const [inspectData, setInspectData] = useState(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [deleteSessionTarget, setDeleteSessionTarget] = useState(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'operator',
  });

  const [settingsForm, setSettingsForm] = useState({
    maxSpeedMsgPerSec: 500,
    maxBatchQuantity: 5000,
    rateLimitMaxRequests: 360,
    enablePublicSimulator: true,
    strictDemoPrefixOnly: false,
    demoWatermarkLabel: 'DEMO MODE • LOCAL SANDBOX SIMULATION ONLY',
  });

  const fetchOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await api.adminOverview();
      setOverview(res);
      if (res.settings) setSettingsForm(res.settings);
    } catch (err) {
      addToast({ type: 'error', title: 'Admin Load Error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [addToast, isAdmin]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (!isAdmin) {
    return (
      <div className="glass-card mx-auto max-w-xl border border-purple-500/30 p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 text-purple-400 border border-purple-500/30">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Administrator Authorization Required
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {user
            ? `Currently signed in as "${user.name}" (${user.role}). Sign in with an Admin account to manage sessions, demo users, logs, and security settings.`
            : 'Sign in with an Admin account to access session management, audit logs, demo user controls, and application settings.'}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            data-testid="admin-gate-demo-login"
            onClick={() => demoLogin('admin')}
            className="cyber-btn-primary"
          >
            <Shield className="h-4 w-4" />
            1-Click Demo Admin Sign-In
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="cyber-btn-secondary"
          >
            Manual Sign In
          </button>
        </div>
      </div>
    );
  }

  const stats = overview?.stats || {};
  const sessions = overview?.sessions || [];
  const users = overview?.users || [];
  const logs = (overview?.logs || []).filter(
    (l) => logSeverity === 'all' || l.severity === logSeverity
  );

  const handleInspectSession = async (sessionId) => {
    try {
      const res = await api.getSimulation(sessionId);
      setInspectData(res);
    } catch (err) {
      addToast({ type: 'error', title: 'Inspect Failed', message: err.message });
    }
  };

  const handleStopSession = async (sessionId) => {
    try {
      await api.adminStopSession(sessionId);
      addToast({ type: 'warning', title: 'Session Stopped', message: `Halted ${sessionId}.` });
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  const handleDeleteSession = async () => {
    if (!deleteSessionTarget) return;
    try {
      await api.adminDeleteSession(deleteSessionTarget.id);
      addToast({ type: 'info', title: 'Session Removed', message: deleteSessionTarget.id });
      setDeleteSessionTarget(null);
      await fetchOverview();
      onHistoryCleared?.();
    } catch (err) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  const handleClearHistory = async () => {
    try {
      const res = await api.adminClearHistory();
      setClearConfirmOpen(false);
      addToast({
        type: 'success',
        title: 'Simulation History Cleared',
        message: `Removed ${res.removedSessions} sessions and ${res.removedMessages} simulated messages.`,
      });
      await fetchOverview();
      onHistoryCleared?.();
    } catch (err) {
      addToast({ type: 'error', title: 'Clear Failed', message: err.message });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.adminCreateUser(newUser);
      addToast({
        type: 'success',
        title: 'Demo User Created',
        message: `Added ${newUser.email} (${newUser.role}).`,
      });
      setNewUser({ name: '', email: '', password: '', role: 'operator' });
      setCreateUserOpen(false);
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Cannot Create User', message: err.message });
    }
  };

  const handleToggleUserRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'operator' : 'admin';
    try {
      await api.adminUpdateUser(u.id, { role: nextRole });
      addToast({ type: 'info', title: 'Role Updated', message: `${u.email} is now ${nextRole}.` });
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Update Blocked', message: err.message });
    }
  };

  const handleToggleUserStatus = async (u) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await api.adminUpdateUser(u.id, { status: nextStatus });
      addToast({
        type: 'info',
        title: 'Account Status Updated',
        message: `${u.email} set to ${nextStatus}.`,
      });
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Update Blocked', message: err.message });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await api.adminDeleteUser(deleteUserTarget.id);
      addToast({ type: 'info', title: 'User Deleted', message: deleteUserTarget.email });
      setDeleteUserTarget(null);
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Delete Blocked', message: err.message });
      setDeleteUserTarget(null);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await api.adminUpdateSettings(settingsForm);
      setSettingsForm(res.settings);
      onSettingsSaved?.(res.settings);
      addToast({
        type: 'success',
        title: 'Settings Saved',
        message: 'Application security & rate limits updated.',
      });
      await fetchOverview();
    } catch (err) {
      addToast({ type: 'error', title: 'Settings Error', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <AdminStat label="Stored Messages" value={formatNumber(stats.totalMessages)} />
        <AdminStat label="Total Sessions" value={formatNumber(stats.totalSessions)} />
        <AdminStat label="Active Sessions" value={formatNumber(stats.activeSessions)} />
        <AdminStat label="Demo Users" value={formatNumber(stats.totalUsers)} />
        <AdminStat label="Audit Logs" value={formatNumber(stats.totalLogs)} />
      </div>

      {/* Sub-Navigation & Danger Action */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sessions', label: 'Session Management', icon: Activity },
            { id: 'logs', label: 'Activity Logs', icon: Shield },
            { id: 'users', label: 'Demo Users', icon: Users },
            { id: 'settings', label: 'App Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`admin-tab-${tab.id}`}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  subTab === tab.id
                    ? 'border-purple-400 bg-purple-500/15 text-purple-700 dark:text-purple-300'
                    : 'border-slate-300 bg-white/70 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchOverview}
            disabled={loading}
            className="cyber-btn-secondary py-2 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            data-testid="admin-clear-history-btn"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Simulation History
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Sessions */}
      {subTab === 'sessions' && (
        <div className="glass-card overflow-hidden p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900 dark:text-white">
            Simulation Session Registry
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-mono text-[11px] uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-3 pr-4">Session ID</th>
                  <th className="pb-3 pr-4">Sender</th>
                  <th className="pb-3 pr-4">Target Sink</th>
                  <th className="pb-3 pr-4">Progress</th>
                  <th className="pb-3 pr-4">Speed</th>
                  <th className="pb-3 pr-4">Duration</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No simulation sessions stored.
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-100/60 dark:hover:bg-slate-900/40">
                      <td className="py-3 pr-4 font-mono font-semibold text-cyan-600 dark:text-cyan-300">
                        {s.id}
                      </td>
                      <td className="py-3 pr-4 font-mono">{s.senderName}</td>
                      <td className="py-3 pr-4 font-mono text-slate-500">{s.targetSink}</td>
                      <td className="py-3 pr-4 font-mono">
                        {s.generatedCount} / {s.targetQuantity}
                      </td>
                      <td className="py-3 pr-4 font-mono">{s.speedMsgPerSec} msg/s</td>
                      <td className="py-3 pr-4 font-mono">{formatDuration(s.elapsedMs)}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleInspectSession(s.id)}
                            title="Inspect simulated messages"
                            className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:border-cyan-400 hover:text-cyan-400 dark:border-slate-700 dark:text-slate-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {(s.status === 'running' || s.status === 'paused') && (
                            <button
                              type="button"
                              onClick={() => handleStopSession(s.id)}
                              title="Force stop session"
                              className="rounded-lg border border-amber-500/30 p-1.5 text-amber-500 hover:bg-amber-500/15"
                            >
                              <Square className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteSessionTarget(s)}
                            title="Delete session"
                            className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Activity Logs */}
      {subTab === 'logs' && (
        <div className="glass-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Security & Simulation Audit Logs
            </h3>
            <div className="flex gap-1.5">
              {['all', 'info', 'success', 'warning', 'security'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setLogSeverity(sev)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] uppercase transition ${
                    logSeverity === sev
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                      : 'border-slate-300 text-slate-500 dark:border-slate-700'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="mr-2 rounded bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-600 dark:text-purple-300">
                    {log.eventType}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {log.message}
                  </span>
                  <span className="ml-2 font-mono text-[11px] text-slate-500">({log.actor})</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500">
                  {formatDateTimeShort(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Demo Users */}
      {subTab === 'users' && (
        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Demo User Management
            </h3>
            <button
              type="button"
              onClick={() => setCreateUserOpen(true)}
              className="cyber-btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Demo User
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-mono text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Last Sign-In</th>
                  <th className="pb-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                      {u.name}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-600 dark:text-slate-300">
                      {u.email}
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="rounded-full border border-purple-500/35 bg-purple-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-purple-600 hover:bg-purple-500/20 dark:text-purple-300"
                      >
                        {u.role}
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(u)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          u.status === 'active'
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                            : 'border-rose-500/35 bg-rose-500/10 text-rose-500'
                        }`}
                      >
                        {u.status}
                      </button>
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-500">
                      {formatDateTimeShort(u.lastLoginAt)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={u.id === 'usr-admin-demo' || u.id === user?.id}
                        onClick={() => setDeleteUserTarget(u)}
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/15 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Application Settings */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="glass-card space-y-5 p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Sandbox Security & Simulation Guardrails
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Max Speed Cap (msg/sec)
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={settingsForm.maxSpeedMsgPerSec}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, maxSpeedMsgPerSec: Number(e.target.value) }))
                }
                className="cyber-input font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Max Messages Per Session
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={settingsForm.maxBatchQuantity}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, maxBatchQuantity: Number(e.target.value) }))
                }
                className="cyber-input font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                API Rate Limit (req/min)
              </label>
              <input
                type="number"
                min={30}
                max={2000}
                value={settingsForm.rateLimitMaxRequests}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, rateLimitMaxRequests: Number(e.target.value) }))
                }
                className="cyber-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              DEMO MODE Banner Label
            </label>
            <input
              type="text"
              minLength={5}
              maxLength={90}
              value={settingsForm.demoWatermarkLabel}
              onChange={(e) =>
                setSettingsForm((p) => ({ ...p, demoWatermarkLabel: e.target.value }))
              }
              className="cyber-input font-mono"
            />
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={settingsForm.enablePublicSimulator}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, enablePublicSimulator: e.target.checked }))
                }
                className="h-4 w-4 accent-cyan-500"
              />
              Allow unauthenticated public sandbox operators to run simulations
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={settingsForm.strictDemoPrefixOnly}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, strictDemoPrefixOnly: e.target.checked }))
                }
                className="h-4 w-4 accent-cyan-500"
              />
              Enforce strict fictional 555-01xx or DEMO- target numbers only
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" data-testid="admin-save-settings" className="cyber-btn-primary">
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </form>
      )}

      {/* Inspect Session Modal */}
      <AnimatePresence>
        {inspectData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setInspectData(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card relative z-10 flex max-h-[82vh] w-full max-w-2xl flex-col border border-cyan-500/30 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Session {inspectData.session.id}
                  </h4>
                  <p className="font-mono text-xs text-slate-500">
                    {inspectData.session.senderName} → {inspectData.session.targetSink} (
                    {inspectData.session.generatedCount} msgs)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectData(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto pr-1 font-mono text-xs">
                {inspectData.messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/70"
                  >
                    <div className="flex justify-between text-[10px] text-cyan-600 dark:text-cyan-400">
                      <span>
                        #{m.sequenceNo} • {m.senderName}
                      </span>
                      <span>{m.deliveryStatus}</span>
                    </div>
                    <p className="mt-1 text-slate-800 dark:text-slate-200">{m.body}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Demo User Modal */}
      <AnimatePresence>
        {createUserOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setCreateUserOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card relative z-10 w-full max-w-md border border-cyan-500/30 p-6"
            >
              <button
                type="button"
                onClick={() => setCreateUserOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
              <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Add Demo Account
              </h4>
              <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
                <input
                  required
                  minLength={2}
                  placeholder="Full Name"
                  value={newUser.name}
                  onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
                  className="cyber-input"
                />
                <input
                  required
                  type="email"
                  placeholder="Email (e.g. analyst@smsstorm.demo)"
                  value={newUser.email}
                  onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                  className="cyber-input"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="Password (min 8 chars)"
                  value={newUser.password}
                  onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                  className="cyber-input"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                  className="cyber-input"
                >
                  <option value="operator">Operator</option>
                  <option value="admin">Admin</option>
                </select>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateUserOpen(false)}
                    className="cyber-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="cyber-btn-primary">
                    Create Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear All Simulation History?"
        description="This permanently removes all stored simulation sessions and simulated SMS logs from the local database while preserving user accounts and templates."
        confirmLabel="Clear History"
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={handleClearHistory}
      />

      <ConfirmDialog
        open={Boolean(deleteSessionTarget)}
        title="Delete Session?"
        description={`Delete simulation session ${deleteSessionTarget?.id} and its simulated logs?`}
        confirmLabel="Delete Session"
        onCancel={() => setDeleteSessionTarget(null)}
        onConfirm={handleDeleteSession}
      />

      <ConfirmDialog
        open={Boolean(deleteUserTarget)}
        title="Delete Demo User?"
        description={`Remove account ${deleteUserTarget?.email}?`}
        confirmLabel="Delete User"
        onCancel={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
      />
    </div>
  );
}

function AdminStat({ label, value }) {
  return (
    <div className="glass-card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}
