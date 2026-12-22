const Transaction = require('../models/Transaction');
const { checkBudgetsAndNotify } = require('../utils/budgetAlertHelper');
const { INCOME_CATEGORIES, EXPENSE_CATEGORIES } = require('../utils/constants');

const buildDateRangeFromPreset = (preset, startDate, endDate) => {
  const now = new Date();
  let start = null;
  let end = null;

  if (preset === 'week') {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  } else if (preset === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  } else if (preset === 'lastMonth') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  } else if (preset === 'year') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  } else if (startDate || endDate) {
    if (startDate) {
      start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
    }
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  }

  return { start, end };
};

const buildTransactionQuery = (userId, queryParams) => {
  const { search, type, category, paymentMethod, startDate, endDate, preset } = queryParams;
  const filter = { user: userId };

  if (type && type !== 'all') {
    filter.type = type;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (paymentMethod && paymentMethod !== 'all') {
    filter.paymentMethod = paymentMethod;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const { start, end } = buildDateRangeFromPreset(preset, startDate, endDate);
  if (start || end) {
    filter.date = {};
    if (start) filter.date.$gte = start;
    if (end) filter.date.$lte = end;
  }

  return filter;
};

// @desc    Get user transactions with search, filters, sorting, pagination
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const filter = buildTransactionQuery(req.user._id, req.query);
    const sortMap = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: 1 },
      amount_desc: { amount: -1, date: -1 },
      amount_asc: { amount: 1, date: -1 },
    };
    const sortOption = sortMap[req.query.sort] || sortMap.date_desc;

    const limitParam = req.query.limit;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = limitParam === 'all' ? 0 : Math.min(100, Math.max(1, parseInt(limitParam, 10) || 15));
    const skip = limit > 0 ? (page - 1) * limit : 0;

    const [transactions, totalCount, summaryAgg] = await Promise.all([
      Transaction.find(filter).sort(sortOption).skip(skip).limit(limit),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
    ]);

    const summary = summaryAgg.reduce(
      (acc, item) => {
        acc[item._id] = item.total;
        return acc;
      },
      { income: 0, expense: 0 }
    );

    res.json({
      success: true,
      transactions,
      pagination: {
        page,
        limit: limit || totalCount,
        totalCount,
        totalPages: limit > 0 ? Math.max(1, Math.ceil(totalCount / limit)) : 1,
      },
      summary: {
        income: summary.income,
        expense: summary.expense,
        net: summary.income - summary.expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = async (req, res, next) => {
  try {
    const { title, amount, type, category, date, paymentMethod, description } = req.body;

    const validCats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validCats.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Category "${category}" is not valid for ${type} transactions`,
      });
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      title: title.trim(),
      amount: Number(amount),
      type,
      category,
      date: date ? new Date(date) : new Date(),
      paymentMethod,
      description: description ? description.trim() : '',
    });

    if (type === 'expense') {
      await checkBudgetsAndNotify(req.user._id, transaction.date, category);
    }

    res.status(201).json({
      success: true,
      message: 'Transaction added successfully',
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    const { title, amount, type, category, date, paymentMethod, description } = req.body;

    const nextType = type || transaction.type;
    const nextCategory = category || transaction.category;
    const validCats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

    if (!validCats.includes(nextCategory)) {
      return res.status(400).json({
        success: false,
        message: `Category "${nextCategory}" is not valid for ${nextType} transactions`,
      });
    }

    if (title !== undefined) transaction.title = title.trim();
    if (amount !== undefined) transaction.amount = Number(amount);
    if (type !== undefined) transaction.type = type;
    if (category !== undefined) transaction.category = category;
    if (date !== undefined) transaction.date = new Date(date);
    if (paymentMethod !== undefined) transaction.paymentMethod = paymentMethod;
    if (description !== undefined) transaction.description = description.trim();

    await transaction.save();

    if (transaction.type === 'expense') {
      await checkBudgetsAndNotify(req.user._id, transaction.date, transaction.category);
    }

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    res.json({
      success: true,
      message: 'Transaction deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export filtered transactions as CSV
// @route   GET /api/transactions/export/csv
// @access  Private
const exportTransactionsCsv = async (req, res, next) => {
  try {
    const filter = buildTransactionQuery(req.user._id, req.query);
    const transactions = await Transaction.find(filter).sort({ date: -1 });

    const escapeCsv = (val) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = ['Date', 'Title', 'Type', 'Category', 'Amount (INR)', 'Payment Method', 'Description'];
    const rows = transactions.map((t) => [
      new Date(t.date).toISOString().split('T')[0],
      t.title,
      t.type.toUpperCase(),
      t.category,
      t.amount,
      t.paymentMethod,
      t.description || '',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="spendwise-transactions.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactionsCsv,
  buildDateRangeFromPreset,
};
