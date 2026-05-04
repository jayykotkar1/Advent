const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const config = require('../config');
const ApiError = require('../utils/api-error');

/**
 * Forwards the uploaded drawing to the Python OCR microservice
 * and returns the structured CAD JSON for client-side 3D rendering.
 *
 * @param {string} filePath - Absolute path to the uploaded file on disk
 * @param {string} originalName - Original filename from the client
 * @returns {Promise<object>} CAD-enriched JSON
 */
const extractFromDrawing = async (filePath, originalName) => {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), originalName);

  try {
    const response = await axios.post(`${config.ocrServiceUrl}/process`, form, {
      headers: { ...form.getHeaders() },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 600_000,
    });

    return response.data;
  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      throw ApiError.serviceUnavailable(
        'OCR microservice is not running. Please start the Python service on port 8000.',
      );
    }

    if (error.response) {
      const detail = error.response.data?.error || error.response.statusText;
      throw ApiError.unprocessable(`OCR service error: ${detail}`);
    }

    throw ApiError.internal(`OCR service communication failed: ${error.message}`);
  }
};

module.exports = { extractFromDrawing };
