import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { transformerAPI } from '../services/api';
import { toast } from 'react-toastify';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';
import PdfSectionSelector from '../components/PdfSectionSelector';

const S = {
 section: { marginBottom: '1.5rem' },
 sectionHeader: { borderTop: '1px solid #1a1f3a', paddingTop: '1.25rem', marginTop: '1.25rem', marginBottom: '1rem' },
 sectionTitle: { fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#00d9ff', margin: 0 },
 grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' },
 grid1: { display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' },
 label: { display: 'block', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a5b4fc', marginBottom: 5 },
 input: { width: '100%', padding: '11px 14px', background: 'rgba(10,14,39,0.85)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 10, color: '#e0e7ff', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
 select: { width: '100%', padding: '11px 14px', background: 'rgba(10,14,39,0.85)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 10, color: '#e0e7ff', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
 hint: { fontSize: '0.72rem', color: '#334155', marginTop: 4 },
 addBtn: { padding: '6px 14px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.35)', color: '#34d399', borderRadius: 8, fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.08em' },
 removeBtn: { padding: '0 12px', background: 'rgba(255,0,110,0.12)', border: '1px solid rgba(255,0,110,0.35)', color: '#ff006e', borderRadius: 8, fontWeight: 900, fontSize: '1rem', cursor: 'pointer', alignSelf: 'flex-end', height: 42 },
 ratioNote: { fontSize: '0.75rem', color: '#8e76ff', fontFamily: 'monospace', gridColumn: 'span 2', marginTop: -6 },
};

const TransformerForm = () => {
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
 const initialType = searchParams.get('type') || 'POWER';

 const [transformerType, setTransformerType] = useState(initialType);
 const [loading, setLoading] = useState(false);

 const [formData, setFormData] = useState({
 frequency: '50', phase: '1', core_type: 'CRGO',
 core_configuration: 'Ring Core',
 transformer_rating: '', primary_voltage: '', secondary_voltage: '', winding_type: 'Copper',
 voltage_class_kv: '', cooling_type: 'Oil Cooled', installation_type: 'Outdoor',
 burden_va: '', accuracy_class_pt: '0.5',
 });

 const [ctRatios, setCtRatios] = useState([{ primary_current: '', secondary_current: '5' }]);
 const [ctBurden, setCtBurden] = useState({ metering_va: '', protection_va: '' });
 const [ctAccuracyClass, setCtAccuracyClass] = useState({ metering: '0.5', protection: '5P10' });
 const [classifying, setClassifying] = useState(false);
 const [autoClassResult, setAutoClassResult] = useState(null);
 const [pdfSegments, setPdfSegments] = useState([]);
 const [selectedSegmentPages, setSelectedSegmentPages] = useState([]);
 const [segmentTypeOverrides, setSegmentTypeOverrides] = useState({});
 const [segmentingPdf, setSegmentingPdf] = useState(false);
 const token = localStorage.getItem('token');

 useEffect(() => { setTransformerType(initialType); }, [initialType]);

 const handleDrawingUpload = async (e) => {
   const file = e.target.files[0];
   if (!file) return;

   const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
   if (isPdf) {
     setSegmentingPdf(true);
     setPdfSegments([]);
     setSelectedSegmentPages([]);
     setSegmentTypeOverrides({});
     try {
      const res = await transformerAPI.classifyPdf(file);
       const sections = res?.data?.sections || [];
       setPdfSegments(sections);
       toast.success(`Detected ${sections.length} section(s) in PDF`);
     } catch (err) {
       toast.error(err?.response?.data?.error || 'PDF segmentation failed');
     } finally {
       setSegmentingPdf(false);
     }
     return;
   }

   setClassifying(true);
   try {
     const fd = new FormData();
     fd.append('drawing', file);
     const res = await fetch('/api/transformer/auto-classify', {
       method: 'POST',
       headers: token ? { Authorization: `Bearer ${token}` } : {},
       body: fd
     });
     const data = await res.json();
     if (data.success) {
       const classification = data.classification || {
         type: data.detected_type,
         fill_type: data.detected_type,
         confidence: data.confidence,
         scores: data.scores,
         debug: data.debug,
         warnings: data.warnings,
       };
       setAutoClassResult(classification);
       if (classification.type && classification.type !== 'UNKNOWN') {
         setTransformerType(classification.type);
         toast.success(`Auto-detected: ${classification.type} (${Math.round((classification.confidence || 0) * 100)}% confidence)`);
       }
     }
   } catch (err) {
     toast.error('Auto-classification failed');
   } finally {
     setClassifying(false);
   }
 };

 const toggleSegmentSelection = (section) => {
   const key = (section.pages || []).join(',');
   setSelectedSegmentPages((prev) =>
     prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
   );
 };

 const continueWithSelectedSection = () => {
   if (!selectedSegmentPages.length) {
     toast.error('Select at least one section to continue');
     return;
   }

  const selectedKey = selectedSegmentPages[0];
  const section = pdfSegments.find((s) => (s.pages || []).join(',') === selectedKey);
   if (!section) {
     toast.error('Selected section not found');
     return;
   }

  const correctedType = segmentTypeOverrides[selectedKey] || section.type;
   if (correctedType !== 'UNKNOWN') {
     setTransformerType(correctedType);
     setAutoClassResult({ type: correctedType, confidence: section.confidence || 0.5 });
   }

   toast.success(`Continuing with pages ${section.page_range} as ${correctedType}`);
 };

 const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
 const handleCtRatioChange = (i, f, v) => { const n=[...ctRatios]; n[i][f]=v; setCtRatios(n); };
 const addCtRatio = () => setCtRatios([...ctRatios, { primary_current: '', secondary_current: '5' }]);
 const removeCtRatio = (i) => { if (ctRatios.length > 1) setCtRatios(ctRatios.filter((_, idx) => idx !== i)); };

 const validateForm = () => {
 if (transformerType === 'POWER') {
 if (!formData.transformer_rating || !formData.primary_voltage || !formData.secondary_voltage) { toast.error('Fill all required Power Transformer fields'); return false; }
 } else if (transformerType === 'CT') {
 if (!formData.voltage_class_kv) { toast.error('Enter Voltage Class for CT'); return false; }
 if (!ctRatios[0].primary_current || !ctRatios[0].secondary_current) { toast.error('Add at least one CT ratio'); return false; }
 if (!ctBurden.metering_va || !ctBurden.protection_va) { toast.error('Fill both burden values'); return false; }
 } else if (transformerType === 'PT') {
 if (!formData.primary_voltage || !formData.secondary_voltage || !formData.burden_va) { toast.error('Fill all required PT fields'); return false; }
 }
 return true;
 };

 const handleSubmit = async (e) => {
 e.preventDefault();
 if (!validateForm()) return;
 setLoading(true);
 try {
 let payload = { transformer_type: transformerType, frequency_hz: parseInt(formData.frequency), phase: formData.phase === '1' ? 'Single Phase' : 'Three Phase', core_type: formData.core_type };
 if (transformerType === 'POWER') {
 payload = { ...payload, transformer_rating: parseFloat(formData.transformer_rating), primary_voltage: parseFloat(formData.primary_voltage), secondary_voltage: parseFloat(formData.secondary_voltage), winding_type: formData.winding_type };
 } else if (transformerType === 'CT') {
 payload = { ...payload, voltage_class_kv: parseFloat(formData.voltage_class_kv), cooling_type: formData.cooling_type, installation_type: formData.installation_type, core_configuration: formData.core_configuration, ct_ratios: ctRatios.map(r => ({ primary_current: parseFloat(r.primary_current), secondary_current: parseFloat(r.secondary_current) })), burden: { metering_va: parseFloat(ctBurden.metering_va), protection_va: parseFloat(ctBurden.protection_va) }, accuracy_class: { metering: ctAccuracyClass.metering, protection: ctAccuracyClass.protection } };
 } else if (transformerType === 'PT') {
 payload = { ...payload, primary_voltage: parseFloat(formData.primary_voltage), secondary_voltage: parseFloat(formData.secondary_voltage), voltage_ratio: parseFloat(formData.primary_voltage) / parseFloat(formData.secondary_voltage), burden_va: parseFloat(formData.burden_va), accuracy_class_pt: formData.accuracy_class_pt, cooling_type: formData.cooling_type };
 }
 await transformerAPI.calculate(payload);
 toast.success(' Transformer specification saved!');
 setTimeout(() => navigate('/history'), 1500);
 } catch (error) {
 toast.error(error.response?.data?.message || 'Failed to save specification');
 } finally {
 setLoading(false);
 }
 };

 const inputProps = (name, extra={}) => ({
 name, value: formData[name], onChange: handleInputChange,
 style: S.input,
 onFocus: e => e.target.style.borderColor='#00d9ff',
 onBlur: e => e.target.style.borderColor='rgba(0,217,255,0.2)',
 ...extra
 });

 const typeColors = { POWER: '#f59e0b', CT: '#3b82f6', PT: '#10b981' };
 const color = typeColors[transformerType] || '#00d9ff';

 return (
 <div>
 {/* Page header */}
 <div style={{ marginBottom: '2rem' }}>
 <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#00d9ff', marginBottom: 8 }}>Engineering Platform</div>
 <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
 Transformer Specification
 </h1>
 <p style={{ color: '#475569', margin: 0 }}>Configure parameters for CT, PT, or Power transformers</p>
 </div>

 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
 {/* ── Form ── */}
 <div className="card">
 <form onSubmit={handleSubmit}>
 <div style={{ marginBottom: '1rem' }}>
 <label style={S.label}>Auto-classify from Drawing</label>
 <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleDrawingUpload} style={S.input} />
 {segmentingPdf && <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 6 }}>Segmenting PDF pages...</div>}
 {classifying && <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 6 }}>Analyzing drawing...</div>}
 {autoClassResult && <div style={{ fontSize: '0.8rem', color: '#34d399', marginTop: 6 }}>Detected: {autoClassResult.type} ({Math.round((autoClassResult.confidence || 0) * 100)}%)</div>}
 </div>

 {pdfSegments.length > 0 && (
 <PdfSectionSelector
 sections={pdfSegments}
 selectedKeys={selectedSegmentPages}
 overrides={segmentTypeOverrides}
 onToggleSection={toggleSegmentSelection}
 onOverrideType={(key, value) => setSegmentTypeOverrides({ ...segmentTypeOverrides, [key]: value })}
 onContinue={continueWithSelectedSection}
 />
 )}
 {/* Type selector */}
 <div style={{ marginBottom: '1.5rem', padding: '1rem', background: `${color}0d`, border: `1px solid ${color}33`, borderRadius: 14 }}>
 <label style={{ ...S.label, color: color }}>Transformer Type *</label>
 <select value={transformerType} onChange={e => setTransformerType(e.target.value)}
 style={{ ...S.select, border: `1px solid ${color}44`, fontWeight: 700, fontSize: '1rem' }}
 onFocus={e => e.target.style.borderColor=color}
 onBlur={e => e.target.style.borderColor=`${color}44`}>
 <option value="POWER"> Power Transformer</option>
 <option value="CT"> Current Transformer (CT)</option>
 <option value="PT"> Potential Transformer (PT)</option>
 </select>
 <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 8 }}>
 {transformerType === 'POWER' && ' For voltage transformation and power distribution'}
 {transformerType === 'CT' && ' For current measurement and protection circuits'}
 {transformerType === 'PT' && ' For voltage measurement and metering'}
 </div>
 </div>

 {/* ── POWER FIELDS ── */}
 {transformerType === 'POWER' && (
 <div>
 <div style={S.grid2}>
 <div><label style={S.label}>Rating (kVA) *</label><input type="number" {...inputProps('transformer_rating', { placeholder: '100', min: '1', step: '0.01', required: true })} /></div>
 <div><label style={S.label}>Primary Voltage (V) *</label><input type="number" {...inputProps('primary_voltage', { placeholder: '11000', min: '100', required: true })} /></div>
 <div><label style={S.label}>Secondary Voltage (V) *</label><input type="number" {...inputProps('secondary_voltage', { placeholder: '415', min: '10', required: true })} /></div>
 <div><label style={S.label}>Frequency</label>
 <select {...inputProps('frequency')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="50">50 Hz</option><option value="60">60 Hz</option>
 </select>
 </div>
 <div><label style={S.label}>Phase</label>
 <select {...inputProps('phase')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="1">Single Phase</option><option value="3">Three Phase</option>
 </select>
 </div>
 <div><label style={S.label}>Core Type</label>
 <select {...inputProps('core_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="CRGO">CRGO</option><option value="Nano">Nano</option>
 </select>
 </div>
 </div>
 <div style={{ marginTop: '1rem' }}><label style={S.label}>Winding Type</label><input type="text" {...inputProps('winding_type', { placeholder: 'e.g. Copper, Aluminum' })} /></div>
 </div>
 )}

 {/* ── CT FIELDS ── */}
 {transformerType === 'CT' && (
 <div>
 <div style={S.grid2}>
 <div>
 <label style={S.label}>Voltage Class (kV) *</label>
 <input type="number" {...inputProps('voltage_class_kv', { placeholder: '33', min: '0.1', step: '0.1', required: true })} />
 <div style={S.hint}>e.g. 0.66, 11, 33, 132 kV</div>
 </div>
 <div><label style={S.label}>Frequency</label>
 <select {...inputProps('frequency')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="50">50 Hz</option><option value="60">60 Hz</option>
 </select>
 </div>
 <div><label style={S.label}>Phase</label>
 <select {...inputProps('phase')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="1">Single Phase</option><option value="3">Three Phase</option>
 </select>
 </div>
 <div><label style={S.label}>Core Configuration</label>
 <select {...inputProps('core_configuration')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="Ring Core">Ring Core</option><option value="Wound Core">Wound Core</option><option value="Bar Primary">Bar Primary</option>
 </select>
 </div>
 <div><label style={S.label}>Cooling</label>
 <select {...inputProps('cooling_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option>Oil Cooled</option><option>Dry</option><option>SF6</option><option>Air</option>
 </select>
 </div>
 <div><label style={S.label}>Installation</label>
 <select {...inputProps('installation_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option>Indoor</option><option>Outdoor</option>
 </select>
 </div>
 </div>

 {/* CT Ratios */}
 <div style={S.sectionHeader}>
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
 <span style={S.sectionTitle}>CT Ratios *</span>
 <button type="button" onClick={addCtRatio} style={S.addBtn}>+ Add Ratio</button>
 </div>
 </div>
 {ctRatios.map((ratio, i) => (
 <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'flex-end' }}>
 <div>
 <label style={S.label}>Primary (A)</label>
 <input type="number" value={ratio.primary_current} onChange={e => handleCtRatioChange(i,'primary_current',e.target.value)}
 placeholder="600" required min="1" style={S.input}
 onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'} />
 </div>
 <div>
 <label style={S.label}>Secondary (A)</label>
 <input type="number" value={ratio.secondary_current} onChange={e => handleCtRatioChange(i,'secondary_current',e.target.value)}
 placeholder="5" required min="0.1" step="0.1" style={S.input}
 onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'} />
 </div>
 {ctRatios.length > 1 && <button type="button" onClick={() => removeCtRatio(i)} style={S.removeBtn}>×</button>}
 {ratio.primary_current && ratio.secondary_current && (
 <div style={{ ...S.ratioNote }}>Ratio: {(parseFloat(ratio.primary_current)/parseFloat(ratio.secondary_current)).toFixed(2)}:1</div>
 )}
 </div>
 ))}

 {/* Burden */}
 <div style={S.sectionHeader}><span style={S.sectionTitle}>Burden *</span></div>
 <div style={S.grid2}>
 <div><label style={S.label}>Metering (VA)</label><input type="number" value={ctBurden.metering_va} onChange={e=>setCtBurden({...ctBurden,metering_va:e.target.value})} placeholder="30" required min="0.1" step="0.1" style={S.input} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'} /></div>
 <div><label style={S.label}>Protection (VA)</label><input type="number" value={ctBurden.protection_va} onChange={e=>setCtBurden({...ctBurden,protection_va:e.target.value})} placeholder="30" required min="0.1" step="0.1" style={S.input} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'} /></div>
 </div>

 {/* Accuracy */}
 <div style={S.sectionHeader}><span style={S.sectionTitle}>Accuracy Class</span></div>
 <div style={S.grid2}>
 <div><label style={S.label}>Metering</label>
 <select value={ctAccuracyClass.metering} onChange={e=>setCtAccuracyClass({...ctAccuracyClass,metering:e.target.value})} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 {['0.1','0.2','0.5','1.0'].map(v=><option key={v}>{v}</option>)}
 </select>
 </div>
 <div><label style={S.label}>Protection</label>
 <select value={ctAccuracyClass.protection} onChange={e=>setCtAccuracyClass({...ctAccuracyClass,protection:e.target.value})} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 {['5P10','5P20','10P10','10P20'].map(v=><option key={v}>{v}</option>)}
 </select>
 </div>
 </div>
 </div>
 )}

 {/* ── PT FIELDS ── */}
 {transformerType === 'PT' && (
 <div>
 <div style={S.grid2}>
 <div><label style={S.label}>Primary Voltage (V) *</label><input type="number" {...inputProps('primary_voltage', { placeholder: '11000', min: '100', required: true })} /></div>
 <div><label style={S.label}>Secondary Voltage (V) *</label><input type="number" {...inputProps('secondary_voltage', { placeholder: '110', min: '10', required: true })} /></div>
 </div>
 {formData.primary_voltage && formData.secondary_voltage && (
 <div style={{ marginTop: 8, padding: '8px 14px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8 }}>
 <span style={{ fontSize: '0.8rem', color: '#34d399', fontFamily: 'monospace', fontWeight: 700 }}>
 Ratio: {(parseFloat(formData.primary_voltage)/parseFloat(formData.secondary_voltage)).toFixed(2)}:1
 </span>
 </div>
 )}
 <div style={{ ...S.grid2, marginTop: '1rem' }}>
 <div><label style={S.label}>Burden (VA) *</label><input type="number" {...inputProps('burden_va', { placeholder: '10', min: '0.5', step: '0.5', required: true })} /></div>
 <div><label style={S.label}>Accuracy Class</label>
 <select {...inputProps('accuracy_class_pt')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 {['0.1','0.2','0.5','1.0','3.0'].map(v=><option key={v}>{v}</option>)}
 </select>
 </div>
 <div><label style={S.label}>Frequency</label>
 <select {...inputProps('frequency')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="50">50 Hz</option><option value="60">60 Hz</option>
 </select>
 </div>
 <div><label style={S.label}>Core Type</label>
 <select {...inputProps('core_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="CRGO">CRGO</option><option value="Nano">Nano</option>
 </select>
 </div>
 <div><label style={S.label}>Phase</label>
 <select {...inputProps('phase')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option value="1">Single Phase</option><option value="3">Three Phase</option>
 </select>
 </div>
 <div><label style={S.label}>Cooling</label>
 <select {...inputProps('cooling_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
 <option>Oil Cooled</option><option>Dry</option><option>SF6</option><option>Air</option>
 </select>
 </div>
 </div>
 </div>
 )}

 <div style={{ marginTop: '2rem' }}>
 <button type="submit" disabled={loading}
 style={{ width: '100%', padding: '14px', background: loading ? 'rgba(0,217,255,0.25)' : `linear-gradient(135deg, ${color}, ${color}cc)`, color: loading ? '#a5b4fc' : '#0a0e27', fontWeight: 900, fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em', border: 'none', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: `0 0 30px ${color}44`, transition: 'all 0.3s' }}>
 {loading ? (
 <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
 <span className="spinner" />Saving...
 </span>
 ) : `Save ${transformerType} Specification →`}
 </button>
 </div>
 </form>
 </div>

 {/* ── Preview & Tips ── */}
 <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
 {/* Info card */}
 <div className="card">
 <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.25rem' }}>
 <div style={{ width: 44, height: 44, background: `linear-gradient(135deg, ${color}, ${color}88)`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', boxShadow: `0 0 20px ${color}44` }}>
 {transformerType === 'POWER' ? '' : transformerType === 'CT' ? '' : ''}
 </div>
 <div>
 <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color }}>{transformerType} Transformer</div>
 <div style={{ fontWeight: 700, color: '#e0e7ff' }}>
 {transformerType === 'POWER' ? 'Power Transformer' : transformerType === 'CT' ? 'Current Transformer' : 'Potential Transformer'}
 </div>
 </div>
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
 {(transformerType === 'POWER' ? [
 'Converts voltage for power transmission', 'Enter rating in kVA', 'Specify primary & secondary voltages', 'Choose core type & winding material',
 ] : transformerType === 'CT' ? [
 'CT secondary must NEVER be open-circuited', 'Multiple ratio configurations supported', 'Burden = load on secondary', 'Lower accuracy class = higher precision',
 ] : [
 'Steps down high voltage for metering', 'Secondary is usually 110V or 63.5V', 'Burden is the connected load in VA', 'Accuracy class 0.1 is most precise',
 ]).map((tip, i) => (
 <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
 <span style={{ color, fontWeight: 900, marginTop: 1, flexShrink: 0 }}>→</span>
 <span style={{ color: '#64748b', fontSize: '0.88rem', lineHeight: 1.5 }}>{tip}</span>
 </div>
 ))}
 </div>
 </div>

 {/* 3D Preview */}
 <div className="card">
 <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8e76ff', marginBottom: '1rem' }}>3D Preview</div>
 <TransformerModel type={transformerType} dimensions={
 transformerType === 'CT' ? { primary_current: parseFloat(ctRatios[0]?.primary_current)||600, secondary_current: parseFloat(ctRatios[0]?.secondary_current)||5 }
 : transformerType === 'PT' ? { primary_voltage: parseFloat(formData.primary_voltage)||11000, secondary_voltage: parseFloat(formData.secondary_voltage)||110 }
 : { rating: parseFloat(formData.transformer_rating)||100, primary_voltage: parseFloat(formData.primary_voltage)||11000, secondary_voltage: parseFloat(formData.secondary_voltage)||415 }
 } />
 </div>

 <div style={{ textAlign: 'center', paddingTop: 8 }}>
 <Link to="/history" style={{ color: '#00d9ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
 View History →
 </Link>
 </div>
 </div>
 </div>
 </div>
 );
};

export default TransformerForm;