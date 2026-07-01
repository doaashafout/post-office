const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth'));
router.use('/users', require('./users'));
router.use('/employees', require('./employees'));
router.use('/customers', require('./customers'));
router.use('/packages', require('./packages'));
router.use('/tracking', require('./tracking'));
router.use('/transactions', require('./transactions'));
router.use('/departments', require('./departments'));
router.use('/vehicles', require('./vehicles'));
router.use('/carts', require('./cart'));
router.use('/cart-items', require('./cartItems'));
router.use('/store-items', require('./storeItems'));
router.use('/notifications', require('./notifications'));
router.use('/package-senders', require('./packageSenders'));
router.use('/reports', require('./reports'));

module.exports = router;
