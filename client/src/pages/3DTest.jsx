import React, { useState, useRef } from 'react';
import TransformerModel from '../components/TransformerModel';
import GeneratedModelViewer from '../components/GeneratedModelViewer';
import { transformerAPI } from '../services/api';

const ThreeDModels = () => {
    const [selectedModel, setSelectedModel] = useState('POWER');
    const [powerRating, setPowerRating] = useState(100);
    const [primaryVoltage, setPrimaryVoltage] = useState(11000);
    const [secondaryVoltage, setSecondaryVoltage] = useState(415);
    const [ctPrimaryCurrent, setCtPrimaryCurrent] = useState(600);
    const [ctSecondaryCurrent, setCtSecondaryCurrent] = useState(5);
    const [coolingType, setCoolingType] = useState('oil');
    const [viewMode, setViewMode] = useState('3D'); // '3D' or 'IMAGE'

    // Advanced features
    const [lightingMode, setLightingMode] = useState('sunset');
    const [showParticles, setShowParticles] = useState(true);
    const [explosionView, setExplosionView] = useState(false);
    const [wireframeMode, setWireframeMode] = useState(false);
    const [cameraView, setCameraView] = useState('default');
    const [modelColor, setModelColor] = useState('#fbbf24');

    // New advanced features
    const [materialType, setMaterialType] = useState('metallic');
    const [animationSpeed, setAnimationSpeed] = useState(1);
    const [showGrid, setShowGrid] = useState(false);
    const [showAxes, setShowAxes] = useState(false);
    const [xrayMode, setXrayMode] = useState(false);
    const [backgroundPattern, setBackgroundPattern] = useState('gradient');
    const [showMeasurements, setShowMeasurements] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);
    const [compareMode, setCompareMode] = useState(false);
    const [savedPresets, setSavedPresets] = useState([]);

    // Image-to-3D feature states
    const [uploadedImage, setUploadedImage] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [detectedTwin, setDetectedTwin] = useState(null);
    const [validationResult, setValidationResult] = useState(null);
    const [parseTrace, setParseTrace] = useState(null);
    const [imageParseError, setImageParseError] = useState('');
    const [manualType, setManualType] = useState('PT');
    const [detectionConfirmed, setDetectionConfirmed] = useState(false);
    const [generatedModelUrl, setGeneratedModelUrl] = useState('');
    const [isGenerating3D, setIsGenerating3D] = useState(false);
    const [generate3DError, setGenerate3DError] = useState('');
    const fileInputRef = useRef(null);
    const token = localStorage.getItem('token');

    const getDimensionsForType = (t) => {
        switch (t) {
            case 'CT':
                return {
                    primary_current: ctPrimaryCurrent,
                    secondary_current: ctSecondaryCurrent,
                };
            case 'PT':
                return {
                    primary_voltage: primaryVoltage,
                    secondary_voltage: secondaryVoltage,
                };
            default:
                return {
                    rating: powerRating,
                    primary_voltage: primaryVoltage,
                    secondary_voltage: secondaryVoltage,
                };
        }
    };

    const getDimensions = () => getDimensionsForType(selectedModel);

    const requestCadGlbUrl = async (transformer_type, dimensions) => {
        const res = await fetch('/api/cad/build-model', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
                transformer_type,
                dimensions,
            }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.glb_url) {
            const msg = data?.error || data?.message || `CAD build failed (${res.status})`;
            throw new Error(msg);
        }
        return `/api/cad${data.glb_url}`;
    };

    const buildAndLoad3DModel = async (specs, dimensions) => {
        const t = specs?.type || selectedModel;
        const dims = dimensions || getDimensionsForType(t);
        const url = await requestCadGlbUrl(t, dims);
        setGeneratedModelUrl(url);
        setGenerate3DError('');
    };

    const typeLabelMap = {
        CT: 'Current Transformer',
        PT: 'Potential Transformer',
        POWER: 'Power Transformer'
    };

    const buildLocalFallbackTwin = (typeOverride = 'PT') => {
        const normalizedType = ['CT', 'PT', 'POWER'].includes(typeOverride) ? typeOverride : 'PT';
        return {
            type: normalizedType,
            mode: 'photo',
            shape: normalizedType === 'PT' ? 'cylindrical' : 'box',
            orientation: 'vertical',
            bushings: normalizedType === 'CT' ? 3 : 2,
            height_ratio: normalizedType === 'CT' ? 2.1 : 1.6,
            confidence: 0.35,
            render_params: {
                tankHeight: normalizedType === 'CT' ? 3.8 : 2.4,
                tankWidth: normalizedType === 'CT' ? 1.1 : 1.4,
                tankDepth: normalizedType === 'PT' ? 1.15 : 1.4,
                topBushingSpacing: 0.38,
                baseThickness: normalizedType === 'CT' ? 0.28 : 0.22
            }
        };
    };

    const applyDetectedType = (typeOverride = null) => {
        if (!detectedTwin) {
            return;
        }

        const nextType = (typeOverride || detectedTwin.type || 'PT').toUpperCase();
        setSelectedModel(nextType);
        setDetectedTwin((prev) => ({ ...prev, type: nextType }));
        setDetectionConfirmed(true);
        setViewMode('3D');
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) {
            return;
        }

        if (!file.type.startsWith('image/')) {
            setImageParseError('Please upload a valid image file.');
            return;
        }

        setImageParseError('');
        setDetectedTwin(null);
        setValidationResult(null);
        setParseTrace(null);
        setDetectionConfirmed(false);
        setManualType('PT');
        setGeneratedModelUrl('');
        setGenerate3DError('');
        setIsAnalyzing(true);
        setUploadedImage(URL.createObjectURL(file));

        setIsGenerating3D(true);

        try {
            const formData = new FormData();
            formData.append('image', file);

            const response = await transformerAPI.parseImage(formData);
            const payload = response?.data || {};
            const parsedTwin = response?.data?.data;
            const validation = response?.data?.validation;
            const isValid = response?.data?.is_valid;
            const lowConfidence = (validation?.confidence || 0) < 0.45 || (parsedTwin?.confidence || 0) < 0.5;
            const source = payload?.debug?.source || 'frontend:unknown_success_path';

            const resolvedTwin = parsedTwin || buildLocalFallbackTwin('PT');
            const rawType = (resolvedTwin?.type || 'PT').toString().toUpperCase();
            const nextType = ['CT', 'PT', 'POWER'].includes(rawType) ? rawType : 'PT';

            setDetectedTwin({ ...resolvedTwin, type: nextType });
            setValidationResult(validation);
            setParseTrace({
                source,
                endpoint: '/api/parse-image',
                transport: 'success',
                status: 200,
            });
            setManualType(nextType);
            setSelectedModel(nextType);
            setDetectionConfirmed(!lowConfidence);
            setViewMode('3D');
            if (!isValid || lowConfidence) {
                setImageParseError('Low confidence detection - please confirm and continue.');
            }

            try {
                const url = await requestCadGlbUrl(nextType, getDimensionsForType(nextType));
                setGeneratedModelUrl(url);
                setGenerate3DError('');
            } catch (cadErr) {
                setGenerate3DError(
                    cadErr?.message ||
                        'Parametric CAD GLB failed. Start cad-service (port 5004) or check /api/cad proxy.',
                );
            }
        } catch (error) {
            const payload = error?.response?.data || {};
            const fallbackTwin = payload?.data || buildLocalFallbackTwin(manualType || 'PT');
            const backendReason = payload?.validation?.decision_reason || payload?.debug?.decision_reason || payload?.message || payload?.error;
            const source = payload?.debug?.source || 'frontend:fallback';
            const status = error?.response?.status || 0;

            setDetectedTwin(fallbackTwin);
            setValidationResult(payload?.validation || {
                is_valid: false,
                confidence: 0.3,
                mode: payload?.mode || 'photo',
                ocr_detected: false,
                decision_reason: backendReason || 'frontend_fallback'
            });
            setParseTrace({
                source,
                endpoint: '/api/parse-image',
                transport: status ? 'http_error' : 'client_exception',
                status,
            });
            const fbRaw = (fallbackTwin?.type || '').toString().toUpperCase();
            const fbType = ['CT', 'PT', 'POWER'].includes(fbRaw) ? fbRaw : (manualType || 'PT').toUpperCase();
            setSelectedModel(fbType);
            setDetectionConfirmed(false);
            setViewMode('3D');
            setImageParseError('Low confidence detection - please confirm and continue.');

            try {
                const url = await requestCadGlbUrl(fbType, getDimensionsForType(fbType));
                setGeneratedModelUrl(url);
                setGenerate3DError('');
            } catch (cadErr) {
                setGenerate3DError(
                    cadErr?.message ||
                        'Parametric CAD GLB failed. Start cad-service (port 5004) or check /api/cad proxy.',
                );
            }
        } finally {
            setIsAnalyzing(false);
            setIsGenerating3D(false);
        }
    };

    const triggerFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const modelOptions = [
        { value: 'POWER', label: ' Power Transformer', icon: '' },
        { value: 'CT', label: ' Current Transformer', icon: '' },
        { value: 'PT', label: ' Potential Transformer', icon: '' }
    ];

    const savePreset = () => {
        const preset = {
            id: Date.now(),
            name: `Preset ${savedPresets.length + 1}`,
            settings: {
                selectedModel, powerRating, primaryVoltage, secondaryVoltage,
                ctPrimaryCurrent, ctSecondaryCurrent, lightingMode, modelColor,
                materialType, cameraView, showParticles, explosionView, wireframeMode
            }
        };
        setSavedPresets([...savedPresets, preset]);
    };

    const loadPreset = (preset) => {
        const s = preset.settings;
        setSelectedModel(s.selectedModel);
        setPowerRating(s.powerRating);
        setPrimaryVoltage(s.primaryVoltage);
        setSecondaryVoltage(s.secondaryVoltage);
        setCtPrimaryCurrent(s.ctPrimaryCurrent);
        setCtSecondaryCurrent(s.ctSecondaryCurrent);
        setLightingMode(s.lightingMode);
        setModelColor(s.modelColor);
        setMaterialType(s.materialType);
        setCameraView(s.cameraView);
        setShowParticles(s.showParticles);
        setExplosionView(s.explosionView);
        setWireframeMode(s.wireframeMode);
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setFullscreen(true);
        } else {
            document.exitFullscreen();
            setFullscreen(false);
        }
    };

    const takeScreenshot = () => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.toBlob((blob) => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `transformer-${selectedModel}-${Date.now()}.png`;
                a.click();
                URL.revokeObjectURL(url);
            });
        }
    };

    const randomize = () => {
        setLightingMode(['sunset', 'studio', 'night', 'warehouse', 'forest', 'city'][Math.floor(Math.random() * 6)]);
        setMaterialType(['metallic', 'glass', 'plastic', 'matte', 'chrome'][Math.floor(Math.random() * 5)]);
        setModelColor(['#fbbf24', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#f59e0b'][Math.floor(Math.random() * 6)]);
        setCameraView(['default', 'top', 'front', 'side', 'closeup'][Math.floor(Math.random() * 5)]);
    };

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
            {/* Header */}
            <div className="text-center mb-6 sm:mb-8">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                    Interactive 3D Transformer Models
                </h1>
                <p className="text-sm sm:text-base text-gray-600">
                    Explore realistic 3D visualizations of different transformer types
                </p>
            </div>

            {/* Image to 3D Generation */}
            <div className="card mb-4 sm:mb-6 border-2 border-dashed border-blue-300 bg-blue-50 relative overflow-hidden group hover:border-blue-400 transition-colors">
                <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-600 to-indigo-600 text-white text-xs font-bold px-4 py-1.5 rounded-bl-xl shadow-md z-10">
                    AI Feature ✨
                </div>
                <h2 className="text-lg sm:text-xl font-semibold mb-2 text-blue-900">Image-assisted parametric CAD (fast)</h2>
                <p className="text-sm text-blue-700 mb-4 max-w-3xl">
                    Upload a photo or schematic: we detect CT / PT / POWER, then build a <strong>clean parametric GLB</strong> from your slider parameters (trimesh CAD-style primitives via{' '}
                    <code className="text-xs bg-white/60 px-1 rounded">cad-service</code>
                    ). Typical runtime is a few seconds—under a minute including image parsing.
                </p>

                <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div
                        onClick={triggerFileInput}
                        className={`flex-1 w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${isAnalyzing ? 'border-purple-400 bg-purple-50 shadow-inner' : 'border-blue-400 hover:bg-white bg-blue-50 hover:shadow-md'
                            }`}
                        style={{ minHeight: '180px' }}
                    >
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageUpload}
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            className="hidden"
                        />

                        {isAnalyzing ? (
                            <div className="flex flex-col items-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-t-transparent border-purple-600 mb-4 shadow-sm"></div>
                                <p className="text-purple-700 font-semibold animate-pulse text-sm sm:text-base">Processing image physics and structure...</p>
                            </div>
                        ) : uploadedImage ? (
                            <div className="relative w-full h-full flex flex-col items-center">
                                <img src={uploadedImage} alt="Uploaded" className="max-h-32 object-contain mb-3 rounded shadow-md border border-gray-200" />
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setUploadedImage(null);
                                        setDetectedTwin(null);
                                        setValidationResult(null);
                                        setParseTrace(null);
                                        setImageParseError('');
                                        setDetectionConfirmed(false);
                                        setManualType('PT');
                                        setGeneratedModelUrl('');
                                        setGenerate3DError('');
                                    }}
                                    className="text-xs px-3 py-1 bg-white text-red-600 hover:bg-red-50 hover:text-red-800 font-medium rounded-full shadow-sm border border-red-100 transition-colors"
                                >
                                    Clear & Upload Another
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="bg-white p-3 rounded-full shadow-sm mb-3">
                                    <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path>
                                    </svg>
                                </div>
                                <p className="text-blue-800 font-medium text-center">Click or drag image here</p>
                                <p className="text-blue-500 text-xs mt-1">Supports JPG, PNG</p>
                            </>
                        )}
                    </div>

                    {uploadedImage && !isAnalyzing && (
                        <div className="flex-1 w-full flex flex-col justify-center bg-white p-6 rounded-xl border border-green-200 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-2 h-full bg-green-500"></div>
                            <h3 className="text-green-800 font-bold mb-2 flex items-center text-lg">
                                <svg className="w-6 h-6 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                Scan Result
                            </h3>
                            {detectedTwin ? (
                                <>
                                    <p className="text-sm text-gray-700 mb-2">
                                        Detected: <strong>{typeLabelMap[detectedTwin.type] || detectedTwin.type}</strong> ({validationResult?.mode === 'drawing' ? 'Drawing' : 'Photo'}) - Confidence {Math.round(((detectedTwin.confidence || validationResult?.confidence || 0) * 100))}%
                                    </p>
                                    {(imageParseError || (detectedTwin.confidence || 0) < 0.75 || (validationResult?.confidence || 0) < 0.6) && (
                                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mb-3">
                                            {imageParseError || 'Low confidence detection - please confirm or continue anyway.'}
                                        </p>
                                    )}
                                    {parseTrace && (
                                        <div className="text-xs bg-slate-900 text-cyan-200 border border-cyan-700 rounded-md px-3 py-2 mb-3">
                                            Source: <strong>{parseTrace.source}</strong> | Transport: <strong>{parseTrace.transport}</strong>{parseTrace.status ? ` | Status: ${parseTrace.status}` : ''}
                                        </div>
                                    )}
                                    {validationResult && (
                                        <div className="text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded-md px-3 py-2 mb-3 space-y-1">
                                            <p>Reason: <strong>{validationResult.decision_reason || 'unknown'}</strong></p>
                                            <p>
                                                Mode: <strong>{validationResult.mode || 'unknown'}</strong>,
                                                Clip: <strong>{Math.round((validationResult.clip_positive_score || 0) * 100)}%</strong>,
                                                Structure: <strong>{Math.round((validationResult.structure_score || 0) * 100)}%</strong>
                                            </p>
                                            {!!validationResult.ocr_keywords?.length && (
                                                <p>OCR keywords: {validationResult.ocr_keywords.join(', ')}</p>
                                            )}
                                        </div>
                                    )}
                                    <div className="flex flex-wrap gap-2 mb-3">
                                        <button
                                            onClick={() => {
                                                applyDetectedType(detectedTwin.type);
                                                document.querySelector('.visualizer-section')?.scrollIntoView({ behavior: 'smooth' });
                                            }}
                                            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-2 px-4 rounded-lg font-medium shadow transition-all text-sm"
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            onClick={() => applyDetectedType(manualType || detectedTwin.type)}
                                            className="bg-amber-500 hover:bg-amber-600 text-white py-2 px-4 rounded-lg font-medium shadow transition-all text-sm"
                                        >
                                            Continue Anyway
                                        </button>
                                        <button
                                            onClick={() => applyDetectedType(manualType)}
                                            className="bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 py-2 px-4 rounded-lg font-medium transition-all text-sm"
                                        >
                                            Change
                                        </button>
                                        <select
                                            value={manualType}
                                            onChange={(event) => setManualType(event.target.value)}
                                            className="text-sm border border-gray-300 rounded-lg px-3 py-2"
                                        >
                                            <option value="PT">Potential Transformer</option>
                                            <option value="CT">Current Transformer</option>
                                            <option value="POWER">Power Transformer</option>
                                        </select>
                                    </div>
                                    <p className="text-xs text-gray-600">
                                        Validation confidence: {Math.round((validationResult?.confidence || 0) * 100)}%
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-gray-600 mb-4">Detection pending. Upload an image to generate a 3D twin.</p>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {(generatedModelUrl || isGenerating3D || generate3DError) && (
                <div className="card mb-4 sm:mb-6 border border-indigo-200 bg-indigo-50">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 text-indigo-900">Generated 3D Model (GLB)</h3>
                    {isGenerating3D && (
                        <p className="text-sm text-indigo-700 mb-3">Building parametric CAD GLB (detected type + your parameters)…</p>
                    )}
                    {generate3DError && (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2 mb-3">{generate3DError}</p>
                    )}
                    {generatedModelUrl && (
                        <>
                            <GeneratedModelViewer modelUrl={generatedModelUrl} />
                            <p className="text-xs text-indigo-700 mt-3">
                                Model URL: {generatedModelUrl}
                            </p>
                        </>
                    )}
                </div>
            )}

            {detectedTwin && (
                <div className="card mb-4 sm:mb-6 border border-gray-200 bg-gray-50">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 text-gray-800">Debug Panel</h3>
                    <pre className="text-xs sm:text-sm text-gray-700 overflow-x-auto bg-white p-4 rounded-lg border border-gray-200">
                        {JSON.stringify({
                            mode: validationResult?.mode || detectedTwin?.mode || 'unknown',
                            type: detectedTwin.type,
                            shape: detectedTwin.shape,
                            bushings: detectedTwin.bushings,
                            orientation: detectedTwin.orientation,
                            height_ratio: detectedTwin.height_ratio,
                            confidence: detectedTwin.confidence,
                            ocr_detected: Boolean(validationResult?.ocr_detected),
                            is_valid: Boolean(validationResult?.is_valid),
                            validation_confidence: validationResult?.confidence || 0,
                            parse_source: parseTrace?.source || 'unknown',
                            parse_transport: parseTrace?.transport || 'unknown',
                            parse_status: parseTrace?.status || 0,
                            detection_confirmed: detectionConfirmed
                        }, null, 2)}
                    </pre>
                </div>
            )}

            {/* Model Selection */}
            <div className="card mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Select Transformer Type</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    {modelOptions.map((option) => (
                        <button
                            key={option.value}
                            onClick={() => setSelectedModel(option.value)}
                            className={`p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 touch-manipulation ${selectedModel === option.value
                                ? 'border-blue-500 bg-blue-50 shadow-lg sm:scale-105'
                                : 'border-gray-200 hover:border-blue-300 hover:shadow-md active:bg-gray-50'
                                }`}
                        >
                            <div className="text-3xl sm:text-4xl mb-1 sm:mb-2">{option.icon}</div>
                            <div className="font-semibold text-sm sm:text-base text-gray-800">{option.label}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Parameters Control */}
            <div className="card mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Adjust Parameters</h2>

                {['POWER', 'CT', 'PT'].includes(selectedModel) && (
                    <div className="space-y-4">
                        {/* Cooling Type Selection */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                ️ Cooling Type
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => setCoolingType('oil')}
                                    className={`p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 text-left ${coolingType === 'oil'
                                        ? 'border-amber-500 bg-amber-50 shadow-lg ring-2 ring-amber-200'
                                        : 'border-gray-200 hover:border-amber-300 hover:shadow-md'
                                        }`}
                                >
                                    <div className="text-2xl mb-1">️</div>
                                    <div className="font-semibold text-sm text-gray-800">Oil Type</div>
                                    <div className="text-xs text-gray-500 mt-1">Sealed tank with oil cooling, radiators, conservator tank</div>
                                </button>
                                <button
                                    onClick={() => setCoolingType('dry')}
                                    className={`p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 text-left ${coolingType === 'dry'
                                        ? 'border-blue-500 bg-blue-50 shadow-lg ring-2 ring-blue-200'
                                        : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                                        }`}
                                >
                                    <div className="text-2xl mb-1"></div>
                                    <div className="font-semibold text-sm text-gray-800">Dry Type</div>
                                    <div className="text-xs text-gray-500 mt-1">Cast resin coils, air cooled, ventilated enclosure</div>
                                </button>
                            </div>
                        </div>

                        {selectedModel === 'POWER' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                                <div>
                                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                        Rating (kVA)
                                    </label>
                                    <input
                                        type="number"
                                        value={powerRating}
                                        onChange={(e) => setPowerRating(Number(e.target.value))}
                                        className="input text-sm sm:text-base"
                                        min="10"
                                        max="1000"
                                    />
                                    <input
                                        type="range"
                                        value={powerRating}
                                        onChange={(e) => setPowerRating(Number(e.target.value))}
                                        min="10"
                                        max="1000"
                                        step="10"
                                        className="w-full mt-2 cursor-pointer"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                        Primary Voltage (V)
                                    </label>
                                    <input
                                        type="number"
                                        value={primaryVoltage}
                                        onChange={(e) => setPrimaryVoltage(Number(e.target.value))}
                                        className="input text-sm sm:text-base"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                        Secondary Voltage (V)
                                    </label>
                                    <input
                                        type="number"
                                        value={secondaryVoltage}
                                        onChange={(e) => setSecondaryVoltage(Number(e.target.value))}
                                        className="input text-sm sm:text-base"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {selectedModel === 'CT' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                Primary Current (A)
                            </label>
                            <input
                                type="number"
                                value={ctPrimaryCurrent}
                                onChange={(e) => setCtPrimaryCurrent(Number(e.target.value))}
                                className="input text-sm sm:text-base"
                                min="50"
                                max="5000"
                            />
                            <input
                                type="range"
                                value={ctPrimaryCurrent}
                                onChange={(e) => setCtPrimaryCurrent(Number(e.target.value))}
                                min="50"
                                max="5000"
                                step="50"
                                className="w-full mt-2 cursor-pointer"
                            />
                        </div>
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                Secondary Current (A)
                            </label>
                            <select
                                value={ctSecondaryCurrent}
                                onChange={(e) => setCtSecondaryCurrent(Number(e.target.value))}
                                className="input text-sm sm:text-base"
                            >
                                <option value="1">1 A</option>
                                <option value="5">5 A</option>
                            </select>
                        </div>
                    </div>
                )}

                {selectedModel === 'PT' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                Primary Voltage (V)
                            </label>
                            <input
                                type="number"
                                value={primaryVoltage}
                                onChange={(e) => setPrimaryVoltage(Number(e.target.value))}
                                className="input text-sm sm:text-base"
                            />
                        </div>
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                                Secondary Voltage (V)
                            </label>
                            <select
                                value={secondaryVoltage}
                                onChange={(e) => setSecondaryVoltage(Number(e.target.value))}
                                className="input text-sm sm:text-base"
                            >
                                <option value="63.5">63.5 V</option>
                                <option value="110">110 V</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            {/* 3D Model Display */}
            <div className="card mb-4 sm:mb-6 visualizer-section">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 sm:mb-4 gap-2">
                    <div className="flex items-center gap-4">
                        <h2 className="text-lg sm:text-xl font-semibold">Visualizer</h2>

                        <div className="flex bg-gray-200 rounded-lg p-1">
                            <button
                                onClick={() => setViewMode('3D')}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === '3D' ? 'bg-white shadow text-blue-600' : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                3D Model
                            </button>
                            <button
                                onClick={() => setViewMode('IMAGE')}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === 'IMAGE' ? 'bg-white shadow text-blue-600' : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Actual Product
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="text-xs sm:text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                            {selectedModel === 'POWER' && `${coolingType === 'dry' ? ' Dry' : '️ Oil'} • ${powerRating} kVA • ${primaryVoltage}/${secondaryVoltage}V`}
                            {selectedModel === 'CT' && `${ctPrimaryCurrent}/${ctSecondaryCurrent}A`}
                            {selectedModel === 'PT' && `${primaryVoltage}/${secondaryVoltage}V`}
                        </div>
                        <button
                            onClick={takeScreenshot}
                            className="btn bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm px-2 py-1"
                            title="Take Screenshot"
                        >
                            Capture
                        </button>
                        <button
                            onClick={randomize}
                            className="btn bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm px-2 py-1"
                            title="Random Settings"
                        >
                            Random
                        </button>
                        <button
                            onClick={toggleFullscreen}
                            className="btn btn-secondary text-xs sm:text-sm px-2 py-1"
                            title="Fullscreen"
                        >
                            {fullscreen ? ' Exit' : ' Fullscreen'}
                        </button>
                        <button
                            onClick={savePreset}
                            className="btn bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm px-2 py-1"
                            title="Save current settings"
                        >
                            Save
                        </button>
                    </div>
                </div>

                {viewMode === '3D' ? (
                    <TransformerModel
                        type={selectedModel}
                        dimensions={getDimensions()}
                        digitalTwinSpec={detectedTwin}
                        coolingType={coolingType}
                        lightingMode={lightingMode}
                        showParticles={showParticles}
                        explosionView={explosionView}
                        wireframeMode={wireframeMode}
                        cameraView={cameraView}
                        modelColor={modelColor}
                        materialType={materialType}
                        animationSpeed={animationSpeed}
                        showGrid={showGrid}
                        showAxes={showAxes}
                        xrayMode={xrayMode}
                        backgroundPattern={backgroundPattern}
                        showMeasurements={showMeasurements}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center bg-gray-50 rounded-xl overflow-hidden shadow-inner p-4" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
                        <img
                            src={`/images/transformers/${selectedModel.toLowerCase() === 'power' ? 'power' : selectedModel.toLowerCase()}_${coolingType}.png`}
                            alt={`${selectedModel} ${coolingType} type transformer`}
                            className="max-h-[85%] max-w-full object-contain drop-shadow-2xl rounded"
                        />
                        <div className="mt-6 text-center">
                            <h3 className="text-xl font-bold text-gray-800">
                                {selectedModel === 'POWER' ? 'Power Transformer' : selectedModel === 'CT' ? 'Current Transformer' : 'Potential Transformer'} - {coolingType.toUpperCase()} Type
                            </h3>
                            <p className="text-gray-500 text-sm mt-1">Realistic product reference based on your selected materials and specifications.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Advanced Controls */}
            <div className="card mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4"> Visual Controls</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">


                    {/* Lighting Mode */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            Lighting Mode
                        </label>
                        <select
                            value={lightingMode}
                            onChange={(e) => setLightingMode(e.target.value)}
                            className="input text-sm sm:text-base"
                        >
                            <option value="sunset"> Sunset</option>
                            <option value="studio"> Studio</option>
                            <option value="night"> Night</option>
                            <option value="warehouse"> Warehouse</option>
                            <option value="forest"> Forest</option>
                            <option value="city">️ City</option>
                        </select>
                    </div>

                    {/* Camera View */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            Camera View
                        </label>
                        <select
                            value={cameraView}
                            onChange={(e) => setCameraView(e.target.value)}
                            className="input text-sm sm:text-base"
                        >
                            <option value="default">Default</option>
                            <option value="top">Top View</option>
                            <option value="front">Front View</option>
                            <option value="side">Side View</option>
                            <option value="closeup">Close-up</option>
                        </select>
                    </div>

                    {/* Material Type */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            Material Type
                        </label>
                        <select
                            value={materialType}
                            onChange={(e) => setMaterialType(e.target.value)}
                            className="input text-sm sm:text-base"
                        >
                            <option value="metallic">️ Metallic</option>
                            <option value="glass"> Glass</option>
                            <option value="plastic"> Plastic</option>
                            <option value="matte">️ Matte</option>
                            <option value="chrome"> Chrome</option>
                            <option value="hologram"> Hologram</option>
                            <option value="neon"> Neon</option>
                            <option value="liquid"> Liquid Metal</option>
                        </select>
                    </div>

                    {/* Model Color */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            Model Color
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="color"
                                value={modelColor}
                                onChange={(e) => setModelColor(e.target.value)}
                                className="w-16 h-10 rounded cursor-pointer"
                            />
                            <select
                                value={modelColor}
                                onChange={(e) => setModelColor(e.target.value)}
                                className="input text-sm sm:text-base flex-1"
                            >
                                <option value="#fbbf24">🟡 Gold</option>
                                <option value="#3b82f6"> Blue</option>
                                <option value="#10b981">🟢 Green</option>
                                <option value="#ef4444"> Red</option>
                                <option value="#8b5cf6">🟣 Purple</option>
                                <option value="#f59e0b">🟠 Orange</option>
                                <option value="#6366f1"> Indigo</option>
                            </select>
                        </div>
                    </div>

                    {/* Background Pattern */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            ️ Background
                        </label>
                        <select
                            value={backgroundPattern}
                            onChange={(e) => setBackgroundPattern(e.target.value)}
                            className="input text-sm sm:text-base"
                        >
                            <option value="gradient"> Gradient</option>
                            <option value="solid">⬛ Solid Dark</option>
                            <option value="light">⬜ Solid Light</option>
                            <option value="dots"> Dots</option>
                            <option value="grid"> Grid</option>
                        </select>
                    </div>

                    {/* Animation Speed */}
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                            Animation Speed: {animationSpeed}x
                        </label>
                        <input
                            type="range"
                            value={animationSpeed}
                            onChange={(e) => setAnimationSpeed(Number(e.target.value))}
                            min="0"
                            max="3"
                            step="0.5"
                            className="w-full cursor-pointer"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>Pause</span>
                            <span>Normal</span>
                            <span>Fast</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Toggle Features */}
            <div className="card mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4"> Feature Toggles</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* Toggle Particles */}
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Particles
                            </label>
                            <p className="text-xs text-gray-500">Energy effects</p>
                        </div>
                        <button
                            onClick={() => setShowParticles(!showParticles)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showParticles ? 'bg-purple-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showParticles ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Explosion View */}
                    <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Explosion
                            </label>
                            <p className="text-xs text-gray-500">Split parts</p>
                        </div>
                        <button
                            onClick={() => setExplosionView(!explosionView)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${explosionView ? 'bg-orange-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${explosionView ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Wireframe */}
                    <div className="flex items-center justify-between p-4 bg-cyan-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Wireframe
                            </label>
                            <p className="text-xs text-gray-500">Show mesh</p>
                        </div>
                        <button
                            onClick={() => setWireframeMode(!wireframeMode)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${wireframeMode ? 'bg-cyan-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${wireframeMode ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle X-Ray */}
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                ️ X-Ray Mode
                            </label>
                            <p className="text-xs text-gray-500">See through</p>
                        </div>
                        <button
                            onClick={() => setXrayMode(!xrayMode)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${xrayMode ? 'bg-blue-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${xrayMode ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Grid */}
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Grid
                            </label>
                            <p className="text-xs text-gray-500">Floor grid</p>
                        </div>
                        <button
                            onClick={() => setShowGrid(!showGrid)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showGrid ? 'bg-green-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showGrid ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Axes */}
                    <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Axes
                            </label>
                            <p className="text-xs text-gray-500">XYZ helper</p>
                        </div>
                        <button
                            onClick={() => setShowAxes(!showAxes)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showAxes ? 'bg-red-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showAxes ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Measurements */}
                    <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Measure
                            </label>
                            <p className="text-xs text-gray-500">Dimensions</p>
                        </div>
                        <button
                            onClick={() => setShowMeasurements(!showMeasurements)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showMeasurements ? 'bg-yellow-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showMeasurements ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>

                    {/* Toggle Compare */}
                    <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg">
                        <div>
                            <label className="text-xs sm:text-sm font-medium text-gray-700">
                                Compare
                            </label>
                            <p className="text-xs text-gray-500">Side by side</p>
                        </div>
                        <button
                            onClick={() => setCompareMode(!compareMode)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${compareMode ? 'bg-indigo-600' : 'bg-gray-300'
                                }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${compareMode ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                            />
                        </button>
                    </div>
                </div>
            </div>

            {/* Saved Presets */}
            {savedPresets.length > 0 && (
                <div className="card mb-4 sm:mb-6">
                    <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4"> Saved Presets</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {savedPresets.map((preset) => (
                            <div
                                key={preset.id}
                                className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg border-2 border-indigo-200 cursor-pointer hover:shadow-lg transition-shadow"
                                onClick={() => loadPreset(preset)}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-semibold text-indigo-900">{preset.name}</span>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSavedPresets(savedPresets.filter(p => p.id !== preset.id));
                                        }}
                                        className="text-red-500 hover:text-red-700"
                                    >
                                        ️
                                    </button>
                                </div>
                                <div className="text-xs text-gray-600 space-y-1">
                                    <div>Model: {preset.settings.selectedModel}</div>
                                    <div>Camera: {preset.settings.cameraView}</div>
                                    <div>Lighting: {preset.settings.lightingMode}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Information Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
                    <h3 className="font-semibold text-base sm:text-lg mb-2"> Controls</h3>
                    <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
                        <li>• <strong>Drag</strong> - Rotate the model</li>
                        <li>• <strong>Scroll</strong> - Zoom in/out</li>
                        <li>• <strong>Right-click</strong> - Pan view</li>
                        <li>• <strong>Auto-rotate</strong> button to toggle</li>
                        <li>• <strong>Double-click</strong> - Reset view</li>
                    </ul>
                </div>

                <div className="card bg-gradient-to-br from-green-50 to-green-100">
                    <h3 className="font-semibold text-base sm:text-lg mb-2"> Features</h3>
                    <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
                        <li>• Realistic metallic materials</li>
                        <li>• Dynamic lighting & shadows</li>
                        <li>• Reflective ground plane</li>
                        <li>• Size scales with parameters</li>

                    </ul>
                </div>

                <div className="card bg-gradient-to-br from-purple-50 to-purple-100 sm:col-span-2 lg:col-span-1">
                    <h3 className="font-semibold text-base sm:text-lg mb-2"> Tips</h3>
                    <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
                        <li>• Use controls to explore details</li>
                        <li>• Check out both Oil and Dry types</li>
                        <li>• Switch to Actual Product view</li>
                        <li>• Best on desktop/tablets</li>
                    </ul>
                </div>
            </div>

            {/* Troubleshooting */}
            <div className="card mt-4 sm:mt-6 bg-yellow-50 border-yellow-200">
                <h3 className="font-semibold text-base sm:text-lg mb-2 text-yellow-800">️ Can't see the 3D model?</h3>
                <div className="text-xs sm:text-sm text-yellow-900 space-y-2">
                    <p><strong>Check the following:</strong></p>
                    <ul className="list-disc list-inside ml-2 sm:ml-4 space-y-1">
                        <li>Browser console (F12) for WebGL errors</li>
                        <li>Hardware acceleration is enabled in browser settings</li>
                        <li>Graphics drivers are up to date</li>
                        <li>Try Chrome or Firefox for best compatibility</li>
                        <li>Disable browser extensions that might block WebGL</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default ThreeDModels;