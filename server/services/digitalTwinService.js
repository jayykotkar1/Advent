const axios = require('axios');
const FormData = require('form-data');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5002';
const SUPPORTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const DEFAULT_VALIDATION = {
    is_valid: false,
    confidence: 0.25,
    mode: 'photo',
    ocr_detected: false,
    decision_reason: 'fallback_response',
};

function normalizeType(rawType) {
    const value = String(rawType || '').toUpperCase();
    if (value === 'CT' || value === 'PT' || value === 'POWER') {
        return value;
    }
    return 'PT';
}

function validateImageFile(file) {
    if (!file) {
        return { valid: false, message: 'Image file is required' };
    }

    if (!SUPPORTED_IMAGE_TYPES.has(file.mimetype)) {
        return { valid: false, message: 'Unsupported image type. Use PNG/JPG/WEBP.' };
    }

    if (!file.buffer || file.buffer.length === 0) {
        return { valid: false, message: 'Uploaded image is empty' };
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return { valid: false, message: 'Image size exceeds 10MB limit' };
    }

    return { valid: true };
}

function buildFallbackResult(reason = 'ml_service_unavailable') {
    const features = {
        type: 'PT',
        mode: 'photo',
        shape: 'cylindrical',
        orientation: 'vertical',
        bushings: 2,
        height_ratio: 1.7,
        width_ratio: 0.7,
        confidence: 0.35,
        relative_dimensions: {
            bbox_width_ratio: 0.42,
            bbox_height_ratio: 0.74,
            footprint_ratio: 0.31,
        },
    };

    return {
        validation: {
            ...DEFAULT_VALIDATION,
            accepted_for_pipeline: true,
            low_confidence: true,
            decision_reason: reason,
        },
        features,
        digital_twin: buildParametricSpec(features),
        warning: 'Low confidence detection. Please confirm transformer type.',
        debug: {
            mode: 'photo',
            type: features.type,
            confidence: 0.35,
            ocr_detected: false,
            source: `backend_fallback:${reason}`,
        },
    };
}

function buildParametricSpec(features) {
    const normalizedType = normalizeType(features.type);
    const normalizedHeightRatio = clamp(Number(features.height_ratio) || 1.5, 0.6, 3.8);
    const bushingCount = clamp(Number(features.bushings) || 1, 1, 8);
    const isCT = normalizedType === 'CT';
    const isPT = normalizedType === 'PT';

    const tankHeight = isCT
        ? clamp(2.1 * normalizedHeightRatio, 1.8, 5.8)
        : clamp(1.7 * normalizedHeightRatio, 1.2, 5.0);
    const tankWidth = isCT
        ? clamp((features.width_ratio || 0.75) * 1.25, 0.9, 2.4)
        : clamp((features.width_ratio || 0.9) * 1.5, 1.0, 3.2);

    return {
        type: normalizedType,
        mode: features.mode || 'photo',
        shape: isPT ? 'cylindrical' : (features.shape || 'box'),
        orientation: isCT ? 'vertical' : (features.orientation || 'vertical'),
        bushings: bushingCount,
        height_ratio: normalizedHeightRatio,
        confidence: Number(features.confidence) || 0,
        relative_dimensions: features.relative_dimensions || {},
        render_params: {
            tankHeight,
            tankWidth,
            tankDepth: isPT ? 1.15 : 1.45,
            topBushingSpacing: clamp(0.28 + bushingCount * 0.05, 0.25, 0.75),
            baseThickness: isCT ? 0.28 : 0.22,
        },
    };
}

async function parseImageToDigitalTwin(file) {
    const validation = validateImageFile(file);
    if (!validation.valid) {
        const err = new Error(validation.message);
        err.statusCode = 400;
        throw err;
    }

    const formData = new FormData();
    formData.append('image', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
    });

    try {
        const response = await axios.post(`${ML_SERVICE_URL}/parse-image`, formData, {
            headers: formData.getHeaders(),
            maxBodyLength: Infinity,
            timeout: 60000,
        });

        const payload = response.data || {};
        const validationPayload = payload.validation || {};
        const validation = {
            ...DEFAULT_VALIDATION,
            ...validationPayload,
        };
        const features = payload.data || payload.features || buildFallbackResult().features;
        const debugSource = payload?.debug?.source
            || (validation.fallback_used ? 'ml_parse:validation_fallback' : 'ml_parse:success');

        return {
            is_valid: Boolean(payload.is_valid ?? validation.is_valid),
            mode: payload.mode || validation.mode || features.mode || 'photo',
            confidence: Number(payload.confidence ?? validation.confidence ?? features.confidence ?? 0),
            validation,
            features,
            digital_twin: buildParametricSpec(features),
            debug: {
                mode: payload.mode || validation.mode || features.mode || 'photo',
                type: normalizeType(features.type),
                confidence: Number(payload.confidence ?? validation.confidence ?? features.confidence ?? 0),
                ocr_detected: Boolean(validation.ocr_detected),
                decision_reason: validation.decision_reason,
                source: debugSource,
                ...(payload.debug || {}),
            },
        };
    } catch (error) {
        const status = error.response?.status;
        const payload = error.response?.data || {};

        if (status === 400 && payload?.error) {
            const err = new Error(payload.error);
            err.statusCode = 400;
            throw err;
        }

        return buildFallbackResult('ml_service_error_fallback');
    }
}

module.exports = {
    parseImageToDigitalTwin,
    validateImageFile,
};
