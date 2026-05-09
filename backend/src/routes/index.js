// src/routes/index.js
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const productController = require('../controllers/productController');
const saleController = require('../controllers/saleController');
const dashboardController = require('../controllers/dashboardController'); // 🚨 Nuevo
const verifyToken = require('../middlewares/auth');

// --- Auth ---
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/profile', verifyToken, authController.getProfile);
router.get('/users', verifyToken, authController.getUsers);

// --- Dashboard ---
router.get('/dashboard/stats', verifyToken, dashboardController.getDashboardStats);

// --- Productos e Inventario ---
router.get('/products', verifyToken, productController.getProducts);
router.get('/products/alerts', verifyToken, productController.getLowStockAlerts);
router.post('/products', verifyToken, productController.createProduct);
router.put('/products/:id', verifyToken, productController.updateProduct);
router.delete('/products/:id', verifyToken, productController.deleteProduct);

// --- Ventas ---
router.post('/sales', verifyToken, saleController.createSale);
router.get('/sales', verifyToken, saleController.getSalesHistory);

module.exports = router;