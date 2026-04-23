const { verifyToken } = require('../middleware/authMiddleware');
const cartController = require('../controllers/cartController');
const router = require('express').Router();

router.post('/add', verifyToken, cartController.addToCart);
router.post('/remove/:productId', verifyToken, cartController.removeFromCart);
router.get('/', verifyToken, cartController.getCart);
router.post('/checkout', verifyToken, cartController.checkout);

module.exports = router;