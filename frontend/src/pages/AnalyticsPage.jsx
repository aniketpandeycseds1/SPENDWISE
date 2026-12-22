import { useCallback, useEffect, useState } from 'react';
import { Award, Calculator, Percent, PiggyBank, BarChart3, CreditCard } from 'lucide-react';
import { analyticsService } from '../services/financeServices';
import { getErrorMessage } from '../services/api';
import { CATEGORY_COLORS, CHART_PALETTE } from '../utils/constants';
import { formatINR } from '../utils/formatters';
import { StatCard } from '../components/ui/StatCard';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { SmartInsightsCard } from '../components/SmartInsightsCard';
import {
  IncomeExpenseBarChart,
  ExpenseCategoryDoughnutChart,
  MonthlyExpenseBarChart,
  SavingsTrendLineChart,
} from '../components/charts/FinanceCharts';

export const AnalyticsPage = () => {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await analyticsService.getAnalytics(months);
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics'));
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Period Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Financial Performance & Trends
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aggregated directly from your MongoDB transaction ledger
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          {[3, 6, 12].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonths(m)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                months === m
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Last {m} Months
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : data ? (
        <>
          {/* Analytics Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Highest Spending Category"
              value={data.summary.highestSpendingCategory?.category || 'None'}
              subtitle={
                data.summary.highestSpendingCategory
                  ? `${formatINR(data.summary.highestSpendingCategory.amount)} (${data.summary.highestSpendingCategory.percentage}% share)`
                  : 'No expense data yet'
              }
              icon={Award}
              tone="amber"
            />
            <StatCard
              title="Average Monthly Expenses"
              value={formatINR(data.summary.averageMonthlyExpense)}
              subtitle={`Across active months (${months}M window)`}
              icon={Calculator}
              tone="rose"
            />
            <StatCard
              title="Net Period Savings"
              value={formatINR(data.summary.totalSavings)}
              subtitle={`${formatINR(data.summary.totalIncome)} earned vs ${formatINR(data.summary.totalExpense)} spent`}
              icon={PiggyBank}
              tone="emerald"
            />
            <StatCard
              title="Overall Savings Rate"
              value={`${data.summary.overallSavingsRate}%`}
              subtitle="Percentage of income retained"
              icon={Percent}
              tone="indigo"
            />
          </div>

          {/* Row 1: Monthly Income vs Expense & Category Doughnut */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Income vs Expense Comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Side-by-side cash inflow and outflow per month
                </p>
              </div>
              <IncomeExpenseBarChart data={data.monthlyComparison} />
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Category-Wise Spending
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Expense distribution across {months} months
                </p>
              </div>
              {data.categoryBreakdown.length > 0 ? (
                <ExpenseCategoryDoughnutChart data={data.categoryBreakdown} />
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No category expenses"
                  description="Add expense transactions to visualize category distribution."
                />
              )}
            </div>
          </div>

          {/* Row 2: Monthly Expense Bar Chart & Savings Trend Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Expense Bar Chart
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track month-to-month expenditure volume
                </p>
              </div>
              <MonthlyExpenseBarChart data={data.monthlyComparison} />
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Savings Trend Line Chart
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Monthly net savings progression
                </p>
              </div>
              <SavingsTrendLineChart data={data.monthlyComparison} />
            </div>
          </div>

          {/* Row 3: Spending Percentage by Category + Payment Methods & Smart Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Spending Percentage by Category
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Share of total expenses
                </p>
              </div>
              {data.categoryBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500">No expense categories recorded.</p>
              ) : (
                <div className="space-y-3.5">
                  {data.categoryBreakdown.map((item, idx) => {
                    const color =
                      CATEGORY_COLORS[item.category] || CHART_PALETTE[idx % CHART_PALETTE.length];
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {item.category} ({item.count})
                          </span>
                          <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {formatINR(item.amount)}{' '}
                            <span className="text-slate-400 font-normal">({item.percentage}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${item.percentage}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Payment Method Mix
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    UPI, Card, Bank Transfer & Cash usage
                  </p>
                </div>
              </div>
              {data.paymentMethodBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500">No payment data available.</p>
              ) : (
                <div className="space-y-3">
                  {data.paymentMethodBreakdown.map((pm) => (
                    <div
                      key={pm.method}
                      className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {pm.method}
                        </p>
                        <p className="text-xs text-slate-500">{pm.count} transactions</p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {formatINR(pm.amount)}
                        </p>
                        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                          {pm.percentage}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <SmartInsightsCard insights={data.smartInsights} />
          </div>
        </>
      ) : null}
    </div>
  );
};
