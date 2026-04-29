const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  ocrServiceUrl: process.env.OCR_SERVICE_URL || 'http://localhost:8000',
  upload: {
    maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 50,
    dir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/tiff',
      'image/bmp',
      'application/pdf',
    ],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.tiff', '.tif', '.bmp', '.pdf'],
  },
};

module.exports = config;
