/**
 * User Model
 * Handles all user-related database operations
 */

const { query, queryOne, insert } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = {
    // Create a new user
    create: async (userData) => {
        const { name, email, password, role = 'user' } = userData;
        
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const sql = `
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, ?)
        `;
        
        const userId = await insert(sql, [name, email, hashedPassword, role]);
        return userId;
    },
    
    // Find user by email
    findByEmail: async (email) => {
        const sql = `SELECT * FROM users WHERE email = ?`;
        return await queryOne(sql, [email]);
    },
    
    // Find user by ID
    findById: async (id) => {
        const sql = `SELECT id, name, email, role, created_at FROM users WHERE id = ?`;
        return await queryOne(sql, [id]);
    },
    
    // Get all users (admin only)
    findAll: async () => {
        const sql = `
            SELECT id, name, email, role, created_at 
            FROM users 
            ORDER BY created_at DESC
        `;
        return await query(sql);
    },
    
    // Update user
    update: async (id, updateData) => {
        const allowedFields = ['name', 'email'];
        const updates = [];
        const values = [];
        
        for (const field of allowedFields) {
            if (updateData[field] !== undefined) {
                updates.push(`${field} = ?`);
                values.push(updateData[field]);
            }
        }
        
        if (updates.length === 0) return false;
        
        values.push(id);
        const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
        
        await query(sql, values);
        return true;
    },
    
    // Update password
    updatePassword: async (id, newPassword) => {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        
        const sql = `UPDATE users SET password = ? WHERE id = ?`;
        await query(sql, [hashedPassword, id]);
        return true;
    },
    
    // Delete user
    delete: async (id) => {
        const sql = `DELETE FROM users WHERE id = ?`;
        await query(sql, [id]);
        return true;
    },
    
    // Compare password
    comparePassword: async (password, hashedPassword) => {
        return await bcrypt.compare(password, hashedPassword);
    },
    
    // Count users
    count: async () => {
        const sql = `SELECT COUNT(*) as count FROM users`;
        const result = await queryOne(sql);
        return result.count;
    }
};

module.exports = User;

