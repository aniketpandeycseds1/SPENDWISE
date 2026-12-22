const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');
const { buildDateRangeFromPreset } = require('./transactionController');
const { generateSmartInsights } = require('../utils/insightsEngine');
const { processDueRecurringForUser } = require('../utils/recurringProcessor');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// @desc    Get dashboard overview statistics, charts, recent transactions & smart insights
// @route   GET /api/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    await processDueRecurringForUser(req.user._id);

    const { preset = 'month', startDate, endDate } = req.query;
    const { start, end } = buildDateRangeFromPreset(preset, startDate, endDate);

    const periodMatch = { user: req.user._id };
    if (start || end) {
      periodMatch.date = {};
      if (start) periodMatch.date.$gte = start;
      if (end) periodMatch.date.$lte = end;
    }

    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [
      allTimeAgg,
      periodAgg,
      recentTransactions,
      categoryBreakdownAgg,
      monthlyTrendAgg,
      dailyTrendAgg,
      smartInsights,
      budgets,
      goals,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: periodMatch },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.find(periodMatch).sort({ date: -1, createdAt: -1 }).limit(6),
      Transaction.aggregate([
        { $match: { ...periodMatch, type: 'expense' } },
        { $group: { _id: '$category', value: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { value: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: periodMatch },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),
      generateSmartInsights(req.user._id),
      Budget.find({ user: req.user._id, month: currentMonth, year: currentYear }),
      Goal.find({ user: req.user._id }).sort({ status: -1, targetDate: 1 }).limit(4),
    ]);

    const allTimeMap = allTimeAgg.reduce((acc, i) => ({ ...acc, [i._id]: i.total }), {});
    const totalBalance = (allTimeMap.income || 0) - (allTimeMap.expense || 0);

    const periodMap = periodAgg.reduce(
      (acc, i) => ({ ...acc, [i._id]: i.total }),
      { income: 0, expense: 0 }
    );
    const totalIncome = periodMap.income || 0;
    const totalExpenses = periodMap.expense || 0;
    const totalSavings = totalIncome - totalExpenses;
    const savingsRate =
      totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

    // Build 6-month series
    const monthlySeries = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const incomeEntry = monthlyTrendAgg.find(
        (x) => x._id.year === y && x._id.month === m && x._id.type === 'income'
      );
      const expenseEntry = monthlyTrendAgg.find(
        (x) => x._id.year === y && x._id.month === m && x._id.type === 'expense'
      );
      const inc = incomeEntry?.total || 0;
      const exp = expenseEntry?.total || 0;
      monthlySeries.push({
        label: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
        month: m,
        year: y,
        income: inc,
        expense: exp,
        savings: inc - exp,
      });
    }

    // Build daily spending trend for the selected period
    const dailyMap = {};
    for (const item of dailyTrendAgg) {
      const key = item._id.date;
      if (!dailyMap[key]) {
        dailyMap[key] = { date: key, income: 0, expense: 0 };
      }
      dailyMap[key][item._id.type] = item.total;
    }
    const dailySeries = Object.values(dailyMap);

    const expenseCategoryBreakdown = categoryBreakdownAgg.map((c) => ({
      name: c._id,
      value: c.value,
      count: c.count,
      percentage: totalExpenses > 0 ? Math.round((c.value / totalExpenses) * 100) : 0,
    }));

    // Enrich quick budgets for current month
    const monthStart = new Date(currentYear, currentMonth - 1, 1);
    const monthEnd = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);
    const currMonthExpenses = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
    ]);
    const currSpendMap = currMonthExpenses.reduce((acc, c) => ({ ...acc, [c._id]: c.total }), {});
    const currTotalMonthExp = currMonthExpenses.reduce((sum, c) => sum + c.total, 0);

    const budgetAlerts = budgets
      .map((b) => {
        const spent = b.category === 'Overall' ? currTotalMonthExp : (currSpendMap[b.category] || 0);
        const percentage = Math.round((spent / b.limit) * 100);
        return {
          _id: b._id,
          category: b.category,
          limit: b.limit,
          spent,
          remaining: b.limit - spent,
          percentage,
          status:
            percentage >= 100
              ? 'exceeded'
              : percentage >= (b.alertThreshold || 80)
              ? 'warning'
              : 'healthy',
        };
      })
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 4);

    res.json({
      success: true,
      stats: {
        totalBalance,
        totalIncome,
        totalExpenses,
        totalSavings,
        savingsRate,
        allTimeIncome: allTimeMap.income || 0,
        allTimeExpenses: allTimeMap.expense || 0,
      },
      recentTransactions,
      incomeVsExpenseChart: monthlySeries,
      monthlySpendingTrend: monthlySeries.map((m) => ({
        label: m.label,
        expense: m.expense,
        savings: m.savings,
      })),
      dailyTrend: dailySeries,
      expenseCategoryBreakdown,
      smartInsights,
      budgetAlerts,
      goalsPreview: goals,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
