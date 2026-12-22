import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Target,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  PlusCircle,
  Calendar,
} from 'lucide-react';
import { goalService } from '../services/financeServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

const GOAL_COLORS = ['#4F46E5', '#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899'];

export const GoalsPage = () => {
  const { toast } = useToast();
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [contributeGoal, setContributeGoal] = useState(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributing, setContributing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: '',
    category: 'Savings',
    color: '#4F46E5',
    notes: '',
  });

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await goalService.getAll();
      setGoals(res.goals || []);
      setSummary(res.summary || null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load savings goals'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const openCreateModal = () => {
    const defaultTarget = new Date();
    defaultTarget.setMonth(defaultTarget.getMonth() + 6);
    setEditingGoal(null);
    setForm({
      title: '',
      targetAmount: '',
      currentAmount: '0',
      targetDate: formatDate(defaultTarget, 'input'),
      category: 'Savings',
      color: '#4F46E5',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (g) => {
    setEditingGoal(g);
    setForm({
      title: g.title,
      targetAmount: String(g.targetAmount),
      currentAmount: String(g.currentAmount),
      targetDate: formatDate(g.targetDate, 'input'),
      category: g.category || 'Savings',
      color: g.color || '#4F46E5',
      notes: g.notes || '',
    });
    setModalOpen(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.targetAmount || Number(form.targetAmount) <= 0 || !form.targetDate) {
      toast.error('Please fill in title, valid target amount, and target date');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: form.title.trim(),
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount || 0),
        targetDate: form.targetDate,
        category: form.category,
        color: form.color,
        notes: form.notes.trim(),
      };
      if (editingGoal) {
        await goalService.update(editingGoal._id, payload);
        toast.success('Savings goal updated');
      } else {
        await goalService.create(payload);
        toast.success('Savings goal created');
      }
      setModalOpen(false);
      fetchGoals();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save goal'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contributeGoal || !contributeAmount || Number(contributeAmount) <= 0) {
      toast.error('Enter a valid amount greater than 0');
      return;
    }
    try {
      setContributing(true);
      await goalService.contribute(contributeGoal._id, Number(contributeAmount));
      toast.success(`Added ${formatINR(contributeAmount)} to "${contributeGoal.title}"`);
      setContributeGoal(null);
      setContributeAmount('');
      fetchGoals();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update goal contribution'));
    } finally {
      setContributing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await goalService.remove(deleteTarget._id);
      toast.success('Savings goal deleted');
      setDeleteTarget(null);
      fetchGoals();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete goal'));
    } finally {
      setDeleting(false);
    }
  };

  const visibleGoals = goals.filter((g) =>
    filterTab === 'all' ? true : g.status === filterTab
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Strip */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Saved</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
              {formatINR(summary.totalSaved)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Target</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {formatINR(summary.totalTarget)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Ongoing Goals</p>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums mt-1">
              {summary.ongoingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Completed Goals</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
              {summary.completedCount}
            </p>
          </div>
        </div>
      )}

      {/* Filter Tabs & CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          {[
            { value: 'all', label: `All (${goals.length})` },
            { value: 'ongoing', label: `Ongoing (${goals.filter((g) => g.status === 'ongoing').length})` },
            { value: 'completed', label: `Completed (${goals.filter((g) => g.status === 'completed').length})` },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilterTab(tab.value)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                filterTab === tab.value
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : visibleGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals here"
          description="Set a target amount and target date to stay motivated toward your financial milestones."
          actionLabel="Create Savings Goal"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const daysLeft = Math.ceil(
              (new Date(g.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            );
            const isCompleted = g.status === 'completed';

            return (
              <div
                key={g._id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {g.title}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                          }`}
                        >
                          {isCompleted ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Completed
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3" /> Ongoing
                            </>
                          )}
                        </span>
                      </div>
                      {g.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{g.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(g)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                        title="Edit goal"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(g)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        title="Delete goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between tabular-nums">
                    <div>
                      <span className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                        {formatINR(g.currentAmount)}
                      </span>
                      <span className="text-xs text-slate-500 ml-1.5">
                        saved of {formatINR(g.targetAmount)}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                      {pct}%
                    </span>
                  </div>

                  <div className="mt-2.5 h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isCompleted ? '#10B981' : g.color || '#4F46E5',
                      }}
                    />
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      Target: {formatDate(g.targetDate)}
                      {!isCompleted && (
                        <span className="ml-1 text-slate-400">
                          ({daysLeft > 0 ? `${daysLeft}d left` : 'Due'})
                        </span>
                      )}
                    </span>
                  </div>

                  {!isCompleted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setContributeGoal(g);
                        setContributeAmount('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Add Funds ({formatINR(remaining)} left)
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Target achieved!
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Goal Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
        subtitle="Set a realistic target amount and deadline"
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Goal Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Emergency Fund"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Target Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                value={form.targetAmount}
                onChange={(e) => setForm((p) => ({ ...p, targetAmount: e.target.value }))}
                placeholder="100000"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Current Saved (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.currentAmount}
                onChange={(e) => setForm((p) => ({ ...p, currentAmount: e.target.value }))}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Target Date
              </label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm((p) => ({ ...p, targetDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Accent Color
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, color: c }))}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      form.color === c ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Short motivation or account note"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contribute Modal */}
      <Modal
        isOpen={Boolean(contributeGoal)}
        onClose={() => setContributeGoal(null)}
        title="Add Funds to Goal"
        subtitle={contributeGoal?.title}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Contribution Amount (₹)
            </label>
            <input
              type="number"
              min="1"
              value={contributeAmount}
              onChange={(e) => setContributeAmount(e.target.value)}
              placeholder="e.g., 5000"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setContributeGoal(null)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={contributing}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {contributing ? 'Adding...' : 'Add Funds'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Savings Goal"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"?`
            : ''
        }
      />
    </div>
  );
};
