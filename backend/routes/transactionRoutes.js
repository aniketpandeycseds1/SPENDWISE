const express = require('express');
const { body } = require('express-validator');
const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactionsCsv,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const { PAYMENT_METHODS } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/export/csv', exportTransactionsCsv);

router.get('/', getTransactions);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('category').notEmpty().withMessage('Category is required'),
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
    body('date').optional().isISO8601().withMessage('Invalid date format'),
  ],
  validateRequest,
  createTransaction
);

router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Invalid transaction type'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
    body('date').optional().isISO8601().withMessage('Invalid date format'),
  ],
  validateRequest,
  updateTransaction
);

router.delete('/:id', deleteTransaction);

module.exports = router;
