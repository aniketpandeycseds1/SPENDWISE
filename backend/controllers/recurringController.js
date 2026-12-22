const RecurringTransaction = require('../models/RecurringTransaction');
const { processDueRecurringForUser, advanceDate } = require('../utils/recurringProcessor');

// @desc    Get all recurring transactions for user
// @route   GET /api/recurring
// @access  Private
const getRecurring = async (req, res, next) => {
  try {
    await processDueRecurringForUser(req.user._id);
    const items = await RecurringTransaction.find({ user: req.user._id }).sort({
      isActive: -1,
      nextRunDate: 1,
    });

    res.json({
      success: true,
      recurring: items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create recurring transaction
// @route   POST /api/recurring
// @access  Private
const createRecurring = async (req, res, next) => {
  try {
    const {
      title,
      amount,
      type,
      category,
      paymentMethod,
      description,
      frequency,
      startDate,
    } = req.body;

    const start = startDate ? new Date(startDate) : new Date();
    const item = await RecurringTransaction.create({
      user: req.user._id,
      title: title.trim(),
      amount: Number(amount),
      type,
      category,
      paymentMethod,
      description: description ? description.trim() : '',
      frequency,
      startDate: start,
      nextRunDate: start,
      isActive: true,
    });

    // If start date is today or earlier, process immediately so user sees it work
    await processDueRecurringForUser(req.user._id);
    const updated = await RecurringTransaction.findById(item._id);

    res.status(201).json({
      success: true,
      message: 'Recurring transaction scheduled',
      recurring: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update recurring transaction
// @route   PUT /api/recurring/:id
// @access  Private
const updateRecurring = async (req, res, next) => {
  try {
    const item = await RecurringTransaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Recurring rule not found' });
    }

    const { title, amount, type, category, paymentMethod, description, frequency, nextRunDate, isActive } =
      req.body;

    if (title !== undefined) item.title = title.trim();
    if (amount !== undefined) item.amount = Number(amount);
    if (type !== undefined) item.type = type;
    if (category !== undefined) item.category = category;
    if (paymentMethod !== undefined) item.paymentMethod = paymentMethod;
    if (description !== undefined) item.description = description.trim();
    if (frequency !== undefined) item.frequency = frequency;
    if (nextRunDate !== undefined) item.nextRunDate = new Date(nextRunDate);
    if (isActive !== undefined) item.isActive = Boolean(isActive);

    await item.save();

    res.json({
      success: true,
      message: 'Recurring transaction updated',
      recurring: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger a recurring rule manually right now
// @route   POST /api/recurring/:id/run
// @access  Private
const triggerRecurringNow = async (req, res, next) => {
  try {
    const item = await RecurringTransaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Recurring rule not found' });
    }

    const Transaction = require('../models/Transaction');
    const Notification = require('../models/Notification');
    const formatINR = require('../utils/formatINR');

    const now = new Date();
    const tx = await Transaction.create({
      user: req.user._id,
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      date: now,
      paymentMethod: item.paymentMethod,
      description: item.description
        ? `${item.description} (Manual recurring run)`
        : `Manual run of recurring ${item.frequency} ${item.type}`,
      isRecurringGenerated: true,
      recurringId: item._id,
    });

    item.lastRunDate = now;
    item.nextRunDate = advanceDate(now, item.frequency);
    await item.save();

    await Notification.create({
      user: req.user._id,
      title: 'Recurring Transaction Recorded',
      message: `${item.title} (${formatINR(item.amount)}) was recorded manually.`,
      type: item.type === 'income' ? 'success' : 'info',
      category: 'recurring',
    });

    res.json({
      success: true,
      message: 'Transaction generated from recurring rule',
      transaction: tx,
      recurring: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete recurring transaction
// @route   DELETE /api/recurring/:id
// @access  Private
const deleteRecurring = async (req, res, next) => {
  try {
    const item = await RecurringTransaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Recurring rule not found' });
    }
    res.json({ success: true, message: 'Recurring transaction deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecurring,
  createRecurring,
  updateRecurring,
  triggerRecurringNow,
  deleteRecurring,
};
