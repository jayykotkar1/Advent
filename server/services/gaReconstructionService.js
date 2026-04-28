const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const SUPPORTED_DRAWING_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'application/pdf',
]);

const MAX_DRAWING_SIZE_BYTES = 15 * 1024 * 1024;

function resolveProjectRoot() {
    return path.resolve(__dirname, '../..');
}

function getPythonCommand() {
    return process.env.PYTHON_EXECUTABLE || 'python3';
}

function ensureFileExtension(file) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext) return ext;

    if (file.mimetype === 'application/pdf') return '.pdf';
    if (file.mimetype === 'image/png') return '.png';
    if (file.mimetype === 'image/webp') return '.webp';
    return '.jpg';
}

function validateDrawingFile(file) {
    if (!file) {
        return { valid: false, message: 'Drawing file is required' };
    }

    if (!SUPPORTED_DRAWING_TYPES.has(file.mimetype)) {
        return { valid: false, message: 'Unsupported file type. Use PNG/JPG/WEBP/PDF.' };
    }

    if (!file.buffer || file.buffer.length === 0) {
        return { valid: false, message: 'Uploaded drawing is empty' };
    }

    if (file.size > MAX_DRAWING_SIZE_BYTES) {
        return { valid: false, message: 'Drawing size exceeds 15MB limit' };
    }

    return { valid: true };
}

function runCommand(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, options);
        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (chunk) => {
            stdout += chunk.toString();
        });

        child.stderr.on('data', (chunk) => {
            stderr += chunk.toString();
        });

        child.on('error', (error) => {
            reject(error);
        });

        child.on('close', (code) => {
            if (code === 0) {
                resolve({ stdout, stderr });
                return;
            }

            const err = new Error(stderr || stdout || `Command exited with code ${code}`);
            err.statusCode = 500;
            reject(err);
        });
    });
}

async function reconstructFromDrawing(file) {
    const validation = validateDrawingFile(file);
    if (!validation.valid) {
        const err = new Error(validation.message);
        err.statusCode = 400;
        throw err;
    }

    const projectRoot = resolveProjectRoot();
    const ga2cadRoot = path.join(projectRoot, 'ga2cad');
    const runId = `ga2cad_${Date.now()}`;
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ga2cad-'));
    const inputExt = ensureFileExtension(file);
    const inputPath = path.join(tempRoot, `input${inputExt}`);
    const outputDir = path.join(ga2cadRoot, 'output', runId);

    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(inputPath, file.buffer);

    const pythonCommand = getPythonCommand();
    const env = {
        ...process.env,
        PYTHONPATH: [ga2cadRoot, process.env.PYTHONPATH].filter(Boolean).join(path.delimiter),
    };

    try {
        await runCommand(
            pythonCommand,
            ['-m', 'ga2cad.pipeline', '--input', inputPath, '--output', outputDir],
            {
                cwd: ga2cadRoot,
                env,
                timeout: 180000,
            },
        );

        const reportPath = path.join(outputDir, 'pipeline_result.json');
        const reportExists = await fs.stat(reportPath).then(() => true).catch(() => false);

        if (!reportExists) {
            const err = new Error('GA2CAD pipeline finished but report file was not generated.');
            err.statusCode = 500;
            throw err;
        }

        const reportRaw = await fs.readFile(reportPath, 'utf-8');
        const report = JSON.parse(reportRaw);

        return {
            run_id: runId,
            output_dir: outputDir,
            report_path: reportPath,
            report,
        };
    } catch (error) {
        if (!error.statusCode) {
            error.statusCode = 500;
        }
        throw error;
    } finally {
        await fs.rm(tempRoot, { recursive: true, force: true }).catch(() => undefined);
    }
}

module.exports = {
    reconstructFromDrawing,
    validateDrawingFile,
};
