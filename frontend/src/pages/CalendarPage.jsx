import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-react';
import { transactionService } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, MONTH_NAMES_FULL } from '../utils/formatters';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { Skeleton } from '../components/ui/Skeleton';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage = () => {
  const { toast } = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchMonthTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const startDate = new Date(year, month - 1, 1).toISOString();
      const endDate = new Date(year, month, 0, 23, 59, 59, 999).toISOString();
      const res = await transactionService.getAll({
        startDate,
        endDate,
        limit: 'all',
        sort: 'date_asc',
      });
      setTransactions(res.transactions || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load calendar transactions'));
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    fetchMonthTransactions();
  }, [fetchMonthTransactions]);

  const shiftMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
    setSelectedDay(1);
  };

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOffset = new Date(year, month - 1, 1).getDay();

  const txByDay = useMemo(() => {
    const map = {};
    for (const tx of transactions) {
      const d = new Date(tx.date);
      const day = d.getDate();
      if (!map[day]) map[day] = { items: [], income: 0, expense: 0 };
      map[day].items.push(tx);
      if (tx.type === 'income') map[day].income += tx.amount;
      else map[day].expense += tx.amount;
    }
    return map;
  }, [transactions]);

  const selectedDayData = txByDay[selectedDay] || { items: [], income: 0, expense: 0 };
  const selectedDateString = `${year}-${String(month).padStart(2, '0')}-${String(
    selectedDay
  ).padStart(2, '0')}`;

  const handleAddTransaction = async (payload) => {
    try {
      setSubmitting(true);
      await transactionService.create(payload);
      toast.success('Transaction added to calendar');
      setModalOpen(false);
      fetchMonthTransactions();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to add transaction'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add on {MONTH_NAMES_FULL[month - 1].slice(0, 3)} {selectedDay}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
          <div className="grid grid-cols-7 gap-2 mb-3">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                {w}
              </div>
            ))}
          </div>

          {loading ? (
            <Skeleton className="h-80 w-full rounded-xl" />
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="h-20 sm:h-24 rounded-xl bg-slate-50/40 dark:bg-slate-800/20" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const info = txByDay[day];
                const isSelected = selectedDay === day;
                const isToday =
                  day === now.getDate() &&
                  month === now.getMonth() + 1 &&
                  year === now.getFullYear();

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`h-20 sm:h-24 rounded-xl border p-1.5 sm:p-2 flex flex-col justify-between text-left transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-500/15 ring-2 ring-indigo-500/20'
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-semibold inline-flex h-6 w-6 items-center justify-center rounded-lg ${
                          isToday
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {day}
                      </span>
                      {info && (
                        <span className="text-[10px] font-medium text-slate-400">
                          {info.items.length}
                        </span>
                      )}
                    </div>

                    {info && (
                      <div className="space-y-0.5 w-full overflow-hidden">
                        {info.income > 0 && (
                          <div className="truncate rounded bg-emerald-50 dark:bg-emerald-500/15 px-1 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            +{formatINR(info.income, { compact: true })}
                          </div>
                        )}
                        {info.expense > 0 && (
                          <div className="truncate rounded bg-rose-50 dark:bg-rose-500/15 px-1 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                            -{formatINR(info.expense, { compact: true })}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Day Details */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card flex flex-col">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatDate(selectedDateString)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedDayData.items.length} transaction(s)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 py-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Income</p>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {formatINR(selectedDayData.income)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Expenses</p>
              <p className="text-sm font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                {formatINR(selectedDayData.expense)}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-80">
            {selectedDayData.items.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                No transactions recorded on this date.
              </p>
            ) : (
              selectedDayData.items.map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {tx.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tx.category} • {tx.paymentMethod}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddTransaction}
        defaultDate={selectedDateString}
        submitting={submitting}
      />
    </div>
  );
};
