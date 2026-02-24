/**
 * Quotation Model
 * Handles database operations for quotations and related data
 */

const { query, queryOne, insert, pool } = require('../config/database');

/**
 * Create a new quotation with materials
 * Uses transaction to ensure data integrity
 * 
 * @param {Object} quotationData - Quotation data
 * @returns {Object} Created quotation
 */
const createQuotation = async (quotationData) => {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        const {
            quotationNumber,
            specificationId,
            customerName,
            customerEmail,
            materials,
            additionalCharges,
            totalAmount,
            createdBy,
            notes
        } = quotationData;
        
        // Calculate totals
        const materialSubtotal = materials.reduce((sum, m) => sum + m.total_price, 0);
        
        // Insert quotation
        const quotationSql = `
            INSERT INTO quotations (
                quotation_number, specification_id, customer_name, customer_email,
                material_subtotal, electricity_charges, paint_charges, labour_charges,
                overheads, margin_percent, margin_amount, total_amount, notes,
                status, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
        `;
        
        const quotationValues = [
            quotationNumber,
            specificationId,
            customerName || null,
            customerEmail || null,
            materialSubtotal,
            additionalCharges.electricityCharges || 0,
            additionalCharges.paintCharges || 0,
            additionalCharges.labourCharges || 0,
            additionalCharges.overheads || 0,
            additionalCharges.marginPercent || 0,
            additionalCharges.marginAmount || 0,
            totalAmount,
            notes || null,
            createdBy
        ];
        
        const quotationResult = await connection.execute(quotationSql, quotationValues);
        const quotationId = quotationResult[0].insertId;
        
        // Insert quotation materials
        const materialSql = `
            INSERT INTO quotation_materials (
                quotation_id, material_id, material_name, category,
                quantity, unit, unit_price, total_price
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        for (const material of materials) {
            await connection.execute(materialSql, [
                quotationId,
                material.id,
                material.material_name,
                material.category,
                material.quantity,
                material.unit,
                material.unit_price,
                material.total_price
            ]);
        }
        
        // Log history
        const historySql = `
            INSERT INTO quotation_history (quotation_id, action, changes, performed_by)
            VALUES (?, 'created', ?, ?)
        `;
        
        await connection.execute(historySql, [
            quotationId,
            JSON.stringify({ quotationNumber, totalAmount }),
            createdBy
        ]);
        
        await connection.commit();
        
        return await findById(quotationId);
        
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

/**
 * Find quotation by ID with all details
 * 
 * @param {number} id - Quotation ID
 * @returns {Object} Quotation with materials
 */
const findById = async (id) => {
    // Get quotation with all transformer specification fields
    const quotation = await queryOne(
        `SELECT q.*, 
                ts.transformer_type,
                ts.transformer_rating, 
                ts.primary_voltage, 
                ts.secondary_voltage,
                ts.frequency, 
                ts.phase, 
                ts.core_type, 
                ts.winding_type,
                ts.voltage_class_kv,
                ts.cooling_type,
                ts.installation_type,
                ts.ct_ratios,
                ts.burden,
                ts.accuracy_class,
                ts.voltage_ratio,
                ts.burden_va,
                ts.accuracy_class_pt,
                u.name as created_by_name, 
                u.email as created_by_email
         FROM quotations q
         JOIN transformer_specifications ts ON q.specification_id = ts.id
         JOIN users u ON q.created_by = u.id
         WHERE q.id = ?`,
        [id]
    );
    
    if (!quotation) {
        return null;
    }
    
    // Parse JSON fields if they are strings
    if (quotation.ct_ratios && typeof quotation.ct_ratios === 'string') {
        try {
            quotation.ct_ratios = JSON.parse(quotation.ct_ratios);
        } catch (e) {
            console.error('Error parsing ct_ratios:', e);
            quotation.ct_ratios = null;
        }
    }
    
    if (quotation.burden && typeof quotation.burden === 'string') {
        try {
            quotation.burden = JSON.parse(quotation.burden);
        } catch (e) {
            console.error('Error parsing burden:', e);
            quotation.burden = null;
        }
    }
    
    if (quotation.accuracy_class && typeof quotation.accuracy_class === 'string') {
        try {
            quotation.accuracy_class = JSON.parse(quotation.accuracy_class);
        } catch (e) {
            console.error('Error parsing accuracy_class:', e);
            quotation.accuracy_class = null;
        }
    }
    
    // Get materials
    const materials = await query(
        'SELECT * FROM quotation_materials WHERE quotation_id = ? ORDER BY id',
        [id]
    );
    
    return {
        ...quotation,
        materials
    };
};

/**
 * Find quotation by quotation number
 * 
 * @param {string} quotationNumber - Quotation number
 * @returns {Object} Quotation with materials
 */
const findByNumber = async (quotationNumber) => {
    const quotation = await queryOne(
        `SELECT q.*, 
                ts.transformer_type,
                ts.transformer_rating, 
                ts.primary_voltage, 
                ts.secondary_voltage,
                ts.frequency, 
                ts.phase, 
                ts.core_type, 
                ts.winding_type,
                ts.voltage_class_kv,
                ts.cooling_type,
                ts.installation_type,
                ts.ct_ratios,
                ts.burden,
                ts.accuracy_class,
                ts.voltage_ratio,
                ts.burden_va,
                ts.accuracy_class_pt,
                u.name as created_by_name, 
                u.email as created_by_email
         FROM quotations q
         JOIN transformer_specifications ts ON q.specification_id = ts.id
         JOIN users u ON q.created_by = u.id
         WHERE q.quotation_number = ?`,
        [quotationNumber]
    );
    
    if (!quotation) {
        return null;
    }
    
    // Parse JSON fields if they are strings
    if (quotation.ct_ratios && typeof quotation.ct_ratios === 'string') {
        try {
            quotation.ct_ratios = JSON.parse(quotation.ct_ratios);
        } catch (e) {
            console.error('Error parsing ct_ratios:', e);
            quotation.ct_ratios = null;
        }
    }
    
    if (quotation.burden && typeof quotation.burden === 'string') {
        try {
            quotation.burden = JSON.parse(quotation.burden);
        } catch (e) {
            console.error('Error parsing burden:', e);
            quotation.burden = null;
        }
    }
    
    if (quotation.accuracy_class && typeof quotation.accuracy_class === 'string') {
        try {
            quotation.accuracy_class = JSON.parse(quotation.accuracy_class);
        } catch (e) {
            console.error('Error parsing accuracy_class:', e);
            quotation.accuracy_class = null;
        }
    }
    
    const materials = await query(
        'SELECT * FROM quotation_materials WHERE quotation_id = ? ORDER BY id',
        [quotation.id]
    );
    
    return {
        ...quotation,
        materials
    };
};

/**
 * Get quotations by user with pagination
 * 
 * @param {number} userId - User ID
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Object} Quotations with pagination
 */
const findByUser = async (userId, page = 1, limit = 10) => {
    const offset = (page - 1) * limit;
    const safeLimit = parseInt(limit);
    const safeOffset = parseInt(offset);
    
    const quotations = await query(
        `SELECT q.id, q.quotation_number, q.total_amount, q.status, q.created_at, q.customer_name,
                ts.transformer_type, ts.transformer_rating, ts.primary_voltage, ts.secondary_voltage, 
                ts.phase, ts.core_type
         FROM quotations q
         JOIN transformer_specifications ts ON q.specification_id = ts.id
         WHERE q.created_by = ?
         ORDER BY q.created_at DESC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        [userId]
    );
    
    const countResult = await queryOne(
        'SELECT COUNT(*) as total FROM quotations WHERE created_by = ?',
        [userId]
    );
    
    return {
        quotations,
        pagination: {
            page,
            limit,
            total: countResult.total,
            pages: Math.ceil(countResult.total / limit)
        }
    };
};

/**
 * Get all quotations (admin) with pagination
 * 
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string} status - Filter by status
 * @returns {Object} Quotations with pagination
 */
const findAll = async (page = 1, limit = 10, status = null) => {
    const offset = (page - 1) * limit;
    const safeLimit = parseInt(limit);
    const safeOffset = parseInt(offset);
    
    let sql = `
        SELECT q.id, q.quotation_number, q.total_amount, q.status, q.created_at, q.customer_name,
               ts.transformer_type, ts.transformer_rating, ts.primary_voltage, ts.secondary_voltage, 
               ts.phase, ts.core_type,
               u.name as created_by_name
        FROM quotations q
        JOIN transformer_specifications ts ON q.specification_id = ts.id
        JOIN users u ON q.created_by = u.id
    `;
    
    const params = [];
    
    if (status) {
        sql += ' WHERE q.status = ?';
        params.push(status);
    }
    
    sql += ` ORDER BY q.created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`;
    
    const quotations = await query(sql, params);
    
    let countSql = 'SELECT COUNT(*) as total FROM quotations';
    if (status) {
        countSql += ' WHERE status = ?';
    }
    
    const countResult = await queryOne(countSql, status ? [status] : []);
    
    return {
        quotations,
        pagination: {
            page,
            limit,
            total: countResult.total,
            pages: Math.ceil(countResult.total / limit)
        }
    };
};

/**
 * Update quotation status
 * 
 * @param {number} id - Quotation ID
 * @param {string} status - New status
 * @param {number} userId - User making the change
 * @returns {Object} Updated quotation
 */
const updateStatus = async (id, status, userId) => {
    const validStatuses = ['draft', 'final', 'approved', 'rejected'];
    
    if (!validStatuses.includes(status)) {
        throw new Error('Invalid status');
    }
    
    await query(
        'UPDATE quotations SET status = ? WHERE id = ?',
        [status, id]
    );
    
    // Log history
    await query(
        'INSERT INTO quotation_history (quotation_id, action, changes, performed_by) VALUES (?, ?, ?, ?)',
        [id, 'status_changed', JSON.stringify({ status }), userId]
    );
    
    return await findById(id);
};

/**
 * Delete quotation by ID
 * 
 * @param {number} id - Quotation ID
 * @returns {boolean} Success
 */
const deleteQuotation = async (id) => {
    const result = await query('DELETE FROM quotations WHERE id = ?', [id]);
    return result.affectedRows > 0;
};

/**
 * Create transformer specification
 * Supports Power Transformer, CT, and PT with type-specific fields
 * 
 * @param {Object} specs - Transformer specifications
 * @returns {number} Created specification ID
 */
const createSpecification = async (specs) => {
    const {
        transformerType,
        // Power Transformer fields
        rating,
        primaryVoltage,
        secondaryVoltage,
        frequency,
        phase,
        coreType,
        windingType,
        // CT-specific fields
        voltageClass,
        coolingType,
        installation,
        ct_ratios,
        burden,
        accuracy_class,
        // PT-specific fields
        voltageRatio,
        burden_va,
        accuracyClass_pt
    } = specs;

    // Build dynamic SQL based on transformer type
    let sql;
    let values;

    if (transformerType === 'CT') {
        // CT specification
        sql = `
            INSERT INTO transformer_specifications (
                transformer_type, frequency, phase, core_type,
                voltage_class_kv, cooling_type, installation_type,
                ct_ratios, burden, accuracy_class
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        values = [
            'CT',
            frequency || 50,
            phase || '1',
            coreType || 'CRGO',
            voltageClass || null,
            coolingType || null,
            installation || null,
            ct_ratios ? JSON.stringify(ct_ratios) : null,
            burden ? JSON.stringify(burden) : null,
            accuracy_class ? JSON.stringify(accuracy_class) : null
        ];
    } else if (transformerType === 'PT') {
        // PT specification
        sql = `
            INSERT INTO transformer_specifications (
                transformer_type, primary_voltage, secondary_voltage,
                frequency, phase, core_type, cooling_type,
                voltage_ratio, burden_va, accuracy_class_pt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        values = [
            'PT',
            primaryVoltage || null,
            secondaryVoltage || null,
            frequency || 50,
            phase || '3',
            coreType || 'CRGO',
            coolingType || null,
            voltageRatio || null,
            burden_va || null,
            accuracyClass_pt || null
        ];
    } else {
        // Power Transformer (default)
        sql = `
            INSERT INTO transformer_specifications (
                transformer_type, transformer_rating, primary_voltage, secondary_voltage,
                frequency, phase, core_type, winding_type
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        values = [
            'POWER',
            rating || null,
            primaryVoltage || null,
            secondaryVoltage || null,
            frequency || 50,
            phase || '3',
            coreType || 'CRGO',
            windingType || null
        ];
    }

    return await insert(sql, values);
};

/**
 * Get quotation history
 * 
 * @param {number} quotationId - Quotation ID
 * @returns {Array} History entries
 */
const getHistory = async (quotationId) => {
    return await query(
        `SELECT qh.*, u.name as performed_by_name
         FROM quotation_history qh
         LEFT JOIN users u ON qh.performed_by = u.id
         WHERE qh.quotation_id = ?
         ORDER BY qh.created_at DESC`,
        [quotationId]
    );
};

/**
 * Get quotation statistics
 * 
 * @param {number} userId - Optional user ID for user-specific stats
 * @returns {Object} Statistics
 */
const getStats = async (userId = null) => {
    let sql = `
        SELECT 
            COUNT(*) as total_quotations,
            SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
            SUM(CASE WHEN status = 'final' THEN 1 ELSE 0 END) as final_count,
            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
            SUM(total_amount) as total_value
        FROM quotations
    `;
    
    const params = [];
    
    if (userId) {
        sql += ' WHERE created_by = ?';
        params.push(userId);
    }
    
    const stats = await queryOne(sql, params);
    
    return {
        total_quotations: stats.total_quotations || 0,
        draft_count: stats.draft_count || 0,
        final_count: stats.final_count || 0,
        approved_count: stats.approved_count || 0,
        rejected_count: stats.rejected_count || 0,
        total_value: parseFloat(stats.total_value) || 0
    };
};

module.exports = {
    createQuotation,
    findById,
    findByNumber,
    findByUser,
    findAll,
    updateStatus,
    deleteQuotation,
    createSpecification,
    getHistory,
    getStats
};

