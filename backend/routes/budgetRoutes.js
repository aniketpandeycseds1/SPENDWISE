const express = require('express');
const { body } = require('express-validator');
const {
  getBudgets,
  upsertBudget,
  updateBudget,
  deleteBudget,
} = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const { EXPENSE_CATEGORIES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/', getBudgets);

router.post(
  '/',
  [
    body('category')
      .isIn(['Overall', ...EXPENSE_CATEGORIES])
      .withMessage('Invalid budget category'),
    body('limit').isFloat({ min: 1 }).withMessage('Limit must be at least 1'),
    body('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
    body('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Invalid year'),
    body('alertThreshold')
      .optional()
      .isInt({ min: 10, max: 100 })
      .withMessage('Alert threshold must be between 10 and 100'),
  ],
  validateRequest,
  upsertBudget
);

router.put(
  '/:id',
  [
    body('limit').optional().isFloat({ min: 1 }).withMessage('Limit must be at least 1'),
    body('alertThreshold')
      .optional()
      .isInt({ min: 10, max: 100 })
      .withMessage('Alert threshold must be between 10 and 100'),
  ],
  validateRequest,
  updateBudget
);

router.delete('/:id', deleteBudget);

module.exports = router;
