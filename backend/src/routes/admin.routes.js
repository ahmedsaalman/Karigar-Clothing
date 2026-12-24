const express = require('express');
const { protect, adminOnly } = require('../middleware/auth.middleware');
const { getAdminProducts, getAdminProduct } = require('../controllers/product.controller');
const { getAnalytics, getAttention } = require('../controllers/analytics.controller');
const admin = require('../controllers/admin.controller');

const router = express.Router();

router.use(protect, adminOnly);
router.param('id', admin.requireId);

router.get('/analytics', getAnalytics);
router.get('/attention', getAttention);

router.get('/products', getAdminProducts);
router.get('/products/:id', getAdminProduct);
router.post('/uploads', express.raw({ type: 'image/*', limit: '5mb' }), admin.uploadImage);

router.get('/categories', admin.getCategories);
router.post('/categories', admin.createCategory);
router.delete('/categories/:id', admin.deleteCategory);

router.put('/discounts/:id', admin.updateDiscount);
router.delete('/discounts/:id', admin.deleteDiscount);

router.get('/customers', admin.getCustomers);
router.get('/customers/:id', admin.getCustomer);
router.patch('/customers/:id', admin.updateCustomer);

router.get('/settings', admin.getSettings);
router.put('/settings', admin.updateSettings);

module.exports = router;
