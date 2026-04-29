const fs = require('fs');
const { extractFromDrawing } = require('../services/ocr.service');
const ApiResponse = require('../utils/api-response');

/**
 * POST /api/extract
 *
 * Accepts an engineering drawing image/PDF and returns structured
 * extraction data via the OCR microservice pipeline.
 */
const extractDrawingData = async (req, res, next) => {
  try {
    const { file } = req;

    console.log(`[EXTRACT] Processing: ${file.originalname} (${(file.size / 1024).toFixed(1)} KB)`);

    /* Forward to Python OCR microservice */
    const extractionResult = await extractFromDrawing(file.path, file.originalname);

    /* Clean up uploaded file after processing */
    fs.unlink(file.path, (err) => {
      if (err) console.warn(`[CLEANUP] Failed to delete temp file: ${file.path}`, err.message);
    });

    return ApiResponse.ok(res, 'Drawing data extracted successfully', extractionResult);
  } catch (error) {
    /* Attempt cleanup even on failure */
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
    return next(error);
  }
};

module.exports = { extractDrawingData };
