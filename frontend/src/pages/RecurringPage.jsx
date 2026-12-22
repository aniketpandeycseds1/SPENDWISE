import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Repeat,
  Play,
  Pause,
  Trash2,
  Pencil,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { recurringService } from '../services/financeServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  RECURRING_FREQUENCIES,
} from '../utils/constants';
import { formatDate, formatINR } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

export const RecurringPage = () => {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Bills',
    paymentMethod: 'UPI',
    frequency: 'monthly',
    startDate: formatDate(new Date(), 'input'),
    description: '',
  });

  const fetchRecurring = useCallback(async () => {
    try {
      setLoading(true);
      const res = await recurringService.getAll();
      setItems(res.recurring || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load recurring transactions'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRecurring();
  }, [fetchRecurring]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      title: '',
      amount: '',
      type: 'expense',
      category: 'Bills',
      paymentMethod: 'UPI',
      frequency: 'monthly',
      startDate: formatDate(new Date(), 'input'),
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      amount: String(item.amount),
      type: item.type,
      category: item.category,
      paymentMethod: item.paymentMethod,
      frequency: item.frequency,
      startDate: formatDate(item.nextRunDate, 'input'),
      description: item.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid title and amount greater than 0');
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await recurringService.update(editingItem._id, {
          title: form.title.trim(),
          amount: Number(form.amount),
          type: form.type,
          category: form.category,
          paymentMethod: form.paymentMethod,
          frequency: form.frequency,
          nextRunDate: form.startDate,
          description: form.description.trim(),
        });
        toast.success('Recurring rule updated');
      } else {
        await recurringService.create({
          ...form,
          title: form.title.trim(),
          amount: Number(form.amount),
        });
        toast.success('Recurring rule created');
      }
      setModalOpen(false);
      fetchRecurring();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save recurring rule'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await recurringService.update(item._id, { isActive: !item.isActive });
      toast.info(item.isActive ? 'Recurring rule paused' : 'Recurring rule resumed');
      fetchRecurring();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleRunNow = async (item) => {
    try {
      await recurringService.runNow(item._id);
      toast.success(`Recorded "${item.title}" (${formatINR(item.amount)}) to transactions!`);
      fetchRecurring();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to run recurring transaction'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await recurringService.remove(deleteTarget._id);
      toast.success('Recurring rule deleted');
      setDeleteTarget(null);
      fetchRecurring();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete recurring rule'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Automated Recurring Rules
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Due rules automatically create transactions when you open SpendWise, or run them manually anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Recurring Rule</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring transactions yet"
          description="Automate your monthly salary, rent, SIPs, or OTT subscriptions."
          actionLabel="Create Recurring Rule"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item._id}
              className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-card transition-all ${
                item.isActive
                  ? 'border-slate-200/80 dark:border-slate-800'
                  : 'border-slate-200/60 dark:border-slate-800/60 opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.type === 'income'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                    }`}
                  >
                    {item.type === 'income' ? (
                      <ArrowDownRight className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </h3>
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-600 dark:text-indigo-300">
                        {item.frequency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.category} • {item.paymentMethod}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-base font-bold tabular-nums shrink-0 ${
                    item.type === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatINR(item.amount)}
                </span>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span>Next run: </span>
                  <strong className="text-slate-700 dark:text-slate-200">
                    {formatDate(item.nextRunDate)}
                  </strong>
                  {!item.isActive && (
                    <span className="ml-2 text-amber-600 dark:text-amber-400 font-semibold">
                      (Paused)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRunNow(item)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                    title="Record transaction now"
                  >
                    <Zap className="w-3.5 h-3.5" /> Run Now
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    title={item.isActive ? 'Pause' : 'Resume'}
                  >
                    {item.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Recurring Rule' : 'Schedule Recurring Transaction'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {['expense', 'income'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    type: t,
                    category: t === 'income' ? 'Salary' : 'Bills',
                  }))
                }
                className={`rounded-lg py-2 text-sm font-semibold capitalize ${
                  form.type === t
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Monthly Apartment Rent"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Frequency
              </label>
              <select
                value={form.frequency}
                onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              >
                {RECURRING_FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              {editingItem ? 'Next Run Date' : 'Start Date'}
            </label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Rule'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Recurring Rule"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? Existing recorded transactions will remain untouched.`
            : ''
        }
      />
    </div>
  );
};
