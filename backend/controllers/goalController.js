const Goal = require('../models/Goal');
const Notification = require('../models/Notification');
const formatINR = require('../utils/formatINR');

// @desc    Get all savings goals for user
// @route   GET /api/goals
// @access  Private
const getGoals = async (req, res, next) => {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({
      status: -1, // 'ongoing' before 'completed' alphabetically ('o' > 'c')
      targetDate: 1,
    });

    const summary = goals.reduce(
      (acc, g) => {
        acc.totalTarget += g.targetAmount;
        acc.totalSaved += g.currentAmount;
        if (g.status === 'completed') acc.completedCount += 1;
        else acc.ongoingCount += 1;
        return acc;
      },
      { totalTarget: 0, totalSaved: 0, ongoingCount: 0, completedCount: 0 }
    );

    res.json({
      success: true,
      goals,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a savings goal
// @route   POST /api/goals
// @access  Private
const createGoal = async (req, res, next) => {
  try {
    const { title, targetAmount, currentAmount = 0, targetDate, category, color, notes } = req.body;

    const goal = await Goal.create({
      user: req.user._id,
      title: title.trim(),
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount),
      targetDate: new Date(targetDate),
      category: category || 'Savings',
      color: color || '#4F46E5',
      notes: notes ? notes.trim() : '',
    });

    if (goal.status === 'completed') {
      await Notification.create({
        user: req.user._id,
        title: 'Savings Goal Completed!',
        message: `Congratulations! You reached your "${goal.title}" target of ${formatINR(goal.targetAmount)}.`,
        type: 'success',
        category: 'goal',
        metadata: { goalId: goal._id },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Savings goal created successfully',
      goal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a savings goal
// @route   PUT /api/goals/:id
// @access  Private
const updateGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    const wasCompleted = goal.status === 'completed';
    const { title, targetAmount, currentAmount, targetDate, category, color, notes } = req.body;

    if (title !== undefined) goal.title = title.trim();
    if (targetAmount !== undefined) goal.targetAmount = Number(targetAmount);
    if (currentAmount !== undefined) goal.currentAmount = Number(currentAmount);
    if (targetDate !== undefined) goal.targetDate = new Date(targetDate);
    if (category !== undefined) goal.category = category;
    if (color !== undefined) goal.color = color;
    if (notes !== undefined) goal.notes = notes.trim();

    await goal.save();

    if (!wasCompleted && goal.status === 'completed') {
      await Notification.create({
        user: req.user._id,
        title: 'Savings Goal Completed!',
        message: `Congratulations! You reached your "${goal.title}" target of ${formatINR(goal.targetAmount)}.`,
        type: 'success',
        category: 'goal',
        metadata: { goalId: goal._id },
      });
    }

    res.json({
      success: true,
      message: 'Savings goal updated successfully',
      goal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add funds / contribute to a savings goal
// @route   PATCH /api/goals/:id/contribute
// @access  Private
const contributeGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Contribution amount must be greater than 0',
      });
    }

    const wasCompleted = goal.status === 'completed';
    goal.currentAmount += amount;
    await goal.save();

    if (!wasCompleted && goal.status === 'completed') {
      await Notification.create({
        user: req.user._id,
        title: 'Savings Goal Achieved!',
        message: `You achieved your "${goal.title}" goal of ${formatINR(goal.targetAmount)}!`,
        type: 'success',
        category: 'goal',
        metadata: { goalId: goal._id },
      });
    }

    res.json({
      success: true,
      message: `Added ${formatINR(amount)} to "${goal.title}"`,
      goal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a savings goal
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    res.json({
      success: true,
      message: 'Savings goal deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGoals,
  createGoal,
  updateGoal,
  contributeGoal,
  deleteGoal,
};
