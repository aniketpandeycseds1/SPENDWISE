const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');
const RecurringTransaction = require('../models/RecurringTransaction');
const Notification = require('../models/Notification');

const makeDate = (monthsAgo, dayOfMonth) => {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(dayOfMonth, maxDay);
  return new Date(target.getFullYear(), target.getMonth(), safeDay, 11, 30, 0, 0);
};

const daysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(12, 0, 0, 0);
  return d;
};

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  return d;
};

const seedDemoUserData = async (existingUser = null, forceReset = false) => {
  let user = existingUser;

  if (!user) {
    user = await User.findOne({ email: 'demo@spendwise.in' });
  }

  if (!user) {
    user = await User.create({
      name: 'Aarav Sharma',
      email: 'demo@spendwise.in',
      password: 'Demo@1234',
      avatarColor: '#4F46E5',
      monthlyBudgetTarget: 52000,
      monthlySavingsTarget: 35000,
      currency: 'INR',
      themePreference: 'light',
      isDemo: true,
    });
  } else if (forceReset) {
    await Promise.all([
      Transaction.deleteMany({ user: user._id }),
      Budget.deleteMany({ user: user._id }),
      Goal.deleteMany({ user: user._id }),
      RecurringTransaction.deleteMany({ user: user._id }),
      Notification.deleteMany({ user: user._id }),
    ]);
  }

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const transactionsData = [
    // Current month & recent days (ensures This Week & This Month are rich)
    {
      title: 'Monthly Tech Salary',
      amount: 85000,
      type: 'income',
      category: 'Salary',
      date: makeDate(0, Math.min(2, now.getDate())),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit from employer',
    },
    {
      title: 'UI Consulting Retainer',
      amount: 22500,
      type: 'income',
      category: 'Freelancing',
      date: daysAgo(3),
      paymentMethod: 'Bank Transfer',
      description: 'Design system audit for SaaS client',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      date: makeDate(0, Math.min(5, now.getDate())),
      paymentMethod: 'Bank Transfer',
      description: '2BHK apartment rent including maintenance',
    },
    {
      title: 'BigBasket Weekly Groceries',
      amount: 3450,
      type: 'expense',
      category: 'Food',
      date: daysAgo(1),
      paymentMethod: 'UPI',
      description: 'Fresh produce, dairy, and pantry essentials',
    },
    {
      title: 'Swiggy & Third Wave Coffee',
      amount: 1680,
      type: 'expense',
      category: 'Food',
      date: daysAgo(0),
      paymentMethod: 'UPI',
      description: 'Team lunch and specialty coffee',
    },
    {
      title: 'Zomato Weekend Dinner',
      amount: 2420,
      type: 'expense',
      category: 'Food',
      date: daysAgo(2),
      paymentMethod: 'Card',
      description: 'Dinner with friends at Indiranagar',
    },
    {
      title: 'Organic Supermarket Haul',
      amount: 2890,
      type: 'expense',
      category: 'Food',
      date: daysAgo(5),
      paymentMethod: 'UPI',
      description: 'Monthly dry fruits, oats, and cooking oil',
    },
    {
      title: 'Uber & Metro Commute Pass',
      amount: 2650,
      type: 'expense',
      category: 'Travel',
      date: daysAgo(2),
      paymentMethod: 'UPI',
      description: 'Daily office cab & metro card recharge',
    },
    {
      title: 'Intercity Train Booking',
      amount: 1850,
      type: 'expense',
      category: 'Travel',
      date: daysAgo(4),
      paymentMethod: 'Card',
      description: 'Round-trip Vande Bharat ticket',
    },
    {
      title: 'Airtel Fiber & BESCOM Bill',
      amount: 2780,
      type: 'expense',
      category: 'Bills',
      date: daysAgo(6),
      paymentMethod: 'UPI',
      description: 'High-speed broadband + electricity bill',
    },
    {
      title: 'Uniqlo & Amazon Essentials',
      amount: 4950,
      type: 'expense',
      category: 'Shopping',
      date: daysAgo(3),
      paymentMethod: 'Card',
      description: 'Workwear shirts and USB-C hub',
    },
    {
      title: 'System Design Course & Books',
      amount: 1990,
      type: 'expense',
      category: 'Education',
      date: daysAgo(7),
      paymentMethod: 'Card',
      description: 'Technical reference books',
    },
    {
      title: 'PVR IMAX & Spotify Duo',
      amount: 1450,
      type: 'expense',
      category: 'Entertainment',
      date: daysAgo(1),
      paymentMethod: 'UPI',
      description: 'Weekend movie tickets and music subscription',
    },
    {
      title: 'Apollo Pharmacy & Health Check',
      amount: 1620,
      type: 'expense',
      category: 'Healthcare',
      date: daysAgo(4),
      paymentMethod: 'Cash',
      description: 'Vitamins and annual blood panel',
    },

    // Last month (monthsAgo = 1)
    {
      title: 'Monthly Tech Salary',
      amount: 85000,
      type: 'income',
      category: 'Salary',
      date: makeDate(1, 2),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit',
    },
    {
      title: 'React Dashboard Freelance',
      amount: 14000,
      type: 'income',
      category: 'Freelancing',
      date: makeDate(1, 18),
      paymentMethod: 'UPI',
      description: 'Analytics widget sprint',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      date: makeDate(1, 5),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly apartment rent',
    },
    {
      title: 'Groceries & Dining Out',
      amount: 8600,
      type: 'expense',
      category: 'Food',
      date: makeDate(1, 12),
      paymentMethod: 'UPI',
      description: 'Monthly food and dining expenses',
    },
    {
      title: 'Cabs & Fuel',
      amount: 3400,
      type: 'expense',
      category: 'Travel',
      date: makeDate(1, 16),
      paymentMethod: 'UPI',
      description: 'Local commute and weekend drive',
    },
    {
      title: 'Utility Bills & Mobile',
      amount: 3150,
      type: 'expense',
      category: 'Bills',
      date: makeDate(1, 9),
      paymentMethod: 'UPI',
      description: 'Internet, electricity, and postpaid',
    },
    {
      title: 'Myntra Wardrobe Refresh',
      amount: 6200,
      type: 'expense',
      category: 'Shopping',
      date: makeDate(1, 21),
      paymentMethod: 'Card',
      description: 'Running shoes and casual wear',
    },
    {
      title: 'Streaming & Gaming',
      amount: 1800,
      type: 'expense',
      category: 'Entertainment',
      date: makeDate(1, 24),
      paymentMethod: 'Card',
      description: 'OTT subscriptions and weekend outing',
    },

    // 2 months ago
    {
      title: 'Monthly Tech Salary',
      amount: 82000,
      type: 'income',
      category: 'Salary',
      date: makeDate(2, 2),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit',
    },
    {
      title: 'Merit Tech Scholarship Grant',
      amount: 12000,
      type: 'income',
      category: 'Scholarship',
      date: makeDate(2, 14),
      paymentMethod: 'Bank Transfer',
      description: 'Academic innovation grant',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      date: makeDate(2, 5),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly rent',
    },
    {
      title: 'Monthly Food & Cafes',
      amount: 7900,
      type: 'expense',
      category: 'Food',
      date: makeDate(2, 15),
      paymentMethod: 'UPI',
      description: 'Groceries and lunch orders',
    },
    {
      title: 'Coorg Weekend Getaway',
      amount: 7400,
      type: 'expense',
      category: 'Travel',
      date: makeDate(2, 20),
      paymentMethod: 'Card',
      description: 'Homestay and transport',
    },
    {
      title: 'Bills & Broadband',
      amount: 2950,
      type: 'expense',
      category: 'Bills',
      date: makeDate(2, 10),
      paymentMethod: 'UPI',
      description: 'Utilities',
    },
    {
      title: 'Dental Checkup',
      amount: 2200,
      type: 'expense',
      category: 'Healthcare',
      date: makeDate(2, 25),
      paymentMethod: 'Cash',
      description: 'Routine dental care',
    },

    // 3 months ago
    {
      title: 'Monthly Tech Salary',
      amount: 82000,
      type: 'income',
      category: 'Salary',
      date: makeDate(3, 2),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit',
    },
    {
      title: 'E-commerce Store Side Business',
      amount: 16500,
      type: 'income',
      category: 'Business',
      date: makeDate(3, 19),
      paymentMethod: 'Bank Transfer',
      description: 'Digital templates revenue',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      date: makeDate(3, 5),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly rent',
    },
    {
      title: 'Groceries & Restaurants',
      amount: 9100,
      type: 'expense',
      category: 'Food',
      date: makeDate(3, 14),
      paymentMethod: 'UPI',
      description: 'Monthly food spend',
    },
    {
      title: 'Mechanical Keyboard & Desk Lamp',
      amount: 8400,
      type: 'expense',
      category: 'Shopping',
      date: makeDate(3, 18),
      paymentMethod: 'Card',
      description: 'Work-from-home desk upgrade',
    },
    {
      title: 'Cloud & Certification Exam',
      amount: 5500,
      type: 'expense',
      category: 'Education',
      date: makeDate(3, 22),
      paymentMethod: 'Card',
      description: 'AWS certification voucher',
    },
    {
      title: 'Electricity & Water',
      amount: 2600,
      type: 'expense',
      category: 'Bills',
      date: makeDate(3, 11),
      paymentMethod: 'UPI',
      description: 'Utility payments',
    },

    // 4 months ago
    {
      title: 'Monthly Tech Salary',
      amount: 82000,
      type: 'income',
      category: 'Salary',
      date: makeDate(4, 2),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      date: makeDate(4, 5),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly rent',
    },
    {
      title: 'Food & Weekly Tiffin',
      amount: 7400,
      type: 'expense',
      category: 'Food',
      date: makeDate(4, 16),
      paymentMethod: 'UPI',
      description: 'Groceries and meals',
    },
    {
      title: 'Flight Tickets Home',
      amount: 6800,
      type: 'expense',
      category: 'Travel',
      date: makeDate(4, 21),
      paymentMethod: 'Card',
      description: 'Round-trip flight booking',
    },
    {
      title: 'Bills & Subscriptions',
      amount: 3100,
      type: 'expense',
      category: 'Bills',
      date: makeDate(4, 9),
      paymentMethod: 'UPI',
      description: 'Fiber and power bill',
    },

    // 5 months ago
    {
      title: 'Monthly Tech Salary',
      amount: 78000,
      type: 'income',
      category: 'Salary',
      date: makeDate(5, 2),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly salary credit',
    },
    {
      title: 'Freelance API Integration',
      amount: 11000,
      type: 'income',
      category: 'Freelancing',
      date: makeDate(5, 20),
      paymentMethod: 'Bank Transfer',
      description: 'Payment gateway integration',
    },
    {
      title: 'Apartment Monthly Rent',
      amount: 18000,
      type: 'expense',
      category: 'Rent',
      date: makeDate(5, 5),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly rent',
    },
    {
      title: 'Food & Groceries',
      amount: 6900,
      type: 'expense',
      category: 'Food',
      date: makeDate(5, 13),
      paymentMethod: 'UPI',
      description: 'Groceries and coffee',
    },
    {
      title: 'Festive Gifts & Apparel',
      amount: 5400,
      type: 'expense',
      category: 'Shopping',
      date: makeDate(5, 23),
      paymentMethod: 'Card',
      description: 'Family gifts',
    },
    {
      title: 'Concert & Cinema',
      amount: 2400,
      type: 'expense',
      category: 'Entertainment',
      date: makeDate(5, 26),
      paymentMethod: 'UPI',
      description: 'Live concert tickets',
    },
  ].map((t) => ({ ...t, user: user._id }));

  await Transaction.insertMany(transactionsData);

  const budgetsData = [
    { category: 'Overall', limit: 52000, alertThreshold: 80 },
    { category: 'Food', limit: 11000, alertThreshold: 80 }, // 10,440 spent -> ~95% warning!
    { category: 'Travel', limit: 4200, alertThreshold: 80 }, // 4,500 spent -> ~107% exceeded!
    { category: 'Shopping', limit: 7500, alertThreshold: 80 }, // 4,950 spent -> ~66% healthy
    { category: 'Bills', limit: 4000, alertThreshold: 80 }, // 2,780 spent -> ~70% healthy
    { category: 'Entertainment', limit: 2500, alertThreshold: 80 }, // 1,450 spent -> ~58% healthy
  ].map((b) => ({
    ...b,
    user: user._id,
    month: currentMonth,
    year: currentYear,
  }));

  await Budget.insertMany(budgetsData);

  const goalsData = [
    {
      user: user._id,
      title: '6-Month Emergency Fund',
      targetAmount: 200000,
      currentAmount: 162000,
      targetDate: daysFromNow(120),
      category: 'Safety Net',
      color: '#10B981',
      notes: 'High-yield liquid fund reserve for 6 months of living expenses',
    },
    {
      user: user._id,
      title: 'MacBook Pro M4 Workstation',
      targetAmount: 165000,
      currentAmount: 125000,
      targetDate: daysFromNow(75),
      category: 'Career & Tech',
      color: '#4F46E5',
      notes: 'Upgrading development machine for freelance projects',
    },
    {
      user: user._id,
      title: 'Mutual Fund SIP Milestone',
      targetAmount: 100000,
      currentAmount: 58000,
      targetDate: daysFromNow(150),
      category: 'Investments',
      color: '#0EA5E9',
      notes: 'Nifty 50 index fund annual target',
    },
    {
      user: user._id,
      title: 'Goa Winter Retreat',
      targetAmount: 45000,
      currentAmount: 45000,
      targetDate: daysFromNow(-10),
      category: 'Travel',
      color: '#8B5CF6',
      notes: 'Fully funded vacation reserve',
    },
  ];

  // Use create() so pre-save hook calculates completed status accurately
  await Goal.create(goalsData);

  const recurringData = [
    {
      user: user._id,
      title: 'Monthly Tech Salary',
      amount: 85000,
      type: 'income',
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      description: 'Automated monthly payroll deposit',
      frequency: 'monthly',
      startDate: makeDate(2, 2),
      nextRunDate: daysFromNow(14),
      lastRunDate: makeDate(0, Math.min(2, now.getDate())),
      isActive: true,
    },
    {
      user: user._id,
      title: 'Apartment Monthly Rent',
      amount: 18500,
      type: 'expense',
      category: 'Rent',
      paymentMethod: 'Bank Transfer',
      description: 'Standing NEFT transfer to landlord',
      frequency: 'monthly',
      startDate: makeDate(3, 5),
      nextRunDate: daysFromNow(17),
      lastRunDate: makeDate(0, Math.min(5, now.getDate())),
      isActive: true,
    },
    {
      user: user._id,
      title: 'Airtel Xstream Fiber',
      amount: 1179,
      type: 'expense',
      category: 'Bills',
      paymentMethod: 'UPI',
      description: '300 Mbps broadband plan',
      frequency: 'monthly',
      startDate: makeDate(2, 10),
      nextRunDate: daysFromNow(10),
      lastRunDate: daysAgo(20),
      isActive: true,
    },
    {
      user: user._id,
      title: 'Cult.fit Gym Membership',
      amount: 1650,
      type: 'expense',
      category: 'Healthcare',
      paymentMethod: 'Card',
      description: 'Monthly fitness subscription',
      frequency: 'monthly',
      startDate: makeDate(1, 15),
      nextRunDate: daysFromNow(22),
      lastRunDate: daysAgo(8),
      isActive: false,
    },
  ];

  await RecurringTransaction.insertMany(recurringData);

  const notificationsData = [
    {
      user: user._id,
      title: 'Travel Budget Exceeded',
      message: 'You have spent ₹4,500 out of your ₹4,200 travel budget (107%).',
      type: 'danger',
      category: 'budget',
      isRead: false,
    },
    {
      user: user._id,
      title: 'Food Budget Alert',
      message: 'You have used 95% of your ₹11,000 Food budget (₹560 remaining).',
      type: 'warning',
      category: 'budget',
      isRead: false,
    },
    {
      user: user._id,
      title: 'Savings Goal Achieved!',
      message: 'You achieved your "Goa Winter Retreat" goal of ₹45,000!',
      type: 'success',
      category: 'goal',
      isRead: true,
    },
    {
      user: user._id,
      title: 'Welcome to SpendWise Demo',
      message: 'Sample transactions, budgets, recurring rules, and goals are loaded for your review.',
      type: 'info',
      category: 'system',
      isRead: true,
    },
  ];

  await Notification.insertMany(notificationsData);

  return user;
};

module.exports = { seedDemoUserData };
