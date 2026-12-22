const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const generateToken = require('../utils/generateToken');
const { processDueRecurringForUser } = require('../utils/recurringProcessor');
const { seedDemoUserData } = require('../utils/seedHelper');

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatarColor: user.avatarColor,
  monthlyBudgetTarget: user.monthlyBudgetTarget,
  monthlySavingsTarget: user.monthlySavingsTarget,
  currency: user.currency,
  themePreference: user.themePreference,
  isDemo: user.isDemo,
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to SpendWise',
      message: 'Start by adding your income, expenses, or monthly budgets to track your financial health.',
      type: 'info',
      category: 'system',
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    await processDueRecurringForUser(user._id);

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login with pre-seeded demo account (auto-seeds if empty)
// @route   POST /api/auth/demo
// @access  Public
const demoLogin = async (req, res, next) => {
  try {
    const demoEmail = 'demo@spendwise.in';
    let user = await User.findOne({ email: demoEmail });

    if (!user) {
      user = await seedDemoUserData();
    } else {
      const txCount = await Transaction.countDocuments({ user: user._id });
      if (txCount === 0) {
        user = await seedDemoUserData(user);
      }
    }

    await processDueRecurringForUser(user._id);
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset demo account data
// @route   POST /api/auth/demo/reset
// @access  Private
const resetDemoData = async (req, res, next) => {
  try {
    if (!req.user.isDemo && req.user.email !== 'demo@spendwise.in') {
      return res.status(403).json({
        success: false,
        message: 'Demo data reset is only available on the demo account',
      });
    }
    const user = await seedDemoUserData(req.user, true);
    res.json({
      success: true,
      message: 'Demo data has been refreshed with sample transactions.',
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  res.json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

// @desc    Update current user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      email,
      avatarColor,
      monthlyBudgetTarget,
      monthlySavingsTarget,
      themePreference,
    } = req.body;

    const user = await User.findById(req.user._id);

    if (email && email.toLowerCase().trim() !== user.email) {
      const exists = await User.findOne({ email: email.toLowerCase().trim() });
      if (exists) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use by another account',
        });
      }
      user.email = email.toLowerCase().trim();
    }

    if (name !== undefined) user.name = name.trim();
    if (avatarColor !== undefined) user.avatarColor = avatarColor;
    if (monthlyBudgetTarget !== undefined) user.monthlyBudgetTarget = Number(monthlyBudgetTarget);
    if (monthlySavingsTarget !== undefined) user.monthlySavingsTarget = Number(monthlySavingsTarget);
    if (themePreference !== undefined) user.themePreference = themePreference;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  demoLogin,
  resetDemoData,
  getProfile,
  updateProfile,
  changePassword,
};
