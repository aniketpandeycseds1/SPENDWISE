const express = require('express');
const { body } = require('express-validator');
const {
  getRecurring,
  createRecurring,
  updateRecurring,
  triggerRecurringNow,
  deleteRecurring,
} = require('../controllers/recurringController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const { PAYMENT_METHODS, RECURRING_FREQUENCIES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/', getRecurring);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('type').isIn(['income', 'expense']).withMessage('Invalid type'),
    body('category').notEmpty().withMessage('Category is required'),
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
    body('frequency').isIn(RECURRING_FREQUENCIES).withMessage('Invalid frequency'),
  ],
  validateRequest,
  createRecurring
);

router.put('/:id', updateRecurring);
router.post('/:id/run', triggerRecurringNow);
router.delete('/:id', deleteRecurring);

module.exports = router;
