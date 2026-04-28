/**
 * Main Express Server
 * Instrument Transformer Application Backend
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

// Import routes
const authRoutes = require('./routes/auth');
const transformerRoutes = require('./routes/transformers');
const adminRoutes = require('./routes/admin');
const quotationRoutes = require('./routes/quotations');
const digitalTwinRoutes = require('./routes/digitalTwin');
const autoClassifyRoutes = require('./routes/autoClassify');
const documentRoutes = require('./routes/documentIngest');

// Import database
const { testConnection } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/dist')));
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/transformer', transformerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api', digitalTwinRoutes);
app.use('/api/transformer/auto-classify', autoClassifyRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/doc', createProxyMiddleware({
    target: process.env.DOC_SERVICE_URL || 'http://localhost:5003',
    changeOrigin: true,
    pathRewrite: { '^/api/doc': '' }
}));
app.use('/api/cad', createProxyMiddleware({
    target: process.env.CAD_SERVICE_URL || 'http://localhost:5004',
    changeOrigin: true,
    pathRewrite: { '^/api/cad': '' }
}));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// API documentation endpoint
app.get('/api', (req, res) => {
    res.json({
        name: 'Instrument Transformer API',
        version: '1.0.0',
        endpoints: {
            auth: {
                'POST /api/auth/register': 'Register a new user',
                'POST /api/auth/login': 'Login user',
                'GET /api/auth/me': 'Get current user profile',
                'PUT /api/auth/profile': 'Update user profile',
                'PUT /api/auth/password': 'Change password'
            },
            transformer: {
                'POST /api/transformer/calculate': 'Calculate transformer parameters',
                'GET /api/transformer/history': 'Get user transformer history',
                'GET /api/transformer/:id': 'Get transformer by ID',
                'DELETE /api/transformer/:id': 'Delete transformer',
                'GET /api/transformer/:id/design-sheet': 'Generate design sheet'
            },
            digital_twin: {
                'POST /api/parse-image': 'Parse image into digital twin features',
                'POST /api/reconstruct-ga': 'Convert uploaded GA drawing to 3D CAD outputs'
            },
            admin: {
                'GET /api/admin/stats': 'Get system statistics',
                'GET /api/admin/users': 'Get all users',
                'PUT /api/admin/users/:id/role': 'Update user role',
                'DELETE /api/admin/users/:id': 'Delete user',
                'GET /api/admin/transformers': 'Get all transformers',
                'GET /api/admin/formulas': 'Get all formulas',
                'PUT /api/admin/formulas/:id': 'Update formula'
            }
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Start server
const startServer = async () => {
    try {
        // Test database connection
        const dbConnected = await testConnection();

        if (!dbConnected) {
            console.warn('⚠️  Database connection failed. Server will start but database features may not work.');
        }

        app.listen(PORT, () => {
            console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 Instrument Transformer Server Started                ║
║                                                            ║
║   Server:    http://localhost:${PORT}                       ║
║   API:       http://localhost:${PORT}/api                   ║
║   Health:    http://localhost:${PORT}/api/health            ║
║                                                            ║
║   Environment: ${process.env.NODE_ENV || 'development'}                            ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
            `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();

module.exports = app;

