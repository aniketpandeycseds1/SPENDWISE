const RecurringTransaction = require('../models/RecurringTransaction');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const formatINR = require('./formatINR');

const advanceDate = (date, frequency) => {
  const next = new Date(date);
  if (frequency === 'daily') {
    next.setDate(next.getDate() + 1);
  } else if (frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (frequency === 'monthly') {
    const day = next.getDate();
    next.setMonth(next.getMonth() + 1);
    if (next.getDate() < day) {
      next.setDate(0);
    }
  } else if (frequency === 'yearly') {
    next.setFullYear(next.getFullYear() + 1);
  }
  return next;
};

const processDueRecurringForUser = async (userId) => {
  const now = new Date();
  const dueItems = await RecurringTransaction.find({
    user: userId,
    isActive: true,
    nextRunDate: { $lte: now },
  });

  if (!dueItems.length) return [];

  const createdTransactions = [];

  for (const item of dueItems) {
    let runDate = new Date(item.nextRunDate);
    let iterations = 0;

    while (runDate <= now && iterations < 12) {
      const tx = await Transaction.create({
        user: userId,
        title: item.title,
        amount: item.amount,
        type: item.type,
        category: item.category,
        date: new Date(runDate),
        paymentMethod: item.paymentMethod,
        description: item.description
          ? `${item.description} (Recurring: ${item.frequency})`
          : `Auto-generated recurring ${item.frequency} ${item.type}`,
        isRecurringGenerated: true,
        recurringId: item._id,
      });

      createdTransactions.push(tx);
      item.lastRunDate = new Date(runDate);
      runDate = advanceDate(runDate, item.frequency);
      iterations += 1;
    }

    item.nextRunDate = runDate;
    await item.save();

    if (iterations > 0) {
      await Notification.create({
        user: userId,
        title: 'Recurring Transaction Processed',
        message: `${item.title} (${formatINR(item.amount)}) was recorded automatically.`,
        type: item.type === 'income' ? 'success' : 'info',
        category: 'recurring',
        metadata: { recurringId: item._id, count: iterations },
      });
    }
  }

  return createdTransactions;
};

module.exports = { processDueRecurringForUser, advanceDate };
