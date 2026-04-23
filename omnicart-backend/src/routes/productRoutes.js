const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');       
const upload = require('../middleware/uploadMiddleware'); // Inject our AWS Uploader

// Polyglot API Configuration
// When an admin POSTs a new product, run the token check, run the Admin check, then pass the "imageFile" through AWS processing before hitting the controller
router.post('/', verifyToken, isAdmin, upload.single('imageFile'), productController.createProduct);        
router.get('/', productController.getAllProducts);

// NEW routes for our UI implementation
router.get('/:id', productController.getProductById);
router.post('/:id/reviews', verifyToken, productController.addReview);

// Delete product
router.delete('/:id', verifyToken, isAdmin, productController.deleteProduct);


// Update product
router.put('/:id', verifyToken, isAdmin, productController.updateProduct);

module.exports = router;
