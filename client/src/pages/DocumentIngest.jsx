import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const STEP_LABELS = ['Upload', 'Analyze', 'Review', 'Generate 3D'];

export default function DocumentIngest() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [files, setFiles] = useState({ drawing: null, gtp: null, po: null });
    const [ingestResult, setIngestResult] = useState(null);
    const [classResult, setClassResult] = useState(null);
    const [specResult, setSpecResult] = useState(null);
    const [poResult, setPoResult] = useState(null);
    const [modelResult, setModelResult] = useState(null);
    const [loading, setLoading] = useState(false);

    const token = localStorage.getItem('token');
    const authHeader = { Authorization: `Bearer ${token}` };

    const normalizeTransformerType = (value) => {
        const v = String(value || '').trim().toUpperCase();
        if (!v) return '';
        if (v === 'CT' || v.includes('CURRENT')) return 'CT';
        if (v === 'PT' || v.includes('POTENTIAL') || v.includes('VOLTAGE')) return 'PT';
        if (v === 'POWER' || v.includes('KVA')) return 'POWER';
        return '';
    };

    const inferTypeFromText = (text) => {
        const t = String(text || '').toUpperCase();
        if (!t) return '';

        if (t.includes('√3') || /SQRT\s*\(?\s*3\s*\)?/.test(t)) return 'PT';
        if (t.includes('POTENTIAL TRANSFORMER') || t.includes('VOLTAGE TRANSFORMER') || /\bPT\b/.test(t)) return 'PT';
        if (t.includes('CURRENT TRANSFORMER') || /\bCT\b/.test(t)) return 'CT';
        if (t.includes('POWER TRANSFORMER') || /\bKVA\b/.test(t)) return 'POWER';
        return '';
    };

    const handleIngest = async () => {
        if (!files.drawing && !files.gtp) {
            toast.error('Upload at least a drawing or GTP document');
            return;
        }
        setLoading(true);
        try {
            const results = {};
            for (const [key, file] of Object.entries(files)) {
                if (!file) continue;
                const fd = new FormData();
                fd.append('document', file);
                const res = await fetch('/api/documents/ingest', {
                    method: 'POST', headers: authHeader, body: fd
                });
                results[key] = await res.json();
            }
            setIngestResult(results);
            setStep(1);
            toast.success('Documents ingested successfully');
        } catch (err) {
            toast.error('Ingestion failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = async () => {
        setLoading(true);
        try {
            if (files.drawing && ingestResult?.drawing) {
                const drawingPage = ingestResult.drawing.pages?.find(p => p.type === 'drawing') || ingestResult.drawing.pages?.[0];
                if (drawingPage) {
                    const fd = new FormData();
                    fd.append('drawing', files.drawing);
                    const bestOcrText = drawingPage.ocr_text || ingestResult?.drawing?.raw_text_combined || '';
                    fd.append('ocr_text', bestOcrText);
                    const classRes = await fetch('/api/transformer/auto-classify', {
                        method: 'POST', headers: authHeader, body: fd
                    });
                    const classData = await classRes.json();
                    if (classData.success) {
                        const classification = classData.classification || {
                            type: classData.detected_type,
                            fill_type: classData.detected_type,
                            confidence: classData.confidence,
                            scores: classData.scores,
                            debug: classData.debug,
                            warnings: classData.warnings,
                        };
                        if (!classification.type || classification.type === 'UNKNOWN') {
                            const inferred = inferTypeFromText(bestOcrText);
                            if (inferred) {
                                classification.type = inferred;
                                classification.fill_type = inferred;
                                classification.confidence = Math.max(classification.confidence || 0, 0.65);
                            }
                        }
                        setClassResult(classification);
                    } else {
                        toast.warn(classData.message || 'Drawing classification did not return a result');
                    }
                }
            }

            if (ingestResult?.gtp) {
                const combined = ingestResult.gtp.raw_text_combined || '';
                const allTables = ingestResult.gtp.pages?.flatMap(p => p.tables || []) || [];
                const specRes = await fetch('/api/documents/extract-spec', {
                    method: 'POST',
                    headers: { ...authHeader, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ raw_text: combined, tables: allTables })
                });
                const specData = await specRes.json();
                if (specData.success) setSpecResult(specData.spec);
            }

            if (ingestResult?.po) {
                const poText = ingestResult.po.raw_text_combined || '';
                const poTables = ingestResult.po.pages?.flatMap(p => p.tables || []) || [];
                const poRes = await fetch('/api/doc/parse-po', {
                    method: 'POST',
                    headers: { ...authHeader, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ raw_text: poText, tables: poTables })
                });
                setPoResult(await poRes.json());
            }

            setStep(2);
            toast.success('Analysis complete');
        } catch (err) {
            toast.error('Analysis failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerate3D = async () => {
        setLoading(true);
        try {
            // Use the drawing file for the end-to-end pipeline
            const file = files.drawing || files.gtp;
            if (!file) {
                toast.error('No document available for 3D generation');
                return;
            }

            const fd = new FormData();
            fd.append('document', file);
            const res = await fetch('/api/documents/ingest-and-build', {
                method: 'POST', headers: authHeader, body: fd
            });
            const data = await res.json();
            if (data.success) {
                setModelResult(data);
                if (data.spec) setSpecResult(data.spec);
                setStep(3);
                toast.success('3D model generated successfully!');
            } else {
                const errorMsg = data.error || data.message || '3D generation failed';
                toast.error(`3D generation failed: ${errorMsg}`);
                console.error('Ingest-and-build error:', data);
            }
        } catch (err) {
            toast.error('3D generation failed: ' + err.message);
            console.error('Generate 3D error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleProceedToForm = () => {
        const specType = normalizeTransformerType(specResult?.transformer_type);
        const classType = normalizeTransformerType(classResult?.type);
        const combinedText = [
            ingestResult?.drawing?.raw_text_combined,
            ingestResult?.gtp?.raw_text_combined,
            classResult?.debug?.text_excerpt,
            classResult?.debug?.title_block_text,
            modelResult?.raw_text_combined,
        ].filter(Boolean).join('\n');
        const inferredType = inferTypeFromText(combinedText);

        let type = classType || specType || inferredType;

        // If still no type detected, default to PT with a warning
        if (!type || type === 'UNKNOWN') {
            type = 'PT';
            toast.warn('Could not auto-detect transformer type – defaulting to PT. You can change this in the form.');
        }

        navigate(`/new-calculation?type=${type}`, {
            state: { autoSpec: specResult, classification: classResult }
        });
    };

    const styles = {
        page: { minHeight: '100vh', background: '#0a0e27', color: '#e0e7ff', padding: '2rem', fontFamily: 'inherit' },
        steps: { display: 'flex', gap: '1rem', marginBottom: '2rem' },
        stepDot: (active, done) => ({
            padding: '0.4rem 1.2rem', borderRadius: 20,
            background: done ? 'rgba(16,185,129,0.2)' : active ? 'rgba(0,217,255,0.15)' : 'rgba(255,255,255,0.05)',
            border: `1px solid ${done ? '#34d399' : active ? '#00d9ff' : 'rgba(255,255,255,0.1)'}`,
            color: done ? '#34d399' : active ? '#00d9ff' : '#64748b', fontSize: '0.8rem', fontWeight: 700
        }),
        card: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,217,255,0.15)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.5rem' },
        fileRow: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' },
        fileBox: { background: 'rgba(10,14,39,0.8)', border: '2px dashed rgba(0,217,255,0.25)', borderRadius: 10, padding: '1.2rem', textAlign: 'center', cursor: 'pointer' },
        btn: { padding: '0.7rem 2rem', background: 'rgba(0,217,255,0.12)', border: '1px solid rgba(0,217,255,0.4)', color: '#00d9ff', borderRadius: 8, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' },
        btnGreen: { padding: '0.7rem 2rem', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', color: '#34d399', borderRadius: 8, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' },
        btnPurple: { padding: '0.7rem 2rem', background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.4)', color: '#a78bfa', borderRadius: 8, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' },
        label: { fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a5b4fc', display: 'block', marginBottom: 6 },
        tag: (color) => ({ display: 'inline-block', padding: '3px 10px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700, background: `rgba(${color},0.15)`, border: `1px solid rgba(${color},0.4)`, color: `rgb(${color})`, marginRight: 6 }),
    };

    return (
        <div style={styles.page}>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#00d9ff', marginBottom: '0.5rem' }}>
                AI Document Processing
            </h1>
            <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '0.9rem' }}>
                Upload drawings, GTP specifications, and purchase orders to auto-generate BOQ, BOM, and 3D models.
            </p>

            <div style={styles.steps}>
                {STEP_LABELS.map((label, i) => (
                    <span key={i} style={styles.stepDot(i === step, i < step)}>{i + 1}. {label}</span>
                ))}
            </div>

            {step === 0 && (
                <div style={styles.card}>
                    <div style={styles.fileRow}>
                        {[
                            { key: 'drawing', label: 'Sanctioned Drawing', hint: 'PDF or image of 2D engineering drawing' },
                            { key: 'gtp', label: 'GTP / Tech Spec', hint: 'Technical specification or tender document' },
                            { key: 'po', label: 'Purchase Order', hint: 'PO with quantity, pricing and delivery terms' }
                        ].map(({ key, label, hint }) => (
                            <label key={key} style={{ cursor: 'pointer' }}>
                                <div style={{ ...styles.fileBox, borderColor: files[key] ? 'rgba(52,211,153,0.5)' : 'rgba(0,217,255,0.25)' }}>
                                    <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                                        {files[key] ? '✓' : '↑'}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#a5b4fc', marginBottom: '0.25rem' }}>{label}</div>
                                    <div style={{ fontSize: '0.7rem', color: '#475569' }}>{files[key] ? files[key].name : hint}</div>
                                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" style={{ display: 'none' }}
                                        onChange={e => setFiles(prev => ({ ...prev, [key]: e.target.files[0] }))} />
                                </div>
                            </label>
                        ))}
                    </div>
                    <button style={styles.btn} onClick={handleIngest} disabled={loading}>
                        {loading ? 'Processing...' : 'Ingest Documents →'}
                    </button>
                </div>
            )}

            {step === 1 && (
                <div style={styles.card}>
                    <div style={{ marginBottom: '1rem', color: '#34d399', fontSize: '0.9rem' }}>
                        ✓ {Object.values(ingestResult || {}).reduce((a, v) => a + (v?.total_pages || 0), 0)} pages ingested
                        {ingestResult?.drawing?.ocr_engine && (
                            <span style={{ ...styles.tag('139,92,246'), marginLeft: 8 }}>
                                OCR: {ingestResult.drawing.ocr_engine}
                            </span>
                        )}
                    </div>
                    {Object.entries(ingestResult || {}).map(([key, result]) => (
                        <div key={key} style={{ marginBottom: '0.75rem', fontSize: '0.85rem' }}>
                            <span style={styles.tag('0,217,255')}>{key.toUpperCase()}</span>
                            <span style={{ color: '#94a3b8' }}>{result?.total_pages} pages · </span>
                            <span style={{ color: '#64748b' }}>
                                {result?.pages?.filter(p => p.type === 'drawing').length || 0} drawing,{' '}
                                {result?.pages?.filter(p => p.type === 'text').length || 0} text
                            </span>
                        </div>
                    ))}
                    <button style={styles.btn} onClick={handleAnalyze} disabled={loading}>
                        {loading ? 'Analyzing...' : 'Run AI Analysis →'}
                    </button>
                </div>
            )}

            {step === 2 && (
                <div>
                    {classResult && (
                        <div style={styles.card}>
                            <div style={styles.label}>Classification Result</div>
                            <span style={styles.tag('0,217,255')}>{classResult.type}</span>
                            <span style={styles.tag('52,211,153')}>{classResult.fill_type}</span>
                            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                                {Math.round((classResult.confidence || 0) * 100)}% confidence
                            </span>
                        </div>
                    )}
                    {specResult && (
                        <div style={styles.card}>
                            <div style={styles.label}>Extracted Specification</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', fontSize: '0.82rem' }}>
                                {Object.entries(specResult)
                                    .filter(([, v]) => v !== null && v !== undefined && !Array.isArray(v))
                                    .map(([k, v]) => (
                                        <div key={k}>
                                            <span style={{ color: '#475569' }}>{k}: </span>
                                            <span style={{ color: '#e0e7ff' }}>{String(v)}</span>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}
                    {poResult && (
                        <div style={styles.card}>
                            <div style={styles.label}>Purchase Order</div>
                            <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                                Order: {poResult.order_number || 'N/A'} ·
                                Qty: {poResult.quantity || poResult.items?.[0]?.quantity || 'N/A'} units ·
                                Delivery: {poResult.delivery_days || 'N/A'} days
                            </div>
                        </div>
                    )}
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button style={styles.btnGreen} onClick={handleGenerate3D} disabled={loading}>
                            {loading ? 'Generating 3D Model...' : '🔮 Generate 3D Model →'}
                        </button>
                        <button style={styles.btn} onClick={handleProceedToForm}>
                            Proceed to Form (Pre-filled) →
                        </button>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div>
                    {modelResult?.model && !modelResult.model.error && (
                        <div style={styles.card}>
                            <div style={styles.label}>3D Model Generated</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                <span style={styles.tag('52,211,153')}>✓ {modelResult.transformer_type}</span>
                                <span style={{ ...styles.tag('139,92,246') }}>
                                    OCR: {modelResult.ocr_engine || 'unknown'}
                                </span>
                                <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                                    {modelResult.total_pages} pages processed
                                </span>
                            </div>

                            {/* Dimensions used */}
                            {modelResult.dimensions_used && Object.keys(modelResult.dimensions_used).length > 0 && (
                                <div style={{ marginBottom: '1rem' }}>
                                    <div style={{ ...styles.label, marginTop: '0.5rem' }}>Extracted Dimensions Used</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', fontSize: '0.82rem' }}>
                                        {Object.entries(modelResult.dimensions_used).map(([k, v]) => (
                                            <div key={k}>
                                                <span style={{ color: '#475569' }}>{k}: </span>
                                                <span style={{ color: '#e0e7ff' }}>{String(v)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 3D Model Link */}
                            {modelResult.model?.glb_url && (
                                <div style={{
                                    background: 'rgba(16,185,129,0.08)',
                                    border: '1px solid rgba(16,185,129,0.3)',
                                    borderRadius: 8,
                                    padding: '1rem',
                                    marginBottom: '1rem',
                                }}>
                                    <div style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: 700, marginBottom: '0.5rem' }}>
                                        ✓ 3D Model Ready (GLB format)
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                        Model ID: {modelResult.model.model_id}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                        Method: {modelResult.model.method || 'parametric trimesh'}
                                    </div>
                                    <a
                                        href={modelResult.model.glb_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-block',
                                            marginTop: '0.5rem',
                                            padding: '0.4rem 1rem',
                                            background: 'rgba(16,185,129,0.15)',
                                            border: '1px solid rgba(16,185,129,0.4)',
                                            borderRadius: 6,
                                            color: '#34d399',
                                            fontSize: '0.8rem',
                                            fontWeight: 700,
                                            textDecoration: 'none',
                                        }}
                                    >
                                        ↓ Download GLB Model
                                    </a>
                                </div>
                            )}
                        </div>
                    )}

                    {modelResult?.model?.error && (
                        <div style={{
                            ...styles.card,
                            borderColor: 'rgba(239,68,68,0.3)',
                            background: 'rgba(239,68,68,0.05)',
                        }}>
                            <div style={styles.label}>3D Generation Note</div>
                            <div style={{ color: '#f87171', fontSize: '0.85rem' }}>
                                {modelResult.model.error}
                            </div>
                            <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                                Make sure the cad-service is running on port 5004.
                            </div>
                        </div>
                    )}

                    {/* Extracted spec summary */}
                    {modelResult?.spec && (
                        <div style={styles.card}>
                            <div style={styles.label}>Extracted Specification (via OCR)</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', fontSize: '0.82rem' }}>
                                {Object.entries(modelResult.spec)
                                    .filter(([, v]) => v !== null && v !== undefined && !Array.isArray(v))
                                    .map(([k, v]) => (
                                        <div key={k}>
                                            <span style={{ color: '#475569' }}>{k}: </span>
                                            <span style={{ color: '#e0e7ff' }}>{String(v)}</span>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button style={styles.btn} onClick={handleProceedToForm}>
                            Proceed to Form (Pre-filled) →
                        </button>
                        <button style={styles.btnPurple} onClick={() => { setStep(0); setModelResult(null); }}>
                            ↻ Upload New Document
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
