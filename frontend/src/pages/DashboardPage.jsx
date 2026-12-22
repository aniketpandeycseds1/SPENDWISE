import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Percent,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  ChevronRight,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react';
import { dashboardService } from '../services/financeServices';
import { transactionService } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DATE_PRESETS } from '../utils/constants';
import { formatDate, formatINR } from '../utils/formatters';
import { StatCard } from '../components/ui/StatCard';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { SmartInsightsCard } from '../components/SmartInsightsCard';
import {
  IncomeExpenseBarChart,
  SpendingTrendAreaChart,
  ExpenseCategoryDoughnutChart,
} from '../components/charts/FinanceCharts';

export const DashboardPage = () => {
  const { toast } = useToast();
  const [preset, setPreset] = useState('month');
  const [customRange, setCustomRange] = useState({ startDate: '', endDate: '' });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [submittingTx, setSubmittingTx] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params =
        preset === 'custom'
          ? {
              preset: 'custom',
              ...(customRange.startDate && { startDate: customRange.startDate }),
              ...(customRange.endDate && { endDate: customRange.endDate }),
            }
          : { preset };
      const res = await dashboardService.getStats(params);
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, [preset, customRange.startDate, customRange.endDate]);

  useEffect(() => {
    if (preset === 'custom' && !customRange.startDate && !customRange.endDate) return;
    fetchDashboard();
  }, [fetchDashboard, preset, customRange.startDate, customRange.endDate]);

  const handleSaveTransaction = async (payload) => {
    try {
      setSubmittingTx(true);
      if (editingTx) {
        await transactionService.update(editingTx._id, payload);
        toast.success('Transaction updated');
      } else {
        await transactionService.create(payload);
        toast.success('Transaction added');
      }
      setTxModalOpen(false);
      setEditingTx(null);
      fetchDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save transaction'));
    } finally {
      setSubmittingTx(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await transactionService.remove(deleteTarget._id);
      toast.success('Transaction deleted');
      setDeleteTarget(null);
      fetchDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete transaction'));
    } finally {
      setDeleting(false);
    }
  };

  const presetLabel = DATE_PRESETS.find((p) => p.value === preset)?.label || 'Selected period';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Filter & Action Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-xs">
            {DATE_PRESETS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setPreset(item.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  preset === item.value
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={customRange.startDate}
                onChange={(e) => setCustomRange((p) => ({ ...p, startDate: e.target.value }))}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customRange.endDate}
                onChange={(e) => setCustomRange((p) => ({ ...p, endDate: e.target.value }))}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Monthly Report</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setTxModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="font-semibold underline ml-4"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : data ? (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Total Balance"
              value={formatINR(data.stats.totalBalance)}
              subtitle="All-time net cash balance"
              icon={Wallet}
              tone="indigo"
            />
            <StatCard
              title="Total Income"
              value={formatINR(data.stats.totalIncome)}
              subtitle={presetLabel}
              icon={TrendingUp}
              tone="emerald"
            />
            <StatCard
              title="Total Expenses"
              value={formatINR(data.stats.totalExpenses)}
              subtitle={presetLabel}
              icon={TrendingDown}
              tone="rose"
            />
            <StatCard
              title="Total Savings"
              value={formatINR(data.stats.totalSavings)}
              subtitle="Income minus expenses"
              icon={PiggyBank}
              tone="sky"
              badge={{
                text: data.stats.totalSavings >= 0 ? 'Surplus' : 'Deficit',
                variant: data.stats.totalSavings >= 0 ? 'positive' : 'negative',
              }}
            />
            <StatCard
              title="Savings Rate"
              value={`${data.stats.savingsRate}%`}
              subtitle={presetLabel}
              icon={Percent}
              tone="amber"
              badge={{
                text:
                  data.stats.savingsRate >= 25
                    ? 'Healthy'
                    : data.stats.savingsRate > 0
                    ? 'Moderate'
                    : 'Low',
                variant: data.stats.savingsRate >= 20 ? 'positive' : 'neutral',
              }}
            />
          </div>

          {/* Primary Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Income vs Expense
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    6-month comparative cashflow
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  Full analytics <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <IncomeExpenseBarChart data={data.incomeVsExpenseChart} />
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card flex flex-col justify-between">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Expense Breakdown
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  By category • {presetLabel}
                </p>
              </div>
              {data.expenseCategoryBreakdown.length > 0 ? (
                <ExpenseCategoryDoughnutChart data={data.expenseCategoryBreakdown} />
              ) : (
                <EmptyState
                  icon={TrendingDown}
                  title="No expenses yet"
                  description={`No expense entries found for ${presetLabel.toLowerCase()}.`}
                />
              )}
            </div>
          </div>

          {/* Trend & Smart Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Spending Trend
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total monthly expense trajectory across the last 6 months
                </p>
              </div>
              <SpendingTrendAreaChart data={data.monthlySpendingTrend} />
            </div>

            <SmartInsightsCard insights={data.smartInsights} />
          </div>

          {/* Recent Transactions + Budgets/Goals Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Recent Transactions
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Latest activity in {presetLabel.toLowerCase()}
                  </p>
                </div>
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.recentTransactions.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="No transactions in this period"
                  description="Add a new income or expense record or try another date filter."
                  actionLabel="Add Transaction"
                  onAction={() => {
                    setEditingTx(null);
                    setTxModalOpen(true);
                  }}
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recentTransactions.map((tx) => (
                    <div
                      key={tx._id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            tx.type === 'income'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                              : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowDownRight className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {tx.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {tx.category} • {tx.paymentMethod} • {formatDate(tx.date, 'short')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>
                        <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setTxModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Budget Health & Goals Snapshot */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monthly Budgets
                  </h3>
                  <Link
                    to="/budgets"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Manage
                  </Link>
                </div>

                {data.budgetAlerts.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No budgets configured for this month yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {data.budgetAlerts.map((b) => (
                      <div key={b._id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {b.category}
                          </span>
                          <span className="tabular-nums text-slate-500 dark:text-slate-400">
                            {formatINR(b.spent)} / {formatINR(b.limit)}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              b.status === 'exceeded'
                                ? 'bg-rose-500'
                                : b.status === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-indigo-600'
                            }`}
                            style={{ width: `${Math.min(100, b.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Savings Goals
                  </h3>
                  <Link
                    to="/goals"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    View all
                  </Link>
                </div>

                {data.goalsPreview.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Create a savings goal to track progress.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {data.goalsPreview.slice(0, 3).map((g) => {
                      const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                      return (
                        <div key={g._id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700 dark:text-slate-200 truncate pr-2">
                              {g.title}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: g.status === 'completed' ? '#10B981' : g.color || '#4F46E5',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSaveTransaction}
        initialData={editingTx}
        submitting={submittingTx}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTransaction}
        loading={deleting}
        title="Delete Transaction"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}" (${formatINR(deleteTarget.amount)})? Dashboard metrics will update immediately.`
            : ''
        }
      />
    </div>
  );
};
