import { useCallback, useEffect, useMemo, useState } from 'react';
import { Printer, ChevronLeft, ChevronRight, Wallet } from 'lucide-react';
import { transactionService } from '../services/transactionService';
import { budgetService } from '../services/financeServices';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { formatDate, formatINR, MONTH_NAMES_FULL } from '../utils/formatters';
import { Skeleton } from '../components/ui/Skeleton';

export const PrintableReportPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const startDate = new Date(year, month - 1, 1).toISOString();
      const endDate = new Date(year, month, 0, 23, 59, 59, 999).toISOString();
      const [txRes, budgetRes] = await Promise.all([
        transactionService.getAll({ startDate, endDate, limit: 'all', sort: 'date_desc' }),
        budgetService.getAll(month, year),
      ]);
      setTransactions(txRes.transactions || []);
      setBudgets(budgetRes.budgets || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate monthly report'));
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const shiftMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  const reportStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCategory = {};

    for (const tx of transactions) {
      if (tx.type === 'income') income += tx.amount;
      else {
        expense += tx.amount;
        byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
      }
    }

    const savings = income - expense;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
    const categories = Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: expense > 0 ? Math.round((amount / expense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { income, expense, savings, savingsRate, categories };
  }, [transactions]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toolbar (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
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
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm self-start sm:self-auto"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* Printable Report Sheet */}
      {loading ? (
        <Skeleton className="h-[540px] rounded-2xl" />
      ) : (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-card space-y-8 print-only-full">
          {/* Report Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  SpendWise Monthly Financial Statement
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {MONTH_NAMES_FULL[month - 1]} {year} • Prepared for {user?.name} ({user?.email})
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-500 sm:text-right">
              <p>Generated on {formatDate(new Date())}</p>
              <p>Currency: INR (₹)</p>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Total Income</p>
              <p className="text-xl font-bold text-emerald-600 tabular-nums mt-1">
                {formatINR(reportStats.income)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Total Expenses</p>
              <p className="text-xl font-bold text-rose-600 tabular-nums mt-1">
                {formatINR(reportStats.expense)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Net Savings</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {formatINR(reportStats.savings)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Savings Rate</p>
              <p className="text-xl font-bold text-indigo-600 tabular-nums mt-1">
                {reportStats.savingsRate}%
              </p>
            </div>
          </div>

          {/* Category & Budget Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Expense Breakdown by Category
              </h3>
              {reportStats.categories.length === 0 ? (
                <p className="text-xs text-slate-400">No expenses recorded this month.</p>
              ) : (
                <div className="space-y-2.5">
                  {reportStats.categories.map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {c.category}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatINR(c.amount)}{' '}
                        <span className="text-xs text-slate-400 font-normal">
                          ({c.percentage}%)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Budget Utilization
              </h3>
              {budgets.length === 0 ? (
                <p className="text-xs text-slate-400">No budgets set for this month.</p>
              ) : (
                <div className="space-y-2.5">
                  {budgets.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {b.category}
                      </span>
                      <span className="tabular-nums text-xs font-semibold">
                        {formatINR(b.spent)} / {formatINR(b.limit)}{' '}
                        <span
                          className={
                            b.status === 'exceeded'
                              ? 'text-rose-600'
                              : b.status === 'warning'
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }
                        >
                          ({b.percentage}%)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Transaction Ledger */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Transaction Ledger ({transactions.length} entries)
            </h3>
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-400">No transactions recorded in this month.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Title</th>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="py-2 pr-3 text-slate-500">{formatDate(tx.date)}</td>
                        <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {tx.title}
                        </td>
                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{tx.category}</td>
                        <td className="py-2 pr-3 text-slate-500">{tx.paymentMethod}</td>
                        <td
                          className={`py-2 text-right font-semibold tabular-nums ${
                            tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
