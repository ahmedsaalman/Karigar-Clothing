const express = require('express');
const { body } = require('express-validator');
const {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateOrderDetails,
} = require('../controllers/order.controller');
const { protect, optionalAuth, adminOnly } = require('../middleware/auth.middleware');

const router = express.Router();

// Anyone can place an order; everything below needs an account
router.post(
  '/',
  optionalAuth,
  [
    body('items').isArray({ min: 1 }).withMessage('Order items are required'),
    body('items.*.productId').isUUID().withMessage('Invalid product id'),
    body('items.*.size').trim().notEmpty().withMessage('Size is required'),
    body('items.*.quantity')
      .isInt({ min: 1, max: 20 })
      .withMessage('Quantity must be between 1 and 20'),
    body('items.*.color').optional().isString(),
    body('shippingAddress.*').isString().isLength({ max: 300 }).withMessage('Address is too long'),
    body('orderNotes').optional().isString().isLength({ max: 1000 }).withMessage('Notes are too long'),
    body('discountCode').optional({ values: 'null' }).isString(),
    body('shippingAddress.firstName').trim().notEmpty().withMessage('First name is required'),
    body('shippingAddress.lastName').trim().notEmpty().withMessage('Last name is required'),
    body('shippingAddress.email').isEmail().withMessage('Valid email is required'),
    body('shippingAddress.phone').trim().notEmpty().withMessage('Phone is required'),
    body('shippingAddress.address').trim().notEmpty().withMessage('Address is required'),
    body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
    body('shippingAddress.province').trim().notEmpty().withMessage('Province is required'),
    body('shippingAddress.postalCode').trim().notEmpty().withMessage('Postal code is required'),
    body('paymentMethod')
      .isIn(['cod', 'bank', 'easypaisa', 'jazzcash'])
      .withMessage('Invalid payment method'),
  ],
  placeOrder
);

router.use(protect);
router.get('/', getMyOrders);
router.get('/admin/all', adminOnly, getAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', adminOnly, updateOrderStatus);
router.patch('/:id', adminOnly, updateOrderDetails);

module.exports = router;
