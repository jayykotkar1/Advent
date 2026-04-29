const express = require('express');
const { uploadDrawing } = require('../middlewares/upload.middleware');
const { extractDrawingData } = require('../controllers/extract.controller');

const router = express.Router();

/**
 * POST /api/extract
 *
 * Upload an engineering drawing and receive structured extraction data.
 *
 * Form field: "drawing" (single file)
 * Supported types: JPEG, PNG, TIFF, BMP, PDF
 */
router.post('/', uploadDrawing, extractDrawingData);

module.exports = router;
