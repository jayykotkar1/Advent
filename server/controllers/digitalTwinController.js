const { parseImageToDigitalTwin } = require('../services/digitalTwinService');
const { reconstructFromDrawing } = require('../services/gaReconstructionService');

exports.parseImage = async (req, res) => {
    try {
        const result = await parseImageToDigitalTwin(req.file);

        return res.json({
            success: true,
            is_valid: Boolean(result.is_valid ?? result.validation?.is_valid),
            mode: result.mode || result.validation?.mode || result.features?.mode || 'photo',
            confidence: Number(result.confidence ?? result.validation?.confidence ?? result.features?.confidence ?? 0),
            data: result.digital_twin,
            validation: result.validation,
            features: result.features,
            debug: result.debug || {
                mode: result.mode || result.validation?.mode || 'photo',
                type: result.digital_twin?.type || result.features?.type || 'PT',
                confidence: Number(result.confidence ?? result.validation?.confidence ?? 0),
                ocr_detected: Boolean(result.validation?.ocr_detected),
                source: 'controller:default_debug',
            },
        });
    } catch (error) {
        const statusCode = error.response?.status || error.statusCode || 500;
        const payload = error.response?.data || error.payload;

        return res.status(statusCode).json({
            success: false,
            message: payload?.error || error.message || 'Image parse failed',
            ...(payload?.validation && { validation: payload.validation }),
            ...(payload?.features && { features: payload.features }),
        });
    }
};

exports.reconstructGA = async (req, res) => {
    try {
        const result = await reconstructFromDrawing(req.file);

        return res.json({
            success: true,
            message: 'GA drawing processed successfully',
            run_id: result.run_id,
            output_dir: result.output_dir,
            report_path: result.report_path,
            data: result.report,
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'GA reconstruction failed',
        });
    }
};
