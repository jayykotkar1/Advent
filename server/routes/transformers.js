/**
 * Transformer Routes
 */

const express = require('express');
const router = express.Router();
const transformerController = require('../controllers/transformerController');
const { verifyToken } = require('../middleware/auth');
const calculationService = require('../services/transformerCalculationService_CORRECTED');

// All routes require authentication
router.post('/calculate', verifyToken, transformerController.calculate);
router.get('/history', verifyToken, transformerController.getHistory);
router.get('/:id', verifyToken, transformerController.getTransformer);
router.delete('/:id', verifyToken, transformerController.deleteTransformer);
router.get('/:id/design-sheet', verifyToken, transformerController.generateDesignSheet);

module.exports = router;

