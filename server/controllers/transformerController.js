/**
 * Transformer Controller
 * Handles Power Transformer, CT, and PT specifications
 */

const axios = require('axios');
const { Transformer, Prediction } = require('../models/Transformer');
const { query, queryOne, insert } = require('../config/database');

// @desc    Save transformer specification
// @route   POST /api/transformer/calculate
// @access  Private
exports.calculate = async (req, res) => {
    try {
        const payload = req.body;
        const { transformer_type } = payload;
        
        // Validate transformer type
        if (!['POWER', 'CT', 'PT'].includes(transformer_type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid transformer type. Must be POWER, CT, or PT'
            });
        }
        
        // Validate based on type
        if (transformer_type === 'POWER') {
            const { transformer_rating, primary_voltage, secondary_voltage } = payload;
            if (!transformer_rating || !primary_voltage || !secondary_voltage) {
                return res.status(400).json({
                    success: false,
                    message: 'Power Transformer requires: transformer_rating, primary_voltage, secondary_voltage'
                });
            }
        } else if (transformer_type === 'CT') {
            const { voltage_class_kv, ct_ratios, burden, accuracy_class } = payload;
            
            // CT must NOT have kVA rating
            if (payload.transformer_rating) {
                return res.status(400).json({
                    success: false,
                    message: 'Current Transformer (CT) should NOT have transformer_rating (kVA)'
                });
            }
            
            if (!voltage_class_kv) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires voltage_class_kv'
                });
            }
            
            if (!ct_ratios || !Array.isArray(ct_ratios) || ct_ratios.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires at least one ct_ratio'
                });
            }
            
            if (!burden || !burden.metering_va || !burden.protection_va) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires burden with metering_va and protection_va'
                });
            }
            
            if (!accuracy_class || !accuracy_class.metering || !accuracy_class.protection) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires accuracy_class with metering and protection'
                });
            }
        } else if (transformer_type === 'PT') {
            const { primary_voltage, secondary_voltage, burden_va } = payload;
            if (!primary_voltage || !secondary_voltage || !burden_va) {
                return res.status(400).json({
                    success: false,
                    message: 'PT requires: primary_voltage, secondary_voltage, burden_va'
                });
            }
        }
        
        // Insert into transformer_specifications table
        const sql = `
            INSERT INTO transformer_specifications (
                transformer_type,
                transformer_rating,
                primary_voltage,
                secondary_voltage,
                frequency,
                phase,
                core_type,
                winding_type,
                voltage_class_kv,
                cooling_type,
                installation_type,
                ct_ratios,
                burden,
                accuracy_class,
                voltage_ratio,
                burden_va,
                accuracy_class_pt,
                created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        // Convert phase text to enum value ('1' or '3')
        let phaseValue = '1'; // default
        if (payload.phase) {
            if (payload.phase === '3' || payload.phase.toLowerCase().includes('three')) {
                phaseValue = '3';
            } else if (payload.phase === '1' || payload.phase.toLowerCase().includes('single')) {
                phaseValue = '1';
            }
        }

        const values = [
            payload.transformer_type,
            payload.transformer_rating || null,
            payload.primary_voltage || null,
            payload.secondary_voltage || null,
            payload.frequency_hz || 50,
            phaseValue,
            payload.core_type || null,
            payload.winding_type || null,
            payload.voltage_class_kv || null,
            payload.cooling_type || null,
            payload.installation_type || null,
            payload.ct_ratios ? JSON.stringify(payload.ct_ratios) : null,
            payload.burden ? JSON.stringify(payload.burden) : null,
            payload.accuracy_class ? JSON.stringify(payload.accuracy_class) : null,
            payload.voltage_ratio || null,
            payload.burden_va || null,
            payload.accuracy_class_pt || null,
            req.user.id
        ];
        
        const result = await insert(sql, values);
        
        res.json({
            success: true,
            message: 'Transformer specification saved successfully',
            data: {
                id: result,
                transformer_type: payload.transformer_type,
                ...payload
            }
        });
        
    } catch (error) {
        console.error('Save transformer error:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving transformer specification',
            error: error.message
        });
    }
};

// @desc    Get transformer by ID
// @route   GET /api/transformer/:id
// @access  Private
exports.getTransformer = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Query transformer_specifications table
        const sql = `
            SELECT ts.*, u.name as created_by_name, u.email as created_by_email
            FROM transformer_specifications ts
            LEFT JOIN users u ON ts.created_by = u.id
            WHERE ts.id = ?
        `;
        
        const transformer = await queryOne(sql, [id]);
        
        if (!transformer) {
            return res.status(404).json({
                success: false,
                message: 'Transformer not found'
            });
        }
        
        // Check if user has access
        if (req.user.role !== 'admin' && transformer.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        // Parse JSON fields (handle both string and object)
        if (transformer.ct_ratios && typeof transformer.ct_ratios === 'string') {
            try {
                transformer.ct_ratios = JSON.parse(transformer.ct_ratios);
            } catch (e) {
                console.error('Error parsing ct_ratios:', e);
            }
        }
        if (transformer.burden && typeof transformer.burden === 'string') {
            try {
                transformer.burden = JSON.parse(transformer.burden);
            } catch (e) {
                console.error('Error parsing burden:', e);
            }
        }
        if (transformer.accuracy_class && typeof transformer.accuracy_class === 'string') {
            try {
                transformer.accuracy_class = JSON.parse(transformer.accuracy_class);
            } catch (e) {
                console.error('Error parsing accuracy_class:', e);
            }
        }
        
        res.json({
            success: true,
            data: transformer
        });
    } catch (error) {
        console.error('Get transformer error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transformer',
            error: error.message
        });
    }
};

// @desc    Get user transformer history
// @route   GET /api/transformer/history
// @access  Private
exports.getHistory = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const type = req.query.type;
        const offset = (page - 1) * limit;
        
        let sql, countSql, params, countParams;
        
        if (req.user.role === 'admin') {
            // Admin sees all transformers
            if (type) {
                sql = `
                    SELECT ts.*, u.name as created_by_name, u.email as created_by_email
                    FROM transformer_specifications ts
                    LEFT JOIN users u ON ts.created_by = u.id
                    WHERE ts.transformer_type = ?
                    ORDER BY ts.created_at DESC
                    LIMIT ${limit} OFFSET ${offset}
                `;
                countSql = `SELECT COUNT(*) as total FROM transformer_specifications WHERE transformer_type = ?`;
                params = [type.toUpperCase()];
                countParams = [type.toUpperCase()];
            } else {
                sql = `
                    SELECT ts.*, u.name as created_by_name, u.email as created_by_email
                    FROM transformer_specifications ts
                    LEFT JOIN users u ON ts.created_by = u.id
                    ORDER BY ts.created_at DESC
                    LIMIT ${limit} OFFSET ${offset}
                `;
                countSql = `SELECT COUNT(*) as total FROM transformer_specifications`;
                params = [];
                countParams = [];
            }
        } else {
            // User sees only their own transformers
            if (type) {
                sql = `
                    SELECT ts.*, u.name as created_by_name
                    FROM transformer_specifications ts
                    LEFT JOIN users u ON ts.created_by = u.id
                    WHERE ts.created_by = ? AND ts.transformer_type = ?
                    ORDER BY ts.created_at DESC
                    LIMIT ${limit} OFFSET ${offset}
                `;
                countSql = `SELECT COUNT(*) as total FROM transformer_specifications WHERE created_by = ? AND transformer_type = ?`;
                params = [req.user.id, type.toUpperCase()];
                countParams = [req.user.id, type.toUpperCase()];
            } else {
                sql = `
                    SELECT ts.*, u.name as created_by_name
                    FROM transformer_specifications ts
                    LEFT JOIN users u ON ts.created_by = u.id
                    WHERE ts.created_by = ?
                    ORDER BY ts.created_at DESC
                    LIMIT ${limit} OFFSET ${offset}
                `;
                countSql = `SELECT COUNT(*) as total FROM transformer_specifications WHERE created_by = ?`;
                params = [req.user.id];
                countParams = [req.user.id];
            }
        }
        
        const transformers = await query(sql, params);
        const countResult = await queryOne(countSql, countParams);
        const total = countResult?.total || 0;
        
        // Parse JSON fields for each transformer (handle both string and object)
        transformers.forEach(t => {
            if (t.ct_ratios && typeof t.ct_ratios === 'string') {
                try {
                    t.ct_ratios = JSON.parse(t.ct_ratios);
                } catch (e) {
                    console.error('Error parsing ct_ratios:', e);
                }
            }
            if (t.burden && typeof t.burden === 'string') {
                try {
                    t.burden = JSON.parse(t.burden);
                } catch (e) {
                    console.error('Error parsing burden:', e);
                }
            }
            if (t.accuracy_class && typeof t.accuracy_class === 'string') {
                try {
                    t.accuracy_class = JSON.parse(t.accuracy_class);
                } catch (e) {
                    console.error('Error parsing accuracy_class:', e);
                }
            }
        });
        
        res.json({
            success: true,
            data: {
                transformers,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching history',
            error: error.message
        });
    }
};

// @desc    Delete transformer
// @route   DELETE /api/transformer/:id
// @access  Private
exports.deleteTransformer = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Query transformer_specifications table
        const sql = `SELECT * FROM transformer_specifications WHERE id = ?`;
        const transformer = await queryOne(sql, [id]);
        
        if (!transformer) {
            return res.status(404).json({
                success: false,
                message: 'Transformer not found'
            });
        }
        
        // Check ownership or admin
        if (req.user.role !== 'admin' && transformer.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        // Delete the transformer
        const deleteSql = `DELETE FROM transformer_specifications WHERE id = ?`;
        await query(deleteSql, [id]);
        
        res.json({
            success: true,
            message: 'Transformer deleted successfully'
        });
    } catch (error) {
        console.error('Delete transformer error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting transformer',
            error: error.message
        });
    }
};

// @desc    Generate design sheet data
// @route   GET /api/transformer/:id/design-sheet
// @access  Private
exports.generateDesignSheet = async (req, res) => {
    try {
        const { id } = req.params;
        
        const transformer = await Transformer.findByIdWithPredictions(id);
        
        if (!transformer) {
            return res.status(404).json({
                success: false,
                message: 'Transformer not found'
            });
        }
        
        // Check access
        if (req.user.role !== 'admin' && transformer.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        // Get latest prediction
        const prediction = transformer.predictions && transformer.predictions.length > 0
            ? transformer.predictions[0]
            : null;
        
        // Generate design sheet data
        const designSheet = {
            title: `${transformer.type} Design Specification`,
            generated_at: new Date().toISOString(),
            transformer_info: {
                id: transformer.id,
                type: transformer.type,
                created_by: transformer.created_by_name || 'Unknown',
                created_at: transformer.created_at
            },
            input_parameters: transformer.input_parameters,
            calculated_parameters: transformer.calculated_parameters,
            predictions: prediction ? {
                phase_error: prediction.phase_error,
                ratio_error: prediction.ratio_error,
                confidence: prediction.confidence || null
            } : null,
            summary: {
                rating: `${transformer.calculated_parameters.rated_va} VA`,
                ratio: transformer.type === 'CT' 
                    ? `${transformer.calculated_parameters.current_ratio}:1`
                    : `${transformer.calculated_parameters.voltage_ratio}:1`,
                efficiency: `${transformer.calculated_parameters.efficiency_percent || 'N/A'}%`,
                total_losses: `${transformer.calculated_parameters.total_losses_w} W`
            }
        };
        
        res.json({
            success: true,
            data: designSheet
        });
    } catch (error) {
        console.error('Generate design sheet error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating design sheet',
            error: error.message
        });
    }
};

