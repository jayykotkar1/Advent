const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const { verifyToken } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5002';

router.post('/', verifyToken, upload.single('drawing'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No drawing file provided' });
  try {
    const form = new FormData();
    form.append('image', req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });
    form.append('ocr_text', req.body.ocr_text || '');
    const mlRes = await axios.post(`${ML_SERVICE_URL}/auto-classify`, form, { headers: form.getHeaders(), timeout: 30000 });
    const detectedType = mlRes.data?.detected_type || mlRes.data?.classification?.type || 'UNKNOWN';
    const confidence = mlRes.data?.confidence ?? mlRes.data?.classification?.confidence ?? 0;

    res.json({
      success: true,
      detected_type: detectedType,
      confidence,
      reason: mlRes.data?.reason,
      scores: mlRes.data?.scores,
      debug: mlRes.data?.debug,
      warnings: mlRes.data?.warnings || mlRes.data?.classification?.warnings || [],
      classification: {
        type: detectedType,
        fill_type: detectedType,
        confidence,
        scores: mlRes.data?.scores,
        debug: mlRes.data?.debug,
        warnings: mlRes.data?.warnings || mlRes.data?.classification?.warnings || [],
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
