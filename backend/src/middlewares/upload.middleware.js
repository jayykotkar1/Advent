const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const ApiError = require('../utils/api-error');

/* ------------------------------------------------------------------ */
/*  Ensure upload directory exists                                     */
/* ------------------------------------------------------------------ */
if (!fs.existsSync(config.upload.dir)) {
  fs.mkdirSync(config.upload.dir, { recursive: true });
}

/* ------------------------------------------------------------------ */
/*  Storage configuration                                              */
/* ------------------------------------------------------------------ */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.upload.dir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `drawing-${uniqueSuffix}${ext}`);
  },
});

/* ------------------------------------------------------------------ */
/*  File filter — allow only supported image / PDF types               */
/* ------------------------------------------------------------------ */
const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isMimeAllowed = config.upload.allowedMimeTypes.includes(file.mimetype);
  const isExtAllowed = config.upload.allowedExtensions.includes(ext);

  if (isMimeAllowed && isExtAllowed) {
    return cb(null, true);
  }

  return cb(
    ApiError.badRequest(
      `Unsupported file type "${ext}". Allowed: ${config.upload.allowedExtensions.join(', ')}`,
    ),
    false,
  );
};

/* ------------------------------------------------------------------ */
/*  Multer instance                                                    */
/* ------------------------------------------------------------------ */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSizeMB * 1024 * 1024,
  },
});

/**
 * Middleware that accepts a single file under the field name "drawing".
 * Attaches file info to req.file on success.
 */
const uploadDrawing = (req, res, next) => {
  const singleUpload = upload.single('drawing');

  singleUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          ApiError.badRequest(`File too large. Max size: ${config.upload.maxFileSizeMB}MB`),
        );
      }
      return next(ApiError.badRequest(err.message));
    }

    if (err) {
      return next(err);
    }

    if (!req.file) {
      return next(ApiError.badRequest('No file uploaded. Please attach a file under the "drawing" field.'));
    }

    return next();
  });
};

module.exports = { uploadDrawing };
