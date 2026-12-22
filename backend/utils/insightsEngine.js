const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');
const formatINR = require('./formatINR');

const generateSmartInsights = async (userId) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const currStart = new Date(currentYear, currentMonth - 1, 1, 0, 0, 0, 0);
  const currEnd = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);

  const prevDate = new Date(currentYear, currentMonth - 2, 1);
  const prevStart = new Date(prevDate.getFullYear(), prevDate.getMonth(), 1, 0, 0, 0, 0);
  const prevEnd = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0, 23, 59, 59, 999);

  const [currTotals, prevTotals, currCategoryBreakdown, currPaymentBreakdown, budgets, goals] =
    await Promise.all([
      Transaction.aggregate([
        { $match: { user: userId, date: { $gte: currStart, $lte: currEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { user: userId, date: { $gte: prevStart, $lte: prevEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        {
          $match: {
            user: userId,
            type: 'expense',
            date: { $gte: currStart, $lte: currEnd },
          },
        },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        {
          $match: {
            user: userId,
            type: 'expense',
            date: { $gte: currStart, $lte: currEnd },
          },
        },
        { $group: { _id: '$paymentMethod', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
      Budget.find({ user: userId, month: currentMonth, year: currentYear }),
      Goal.find({ user: userId, status: 'ongoing' }),
    ]);

  const toMap = (arr) =>
    arr.reduce((acc, item) => {
      acc[item._id] = item.total;
      return acc;
    }, {});

  const currMap = toMap(currTotals);
  const prevMap = toMap(prevTotals);

  const currIncome = currMap.income || 0;
  const currExpense = currMap.expense || 0;
  const currSavings = currIncome - currExpense;

  const prevIncome = prevMap.income || 0;
  const prevExpense = prevMap.expense || 0;
  const prevSavings = prevIncome - prevExpense;

  const insights = [];

  // 1. Highest spending category
  if (currCategoryBreakdown.length > 0 && currExpense > 0) {
    const top = currCategoryBreakdown[0];
    const share = Math.round((top.total / currExpense) * 100);
    insights.push({
      id: 'top-category',
      title: 'Top Expense Category',
      message: `Your highest spending category this month is ${top._id} at ${formatINR(top.total)} (${share}% of expenses).`,
      severity: share >= 45 ? 'warning' : 'info',
      metric: `${share}%`,
    });
  }

  // 2. Month-over-month expense comparison
  if (prevExpense > 0 && currExpense > 0) {
    const diffPct = Math.round(((currExpense - prevExpense) / prevExpense) * 100);
    if (diffPct > 0) {
      insights.push({
        id: 'mom-expense',
        title: 'Spending Trend',
        message: `You spent ${diffPct}% more this month (${formatINR(currExpense)}) compared to last month (${formatINR(prevExpense)}).`,
        severity: diffPct >= 15 ? 'warning' : 'info',
        metric: `+${diffPct}%`,
      });
    } else if (diffPct < 0) {
      insights.push({
        id: 'mom-expense',
        title: 'Spending Reduced',
        message: `Great job! You spent ${Math.abs(diffPct)}% less this month compared to last month.`,
        severity: 'success',
        metric: `${diffPct}%`,
      });
    } else {
      insights.push({
        id: 'mom-expense',
        title: 'Steady Spending',
        message: `Your monthly spending is on par with last month at ${formatINR(currExpense)}.`,
        severity: 'info',
        metric: '0%',
      });
    }
  } else if (currExpense > 0) {
    insights.push({
      id: 'curr-expense',
      title: 'Monthly Outflow',
      message: `You have recorded ${formatINR(currExpense)} in expenses so far this month across ${currCategoryBreakdown.length} categories.`,
      severity: 'info',
      metric: formatINR(currExpense),
    });
  }

  // 3. Savings comparison
  if (currIncome > 0 || prevIncome > 0) {
    const savingsRate = currIncome > 0 ? Math.round((currSavings / currIncome) * 100) : 0;
    if (prevIncome > 0 && currSavings > prevSavings) {
      const increase = currSavings - prevSavings;
      insights.push({
        id: 'savings-growth',
        title: 'Savings Momentum',
        message: `Your net savings increased by ${formatINR(increase)} compared to last month (current savings rate: ${savingsRate}%).`,
        severity: 'success',
        metric: `+${formatINR(increase)}`,
      });
    } else if (currSavings >= 0 && currIncome > 0) {
      insights.push({
        id: 'savings-rate',
        title: 'Monthly Savings Rate',
        message: `You are saving ${savingsRate}% of your income this month (${formatINR(currSavings)} net retained).`,
        severity: savingsRate >= 20 ? 'success' : 'warning',
        metric: `${savingsRate}%`,
      });
    } else if (currSavings < 0) {
      insights.push({
        id: 'savings-deficit',
        title: 'Cashflow Deficit',
        message: `Your expenses exceed your income by ${formatINR(Math.abs(currSavings))} this month. Consider reviewing discretionary spending.`,
        severity: 'danger',
        metric: `-${formatINR(Math.abs(currSavings))}`,
      });
    }
  }

  // 4. Budget proximity or exceeded alerts
  if (budgets.length > 0) {
    const categorySpendMap = currCategoryBreakdown.reduce((acc, c) => {
      acc[c._id] = c.total;
      return acc;
    }, {});

    for (const b of budgets) {
      const spent = b.category === 'Overall' ? currExpense : (categorySpendMap[b.category] || 0);
      const pct = Math.round((spent / b.limit) * 100);
      const label = b.category === 'Overall' ? 'monthly overall' : b.category;

      if (pct >= 100) {
        insights.push({
          id: `budget-exceeded-${b.category}`,
          title: `${b.category} Budget Exceeded`,
          message: `You exceeded your ${label} budget of ${formatINR(b.limit)} by ${formatINR(spent - b.limit)}.`,
          severity: 'danger',
          metric: `${pct}%`,
        });
      } else if (pct >= (b.alertThreshold || 80)) {
        insights.push({
          id: `budget-near-${b.category}`,
          title: `Approaching ${b.category} Limit`,
          message: `You are close to exceeding your ${label} budget (${pct}% used, ${formatINR(b.limit - spent)} left).`,
          severity: 'warning',
          metric: `${pct}%`,
        });
      }
    }
  }

  // 5. Preferred payment method
  if (currPaymentBreakdown.length > 0 && currExpense > 0) {
    const topPay = currPaymentBreakdown[0];
    const payPct = Math.round((topPay.total / currExpense) * 100);
    insights.push({
      id: 'payment-method',
      title: 'Primary Payment Mode',
      message: `${topPay._id} accounts for ${payPct}% (${formatINR(topPay.total)}) of your expenses this month.`,
      severity: 'info',
      metric: topPay._id,
    });
  }

  // 6. Goal milestone
  for (const goal of goals) {
    const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);
    if (pct >= 75 && pct < 100) {
      insights.push({
        id: `goal-near-${goal._id}`,
        title: 'Goal Almost Reached',
        message: `Your "${goal.title}" goal is ${pct}% complete—only ${formatINR(goal.targetAmount - goal.currentAmount)} to go!`,
        severity: 'success',
        metric: `${pct}%`,
      });
      break;
    }
  }

  if (insights.length === 0) {
    insights.push({
      id: 'getting-started',
      title: 'Build Your Financial Picture',
      message: 'Add income, expenses, and monthly budgets to unlock personalized spending and savings insights.',
      severity: 'info',
      metric: 'New',
    });
  }

  return insights.slice(0, 6);
};

module.exports = { generateSmartInsights };
