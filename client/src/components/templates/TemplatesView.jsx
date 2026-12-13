import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  FileCode2,
  GraduationCap,
  KeyRound,
  Package,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { ConfirmDialog } from '../common/ConfirmDialog';

const CATEGORIES = [
  { id: 'all', label: 'All Templates', icon: FileCode2 },
  { id: 'welcome', label: 'Welcome', icon: Sparkles },
  { id: 'shopping', label: 'Shopping', icon: ShoppingBag },
  { id: 'banking', label: 'Banking Demo', icon: Building2 },
  { id: 'delivery', label: 'Delivery', icon: Package },
  { id: 'education', label: 'Educational', icon: GraduationCap },
  { id: 'otp', label: 'Demo OTP', icon: KeyRound },
];

const CAT_BADGE = {
  welcome: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  shopping: 'border-pink-500/35 bg-pink-500/15 text-pink-700 dark:text-pink-300',
  banking: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  delivery: 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  education: 'border-blue-500/35 bg-blue-500/15 text-blue-700 dark:text-blue-300',
  otp: 'border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300',
};

export function TemplatesView({ onUseTemplate }) {
  const { addToast } = useToast();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'welcome',
    senderName: 'CYBER-LAB',
    content: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listTemplates('all');
      setTemplates(res.templates || []);
    } catch (err) {
      addToast({ type: 'error', title: 'Error Loading Templates', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      const catMatch = activeCat === 'all' || t.category === activeCat;
      const textMatch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.senderName.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [templates, activeCat, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createTemplate(form);
      addToast({
        type: 'success',
        title: 'Template Saved',
        message: `"${form.title}" added to local template library.`,
      });
      setForm({ title: '', category: 'welcome', senderName: 'CYBER-LAB', content: '' });
      setCreateOpen(false);
      await fetchTemplates();
    } catch (err) {
      addToast({ type: 'error', title: 'Validation Error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteTemplate(deleteTarget.id);
      addToast({
        type: 'info',
        title: 'Template Deleted',
        message: `Removed "${deleteTarget.title}".`,
      });
      setDeleteTarget(null);
      await fetchTemplates();
    } catch (err) {
      addToast({ type: 'error', title: 'Cannot Delete', message: err.message });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="glass-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Fictional Message Template Library
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            All OTP codes (<code className="font-mono">{'{{DEMO_OTP}}'}</code>) generate fictional,
            unusable <code className="font-mono">DEMO-XXXX-VOID</code> strings for safe simulation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="cyber-input w-52 pl-9"
            />
          </div>

          <button
            type="button"
            data-testid="new-template-btn"
            onClick={() => setCreateOpen(true)}
            className="cyber-btn-primary"
          >
            <Plus className="h-4 w-4" />
            New Template
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              data-testid={`tpl-cat-${cat.id}`}
              onClick={() => setActiveCat(cat.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 shadow-sm'
                  : 'border-slate-300/80 bg-white/75 text-slate-600 hover:border-cyan-400/50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Template Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="glass-card h-44 animate-pulse p-5" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-slate-500">
          No templates matched your filter. Try clearing the search or create a custom fictional template.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tpl) => (
            <motion.article
              key={tpl.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card-hover flex flex-col justify-between p-5"
            >
              <div>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      CAT_BADGE[tpl.category] || CAT_BADGE.welcome
                    }`}
                  >
                    {tpl.category}
                  </span>
                  <span className="rounded bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                    {tpl.senderName}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {tpl.title}
                </h3>
                <p className="mt-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  {tpl.content}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  data-testid={`use-template-${tpl.id}`}
                  onClick={() => onUseTemplate(tpl)}
                  className="cyber-btn-primary flex-1 py-2 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  Load into Simulator
                </button>

                {tpl.isDefault === 0 && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tpl)}
                    aria-label={`Delete ${tpl.title}`}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-500 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Create Template Modal */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreateOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card relative z-10 w-full max-w-md border border-cyan-500/30 p-6"
            >
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Create Fictional Template
              </h3>
              <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Template Title
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={60}
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Demo Vault Notice"
                    className="cyber-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="cyber-input"
                    >
                      <option value="welcome">Welcome</option>
                      <option value="shopping">Shopping</option>
                      <option value="banking">Banking Demo</option>
                      <option value="delivery">Delivery</option>
                      <option value="education">Educational</option>
                      <option value="otp">Demo OTP</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Sender Name
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={20}
                      value={form.senderName}
                      onChange={(e) => setForm((p) => ({ ...p, senderName: e.target.value }))}
                      className="cyber-input font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Fictional Message Content
                  </label>
                  <textarea
                    required
                    rows={3}
                    minLength={5}
                    maxLength={320}
                    value={form.content}
                    onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                    placeholder="Supports {{SEQ}}, {{DEMO_OTP}}, {{TIME}}"
                    className="cyber-input font-mono text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="cyber-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="cyber-btn-primary">
                    {saving ? 'Saving...' : 'Save Template'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Custom Template?"
        description={`Remove "${deleteTarget?.title}" from the local template catalog?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
