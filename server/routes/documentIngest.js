const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const { verifyToken } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
const DOC_SERVICE_URL = process.env.DOC_SERVICE_URL || 'http://localhost:5003';

router.post('/ingest', verifyToken, upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No document provided' });
  try {
    const form = new FormData();
    form.append('file', req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });
    const docRes = await axios.post(`${DOC_SERVICE_URL}/ingest`, form, { headers: form.getHeaders(), timeout: 120000 });
    res.json({ success: true, ...docRes.data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/extract-spec', verifyToken, async (req, res) => {
  const { raw_text, tables } = req.body;
  if (!raw_text) return res.status(400).json({ success: false, message: 'raw_text required' });
  try {
    const docRes = await axios.post(`${DOC_SERVICE_URL}/extract-spec`, { raw_text, tables }, { timeout: 30000 });
    res.json({ success: true, spec: docRes.data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// End-to-end: PDF upload → OCR → spec extraction → 3D model generation
router.post('/ingest-and-build', verifyToken, upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No document provided' });
  try {
    const form = new FormData();
    form.append('file', req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });
    const docRes = await axios.post(`${DOC_SERVICE_URL}/ingest-and-build`, form, {
      headers: form.getHeaders(),
      timeout: 180000,
    });
    res.json(docRes.data);
  } catch (err) {
    const details = err.response?.data || {};
    res.status(500).json({ success: false, message: err.message, details });
  }
});

module.exports = router;

