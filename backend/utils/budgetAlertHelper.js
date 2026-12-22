const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const formatINR = require('./formatINR');

const checkBudgetsAndNotify = async (userId, transactionDate, category) => {
  const txDate = new Date(transactionDate);
  const month = txDate.getMonth() + 1;
  const year = txDate.getFullYear();

  const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

  const budgets = await Budget.find({
    user: userId,
    month,
    year,
    category: { $in: [category, 'Overall'] },
  });

  if (!budgets.length) return;

  for (const budget of budgets) {
    const matchFilter = {
      user: userId,
      type: 'expense',
      date: { $gte: startOfMonth, $lte: endOfMonth },
    };

    if (budget.category !== 'Overall') {
      matchFilter.category = budget.category;
    }

    const agg = await Transaction.aggregate([
      { $match: matchFilter },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const spent = agg[0]?.total || 0;
    const percentage = (spent / budget.limit) * 100;
    const label = budget.category === 'Overall' ? 'Monthly Overall' : budget.category;

    if (percentage >= 100) {
      await Notification.create({
        user: userId,
        title: `${label} Budget Exceeded`,
        message: `You have spent ${formatINR(spent)} out of your ${formatINR(budget.limit)} ${label.toLowerCase()} budget (${Math.round(percentage)}%).`,
        type: 'danger',
        category: 'budget',
        metadata: { budgetId: budget._id, category: budget.category, percentage: Math.round(percentage) },
      });
    } else if (percentage >= (budget.alertThreshold || 80)) {
      await Notification.create({
        user: userId,
        title: `${label} Budget Alert`,
        message: `You have used ${Math.round(percentage)}% of your ${label.toLowerCase()} budget (${formatINR(budget.limit - spent)} remaining).`,
        type: 'warning',
        category: 'budget',
        metadata: { budgetId: budget._id, category: budget.category, percentage: Math.round(percentage) },
      });
    }
  }
};

module.exports = { checkBudgetsAndNotify };
