export const INCOME_CATEGORIES = [
  'Salary',
  'Scholarship',
  'Freelancing',
  'Business',
  'Other',
];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Rent',
  'Travel',
  'Shopping',
  'Education',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Other',
];

export const ALL_CATEGORIES = Array.from(
  new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])
);

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Bank Transfer', 'Card'];

export const RECURRING_FREQUENCIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export const DATE_PRESETS = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'year', label: 'This year' },
  { value: 'custom', label: 'Custom range' },
];

export const CATEGORY_COLORS = {
  Food: '#F59E0B',
  Rent: '#4F46E5',
  Travel: '#0EA5E9',
  Shopping: '#EC4899',
  Education: '#8B5CF6',
  Entertainment: '#F97316',
  Bills: '#14B8A6',
  Healthcare: '#EF4444',
  Salary: '#10B981',
  Scholarship: '#06B6D4',
  Freelancing: '#6366F1',
  Business: '#3B82F6',
  Other: '#64748B',
};

export const CHART_PALETTE = [
  '#4F46E5',
  '#10B981',
  '#F59E0B',
  '#0EA5E9',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#F97316',
  '#64748B',
];
