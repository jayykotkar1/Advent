const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { errorHandler } = require('./middlewares/error.middleware');
const extractRoutes = require('./routes/extract.routes');

const app = express();

/* ------------------------------------------------------------------ */
/*  Core Middleware                                                     */
/* ------------------------------------------------------------------ */
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

/* ------------------------------------------------------------------ */
/*  Health Check                                                       */
/* ------------------------------------------------------------------ */
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Advent Engineer API is running',
    timestamp: new Date().toISOString(),
  });
});

/* ------------------------------------------------------------------ */
/*  Routes                                                             */
/* ------------------------------------------------------------------ */
app.use('/api/extract', extractRoutes);

/* ------------------------------------------------------------------ */
/*  404 Handler                                                        */
/* ------------------------------------------------------------------ */
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

/* ------------------------------------------------------------------ */
/*  Global Error Handler (must be last)                                */
/* ------------------------------------------------------------------ */
app.use(errorHandler);

module.exports = app;
