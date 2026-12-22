const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

// @desc    Get budgets for a month/year with real spending progress
// @route   GET /api/budgets
// @access  Private
const getBudgets = async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const [budgets, categorySpending] = await Promise.all([
      Budget.find({ user: req.user._id, month, year }).sort({ category: 1 }),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            type: 'expense',
            date: { $gte: startOfMonth, $lte: endOfMonth },
          },
        },
        {
          $group: {
            _id: '$category',
            spent: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const spendingMap = categorySpending.reduce((acc, item) => {
      acc[item._id] = item.spent;
      return acc;
    }, {});

    const totalMonthlyExpense = categorySpending.reduce((sum, item) => sum + item.spent, 0);

    const enrichedBudgets = budgets.map((b) => {
      const spent = b.category === 'Overall' ? totalMonthlyExpense : (spendingMap[b.category] || 0);
      const remaining = b.limit - spent;
      const percentage = Math.round((spent / b.limit) * 100);

      let status = 'healthy';
      if (percentage >= 100) status = 'exceeded';
      else if (percentage >= (b.alertThreshold || 80)) status = 'warning';

      return {
        _id: b._id,
        category: b.category,
        month: b.month,
        year: b.year,
        limit: b.limit,
        alertThreshold: b.alertThreshold,
        spent,
        remaining,
        percentage,
        status,
        createdAt: b.createdAt,
      };
    });

    const overallBudget = enrichedBudgets.find((b) => b.category === 'Overall') || null;
    const categoryBudgets = enrichedBudgets.filter((b) => b.category !== 'Overall');
    const totalAllocated = categoryBudgets.reduce((sum, b) => sum + b.limit, 0);
    const totalCategorySpent = categoryBudgets.reduce((sum, b) => sum + b.spent, 0);

    res.json({
      success: true,
      month,
      year,
      budgets: enrichedBudgets,
      summary: {
        overallBudget,
        totalAllocated,
        totalCategorySpent,
        totalMonthlyExpense,
        alertsCount: enrichedBudgets.filter((b) => b.status === 'warning').length,
        exceededCount: enrichedBudgets.filter((b) => b.status === 'exceeded').length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update a budget for a category/month/year
// @route   POST /api/budgets
// @access  Private
const upsertBudget = async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.body.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.body.year, 10) || now.getFullYear();
    const { category, limit, alertThreshold = 80 } = req.body;

    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, month, year, category },
      {
        user: req.user._id,
        month,
        year,
        category,
        limit: Number(limit),
        alertThreshold: Number(alertThreshold),
      },
      { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({
      success: true,
      message: `${category} budget saved for ${month}/${year}`,
      budget,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing budget
// @route   PUT /api/budgets/:id
// @access  Private
const updateBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    if (req.body.limit !== undefined) budget.limit = Number(req.body.limit);
    if (req.body.alertThreshold !== undefined) budget.alertThreshold = Number(req.body.alertThreshold);
    if (req.body.category !== undefined) budget.category = req.body.category;

    await budget.save();

    res.json({
      success: true,
      message: 'Budget updated successfully',
      budget,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a budget
// @route   DELETE /api/budgets/:id
// @access  Private
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    res.json({
      success: true,
      message: 'Budget deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBudgets,
  upsertBudget,
  updateBudget,
  deleteBudget,
};
