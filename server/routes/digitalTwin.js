const express = require('express');
const multer = require('multer');

const { verifyToken } = require('../middleware/auth');
const digitalTwinController = require('../controllers/digitalTwinController');

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
    },
});

router.post('/parse-image', verifyToken, upload.single('image'), digitalTwinController.parseImage);
router.post('/reconstruct-ga', verifyToken, upload.single('drawing'), digitalTwinController.reconstructGA);

module.exports = router;
