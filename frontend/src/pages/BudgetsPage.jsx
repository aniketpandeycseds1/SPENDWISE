import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  PieChart,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { budgetService } from '../services/financeServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EXPENSE_CATEGORIES } from '../utils/constants';
import { formatINR, MONTH_NAMES_FULL } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

export const BudgetsPage = () => {
  const { toast } = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    category: 'Overall',
    limit: '',
    alertThreshold: '80',
  });

  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await budgetService.getAll(month, year);
      setBudgets(res.budgets || []);
      setSummary(res.summary || null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load budgets'));
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const shiftMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  const openCreateModal = () => {
    setEditingBudget(null);
    setForm({ category: 'Overall', limit: '', alertThreshold: '80' });
    setModalOpen(true);
  };

  const openEditModal = (b) => {
    setEditingBudget(b);
    setForm({
      category: b.category,
      limit: String(b.limit),
      alertThreshold: String(b.alertThreshold || 80),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.limit || Number(form.limit) < 1) {
      toast.error('Please enter a valid budget limit');
      return;
    }

    try {
      setSubmitting(true);
      if (editingBudget) {
        await budgetService.update(editingBudget._id, {
          category: form.category,
          limit: Number(form.limit),
          alertThreshold: Number(form.alertThreshold),
        });
        toast.success('Budget updated');
      } else {
        await budgetService.upsert({
          category: form.category,
          limit: Number(form.limit),
          alertThreshold: Number(form.alertThreshold),
          month,
          year,
        });
        toast.success('Monthly budget saved');
      }
      setModalOpen(false);
      fetchBudgets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save budget'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await budgetService.remove(deleteTarget._id);
      toast.success('Budget removed');
      setDeleteTarget(null);
      fetchBudgets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete budget'));
    } finally {
      setDeleting(false);
    }
  };

  const exceededList = budgets.filter((b) => b.status === 'exceeded');
  const warningList = budgets.filter((b) => b.status === 'warning');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-semibold text-slate-900 dark:text-slate-100 min-w-[140px] text-center">
            {MONTH_NAMES_FULL[month - 1]} {year}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Set Budget Limit</span>
        </button>
      </div>

      {/* Alert Banners */}
      {(exceededList.length > 0 || warningList.length > 0) && (
        <div className="space-y-2.5">
          {exceededList.map((b) => (
            <div
              key={b._id}
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
            >
              <div className="flex items-center gap-2.5">
                <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>
                  <strong>{b.category} budget exceeded:</strong> Spent {formatINR(b.spent)} of{' '}
                  {formatINR(b.limit)} ({b.percentage}% used — over by{' '}
                  {formatINR(Math.abs(b.remaining))}).
                </span>
              </div>
            </div>
          ))}
          {warningList.map((b) => (
            <div
              key={b._id}
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>Approaching {b.category} limit:</strong> {b.percentage}% used (
                  {formatINR(b.remaining)} remaining).
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Strip */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Monthly Spend
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {formatINR(summary.totalMonthlyExpense)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Category Limits Allocated
            </p>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums mt-1">
              {formatINR(summary.totalAllocated)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Approaching Limit
            </p>
            <p className="text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
              {summary.alertsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Exceeded Budgets
            </p>
            <p className="text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
              {summary.exceededCount}
            </p>
          </div>
        </div>
      )}

      {/* Budgets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={PieChart}
          title={`No budgets for ${MONTH_NAMES_FULL[month - 1]} ${year}`}
          description="Set an overall monthly limit or category-wise budgets to stay in control of your spending."
          actionLabel="Set First Budget"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {budgets.map((b) => {
            const isExceeded = b.status === 'exceeded';
            const isWarning = b.status === 'warning';
            return (
              <div
                key={b._id}
                className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-card transition-all ${
                  isExceeded
                    ? 'border-rose-300 dark:border-rose-500/40'
                    : isWarning
                    ? 'border-amber-300 dark:border-amber-500/40'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {b.category === 'Overall' ? 'Monthly Overall Budget' : b.category}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Alert threshold at {b.alertThreshold}%
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                      title="Edit budget"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(b)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      title="Delete budget"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between tabular-nums">
                  <span className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {formatINR(b.spent)}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    of {formatINR(b.limit)}
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isExceeded
                        ? 'bg-rose-500'
                        : isWarning
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, b.percentage)}%` }}
                  />
                </div>

                <div className="mt-3.5 flex items-center justify-between text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isExceeded
                        ? 'text-rose-600 dark:text-rose-400'
                        : isWarning
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isExceeded ? (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Exceeded by {formatINR(Math.abs(b.remaining))}
                      </>
                    ) : isWarning ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> {formatINR(b.remaining)} left
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> {formatINR(b.remaining)} remaining
                      </>
                    )}
                  </span>
                  <span className="font-bold tabular-nums text-slate-700 dark:text-slate-300">
                    {b.percentage}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Set/Edit Budget Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Update Budget Limit' : 'Set Monthly Budget'}
        subtitle={`${MONTH_NAMES_FULL[month - 1]} ${year}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Category
            </label>
            <select
              value={form.category}
              disabled={Boolean(editingBudget)}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              <option value="Overall">Overall Monthly Budget</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Spending Limit (₹)
            </label>
            <input
              type="number"
              min="1"
              value={form.limit}
              onChange={(e) => setForm((p) => ({ ...p, limit: e.target.value }))}
              placeholder="e.g., 10000"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Warning Alert Threshold ({form.alertThreshold}%)
            </label>
            <input
              type="range"
              min="50"
              max="95"
              step="5"
              value={form.alertThreshold}
              onChange={(e) => setForm((p) => ({ ...p, alertThreshold: e.target.value }))}
              className="w-full accent-indigo-600"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              You will be alerted when spending reaches {form.alertThreshold}% of this limit.
            </p>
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
              {submitting ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Budget"
        message={
          deleteTarget
            ? `Remove the ${deleteTarget.category} budget limit of ${formatINR(deleteTarget.limit)}?`
            : ''
        }
      />
    </div>
  );
};
