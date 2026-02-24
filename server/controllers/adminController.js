/**
 * Admin Controller
 * Handles admin-only operations like user management and formula updates
 */

const User = require('../models/User');
const { Transformer, Formula } = require('../models/Transformer');

// @desc    Get all users (admin)
// @route   GET /api/admin/users
// @access  Private (Admin only)
exports.getUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        
        let users = await User.findAll();
        
        // Search filter
        if (search) {
            users = users.filter(u => 
                u.name.toLowerCase().includes(search.toLowerCase()) ||
                u.email.toLowerCase().includes(search.toLowerCase())
            );
        }
        
        // Pagination
        const total = users.length;
        const paginatedUsers = users.slice((page - 1) * limit, page * limit);
        
        res.json({
            success: true,
            data: {
                users: paginatedUsers,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message
        });
    }
};

// @desc    Get user statistics
// @route   GET /api/admin/stats
// @access  Private (Admin only)
exports.getStats = async (req, res) => {
    try {
        const userCount = await User.count();
        const transformerStats = await Transformer.getStats();
        
        res.json({
            success: true,
            data: {
                users: {
                    total: userCount
                },
                transformers: transformerStats
            }
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

// @desc    Update user role (admin)
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin only)
exports.updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        
        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be user or admin'
            });
        }
        
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Prevent demoting yourself
        if (id === req.user.id && role !== 'admin') {
            return res.status(400).json({
                success: false,
                message: 'Cannot demote yourself'
            });
        }
        
        await User.update(id, { role });
        
        res.json({
            success: true,
            message: 'User role updated successfully'
        });
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating user role',
            error: error.message
        });
    }
};

// @desc    Delete user (admin)
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Prevent deleting yourself
        if (id === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete your own account'
            });
        }
        
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        await User.delete(id);
        
        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting user',
            error: error.message
        });
    }
};

// @desc    Get all formulas
// @route   GET /api/admin/formulas
// @access  Private (Admin only)
exports.getFormulas = async (req, res) => {
    try {
        const type = req.query.type;
        
        let formulas;
        if (type) {
            formulas = await Formula.findByType(type.toUpperCase());
        } else {
            formulas = await Formula.findAll();
        }
        
        res.json({
            success: true,
            data: formulas
        });
    } catch (error) {
        console.error('Get formulas error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching formulas',
            error: error.message
        });
    }
};

// @desc    Update formula (admin)
// @route   PUT /api/admin/formulas/:id
// @access  Private (Admin only)
exports.updateFormula = async (req, res) => {
    try {
        const { id } = req.params;
        const { formula_expression, description } = req.body;
        
        const updated = await Formula.update(id, { formula_expression, description });
        
        if (!updated) {
            return res.status(404).json({
                success: false,
                message: 'Formula not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Formula updated successfully'
        });
    } catch (error) {
        console.error('Update formula error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating formula',
            error: error.message
        });
    }
};

// @desc    Get all transformers (admin)
// @route   GET /api/admin/transformers
// @access  Private (Admin only)
exports.getAllTransformers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const type = req.query.type;
        
        let transformers = await Transformer.findAll(page, limit);
        
        if (type) {
            transformers = transformers.filter(t => t.type === type.toUpperCase());
        }
        
        res.json({
            success: true,
            data: {
                transformers,
                pagination: {
                    page,
                    limit,
                    total: await Transformer.count(),
                    pages: Math.ceil(await Transformer.count() / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get all transformers error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transformers',
            error: error.message
        });
    }
};

