const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const config = require('../config');
const ApiError = require('../utils/api-error');

/**
 * Forwards the uploaded drawing to the Python OCR microservice
 * and returns the structured extraction result.
 *
 * @param {string} filePath - Absolute path to the uploaded file on disk
 * @param {string} originalName - Original filename from the client
 * @returns {Promise<object>} Structured JSON extraction
 */
const extractFromDrawing = async (filePath, originalName) => {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), originalName);

  try {
    const response = await axios.post(`${config.ocrServiceUrl}/process`, form, {
      headers: {
        ...form.getHeaders(),
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 600_000, // 10 min — VLM model loading + inference can be slow on CPU
    });

    return response.data;
  } catch (error) {
    /* Python service is unreachable */
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      throw ApiError.serviceUnavailable(
        'OCR microservice is not running. Please start the Python service on port 8000.',
      );
    }

    /* Python service returned an error */
    if (error.response) {
      const detail = error.response.data?.error || error.response.statusText;
      throw ApiError.unprocessable(`OCR service error: ${detail}`);
    }

    /* Network / timeout errors */
    throw ApiError.internal(`OCR service communication failed: ${error.message}`);
  }
};

module.exports = { extractFromDrawing };
