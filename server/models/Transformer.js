/**
 * Transformer Model
 * Handles all transformer-related database operations
 */

const { query, queryOne, insert } = require('../config/database');

const Transformer = {
    // Create a new transformer record
    create: async (data) => {
        const { type, input_parameters, calculated_parameters, created_by } = data;
        
        const sql = `
            INSERT INTO transformers (type, input_parameters, calculated_parameters, created_by)
            VALUES (?, ?, ?, ?)
        `;
        
        const transformerId = await insert(sql, [
            type,
            JSON.stringify(input_parameters),
            JSON.stringify(calculated_parameters),
            created_by
        ]);
        return transformerId;
    },
    
    // Find transformer by ID
    findById: async (id) => {
        const sql = `
            SELECT t.*, u.name as created_by_name, u.email as created_by_email
            FROM transformers t
            LEFT JOIN users u ON t.created_by = u.id
            WHERE t.id = ?
        `;
        return await queryOne(sql, [id]);
    },
    
    // Find transformer with predictions
    findByIdWithPredictions: async (id) => {
    const transformer = await Transformer.findById(id);

    if (!transformer) return null;

    const predictionsSql = `SELECT * FROM predictions WHERE transformer_id = ?`;
    const predictions = await query(predictionsSql, [Number(id)]);

    return {
        ...transformer,

        // ✅ SAFE JSON handling
        input_parameters:
            typeof transformer.input_parameters === 'string'
                ? JSON.parse(transformer.input_parameters)
                : transformer.input_parameters,

        calculated_parameters:
            typeof transformer.calculated_parameters === 'string'
                ? JSON.parse(transformer.calculated_parameters)
                : transformer.calculated_parameters,

        predictions
    };
},
    
    // Get transformers by user
    findByUser: async (userId, page = 1, limit = 10) => {
        const offset = (page - 1) * limit;
        
        const sql = `
            SELECT t.*, u.name as created_by_name
            FROM transformers t
            LEFT JOIN users u ON t.created_by = u.id
            WHERE t.created_by = ?
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        return query(sql, [
        Number(userId),
        Number(limit),
        Number(offset)
    ]);
    },
    
    // Get all transformers (admin)
    findAll: async (page = 1, limit = 10) => {
        const offset = (page - 1) * limit;
        
        const sql = `
            SELECT t.*, u.name as created_by_name, u.email as created_by_email
            FROM transformers t
            LEFT JOIN users u ON t.created_by = u.id
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        return await query(sql, [limit, offset]);
    },
    
    // Get transformers by type
    findByType: async (type, page = 1, limit = 10) => {
        const offset = (page - 1) * limit;
        
        const sql = `
            SELECT t.*, u.name as created_by_name
            FROM transformers t
            LEFT JOIN users u ON t.created_by = u.id
            WHERE t.type = ?
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        return await query(sql, [type, limit, offset]);
    },
    
    // Check if similar transformer exists (for caching)
    findSimilar: async (type, input_parameters) => {
        const paramsStr = JSON.stringify(input_parameters);
        
        // Simple exact match check - can be improved with fuzzy matching
        const sql = `
            SELECT * FROM transformers
            WHERE type = ? AND input_parameters = ?
        `;
        
        const result = await queryOne(sql, [type, paramsStr]);
        
        if (result) {
            return {
                ...result,
                input_parameters: JSON.parse(result.input_parameters),
                calculated_parameters: JSON.parse(result.calculated_parameters)
            };
        }
        
        return null;
    },
    
    // Update transformer
    update: async (id, updateData) => {
        const allowedFields = ['input_parameters', 'calculated_parameters'];
        const updates = [];
        const values = [];
        
        for (const field of allowedFields) {
            if (updateData[field] !== undefined) {
                updates.push(`${field} = ?`);
                values.push(typeof updateData[field] === 'object' 
                    ? JSON.stringify(updateData[field]) 
                    : updateData[field]);
            }
        }
        
        if (updates.length === 0) return false;
        
        values.push(id);
        const sql = `UPDATE transformers SET ${updates.join(', ')} WHERE id = ?`;
        
        await query(sql, values);
        return true;
    },
    
    // Delete transformer
    delete: async (id) => {
        // Delete associated predictions first
        await query(`DELETE FROM predictions WHERE transformer_id = ?`, [id]);
        
        // Delete transformer
        const sql = `DELETE FROM transformers WHERE id = ?`;
        await query(sql, [id]);
        return true;
    },
    
    // Count transformers
    count: async (type = null) => {
        if (type) {
            const sql = `SELECT COUNT(*) as count FROM transformers WHERE type = ?`;
            const result = await queryOne(sql, [type]);
            return result.count;
        }
        const sql = `SELECT COUNT(*) as count FROM transformers`;
        const result = await queryOne(sql);
        return result.count;
    },
    
    // Get statistics
    getStats: async () => {
        const sql = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN type = 'CT' THEN 1 ELSE 0 END) as ct_count,
                SUM(CASE WHEN type = 'PT' THEN 1 ELSE 0 END) as pt_count,
                COUNT(DISTINCT created_by) as unique_users
            FROM transformers
        `;
        return await queryOne(sql);
    }
};

// Prediction model methods
const Prediction = {
    create: async (data) => {
        const { transformer_id, phase_error, ratio_error } = data;
        
        const sql = `
            INSERT INTO predictions (transformer_id, phase_error, ratio_error)
            VALUES (?, ?, ?)
        `;
        
        const predictionId = await insert(sql, [transformer_id, phase_error, ratio_error]);
        return predictionId;
    },
    
    findByTransformerId: async (transformer_id) => {
        const sql = `SELECT * FROM predictions WHERE transformer_id = ? ORDER BY created_at DESC`;
        return await query(sql, [transformer_id]);
    },
    
    getLatestByTransformerId: async (transformer_id) => {
        const sql = `
            SELECT * FROM predictions 
            WHERE transformer_id = ? 
            ORDER BY created_at DESC 
            LIMIT 1
        `;
        return await queryOne(sql, [transformer_id]);
    }
};

// Formula model methods
const Formula = {
    findByType: async (transformer_type) => {
        const sql = `SELECT * FROM formulas WHERE transformer_type = ?`;
        return await query(sql, [transformer_type]);
    },
    
    findAll: async () => {
        const sql = `SELECT * FROM formulas ORDER BY transformer_type, id`;
        return await query(sql);
    },
    
    update: async (id, formulaData) => {
        const { formula_expression, description } = formulaData;
        const sql = `UPDATE formulas SET formula_expression = ?, description = ? WHERE id = ?`;
        await query(sql, [formula_expression, description, id]);
        return true;
    }
};

module.exports = { Transformer, Prediction, Formula };

