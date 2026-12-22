const express = require('express');
const { body } = require('express-validator');
const {
  getGoals,
  createGoal,
  updateGoal,
  contributeGoal,
  deleteGoal,
} = require('../controllers/goalController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getGoals);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Goal title is required'),
    body('targetAmount').isFloat({ min: 1 }).withMessage('Target amount must be greater than 0'),
    body('currentAmount').optional().isFloat({ min: 0 }).withMessage('Current amount cannot be negative'),
    body('targetDate').isISO8601().withMessage('Valid target date is required'),
  ],
  validateRequest,
  createGoal
);

router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Goal title cannot be empty'),
    body('targetAmount').optional().isFloat({ min: 1 }).withMessage('Target amount must be greater than 0'),
    body('currentAmount').optional().isFloat({ min: 0 }).withMessage('Current amount cannot be negative'),
    body('targetDate').optional().isISO8601().withMessage('Invalid target date'),
  ],
  validateRequest,
  updateGoal
);

router.patch(
  '/:id/contribute',
  [body('amount').isFloat({ gt: 0 }).withMessage('Contribution amount must be greater than 0')],
  validateRequest,
  contributeGoal
);

router.delete('/:id', deleteGoal);

module.exports = router;
