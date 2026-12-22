const Transaction = require('../models/Transaction');
const { generateSmartInsights } = require('../utils/insightsEngine');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// @desc    Get comprehensive analytics data
// @route   GET /api/analytics
// @access  Private
const getAnalytics = async (req, res, next) => {
  try {
    const monthsCount = Math.min(12, Math.max(3, parseInt(req.query.months, 10) || 6));
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1), 1, 0, 0, 0, 0);
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const matchStage = {
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    };

    const [monthlyAgg, categoryAgg, paymentAgg, smartInsights] = await Promise.all([
      Transaction.aggregate([
        { $match: matchStage },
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
        { $match: { ...matchStage, type: 'expense' } },
        {
          $group: {
            _id: '$category',
            amount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { amount: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...matchStage, type: 'expense' } },
        {
          $group: {
            _id: '$paymentMethod',
            amount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { amount: -1 } },
      ]),
      generateSmartInsights(req.user._id),
    ]);

    const monthlyComparison = [];
    let totalIncome = 0;
    let totalExpense = 0;
    let activeExpenseMonths = 0;

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;

      const inc =
        monthlyAgg.find((x) => x._id.year === y && x._id.month === m && x._id.type === 'income')
          ?.total || 0;
      const exp =
        monthlyAgg.find((x) => x._id.year === y && x._id.month === m && x._id.type === 'expense')
          ?.total || 0;

      if (exp > 0) activeExpenseMonths += 1;
      totalIncome += inc;
      totalExpense += exp;

      const savings = inc - exp;
      const savingsRate = inc > 0 ? Math.round((savings / inc) * 100) : 0;

      monthlyComparison.push({
        label: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
        month: m,
        year: y,
        income: inc,
        expense: exp,
        savings,
        savingsRate,
      });
    }

    const categoryBreakdown = categoryAgg.map((c) => ({
      category: c._id,
      amount: c.amount,
      count: c.count,
      percentage: totalExpense > 0 ? Number(((c.amount / totalExpense) * 100).toFixed(1)) : 0,
    }));

    const paymentMethodBreakdown = paymentAgg.map((p) => ({
      method: p._id,
      amount: p.amount,
      count: p.count,
      percentage: totalExpense > 0 ? Number(((p.amount / totalExpense) * 100).toFixed(1)) : 0,
    }));

    const highestSpendingCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;
    const averageMonthlyExpense =
      activeExpenseMonths > 0 ? Math.round(totalExpense / activeExpenseMonths) : 0;
    const totalSavings = totalIncome - totalExpense;
    const overallSavingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

    res.json({
      success: true,
      monthsCount,
      summary: {
        totalIncome,
        totalExpense,
        totalSavings,
        overallSavingsRate,
        averageMonthlyExpense,
        highestSpendingCategory,
      },
      monthlyComparison,
      categoryBreakdown,
      paymentMethodBreakdown,
      smartInsights,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalytics };
