/**
 * Quotation Routes
 * Routes for transformer quotation calculation and management
 */

const express = require('express');
const router = express.Router();
const quotationController = require('../controllers/quotationController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.post('/calculate-materials', verifyToken, quotationController.calculateMaterials);
router.post('/save', verifyToken, quotationController.saveQuotation);
router.get('/', verifyToken, quotationController.getQuotations);
router.get('/stats', verifyToken, quotationController.getStats);
router.get('/materials/categories', verifyToken, quotationController.getCategories);
router.get('/:id', verifyToken, quotationController.getQuotation);
router.put('/:id/status', verifyToken, quotationController.updateStatus);
router.delete('/:id', verifyToken, quotationController.deleteQuotation);

module.exports = router;

