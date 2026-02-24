/**
 * Admin Routes
 */

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.get('/stats', verifyToken, isAdmin, adminController.getStats);
router.get('/users', verifyToken, isAdmin, adminController.getUsers);
router.put('/users/:id/role', verifyToken, isAdmin, adminController.updateUserRole);
router.delete('/users/:id', verifyToken, isAdmin, adminController.deleteUser);
router.get('/transformers', verifyToken, isAdmin, adminController.getAllTransformers);
router.get('/formulas', verifyToken, isAdmin, adminController.getFormulas);
router.put('/formulas/:id', verifyToken, isAdmin, adminController.updateFormula);

module.exports = router;

