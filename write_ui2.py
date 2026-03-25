import os

BASE = '/Users/jayvedrajkotkar/Desktop/Advent/client/src'
PAGES = os.path.join(BASE, 'pages')

# ─────────────────────────────────────────────
# INDEX.CSS  (full dark rewrite)
# ─────────────────────────────────────────────
index_css = """\
@tailwind base;
@tailwind components;
@tailwind utilities;

/* ── BASE ─────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; }

html { scroll-behavior: smooth; }

body {
  margin: 0;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #0a0e27 0%, #050811 100%);
  color: #e0e7ff;
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}

/* ── SCROLLBAR ──────────────────────────────── */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: #0a0e27; }
::-webkit-scrollbar-thumb { background: #1a1f3a; border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: #00d9ff44; }

/* ── CARD ───────────────────────────────────── */
.card {
  background: rgba(26, 31, 58, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid #1a1f3a;
  border-radius: 20px;
  padding: 1.75rem;
  box-shadow: 0 4px 20px rgba(0,0,0,0.35);
  transition: border-color 0.3s, box-shadow 0.3s;
}
.card:hover { border-color: rgba(0,217,255,0.25); }

.card-header {
  font-size: 1.15rem;
  font-weight: 800;
  color: #e0e7ff;
  margin: 0 0 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #1a1f3a;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-size: 0.9rem;
}

/* ── FORM INPUTS ─────────────────────────────── */
.form-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #a5b4fc;
  margin-bottom: 6px;
}

.form-input {
  width: 100%;
  padding: 11px 14px;
  background: rgba(10, 14, 39, 0.85);
  border: 1px solid rgba(0, 217, 255, 0.2);
  border-radius: 10px;
  color: #e0e7ff;
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  font-family: inherit;
}
.form-input::placeholder { color: #334155; }
.form-input:focus {
  border-color: #00d9ff;
  box-shadow: 0 0 0 3px rgba(0,217,255,0.12);
}
.form-input:disabled { opacity: 0.5; cursor: not-allowed; }

select.form-input option {
  background: #0a0e27;
  color: #e0e7ff;
}

/* ── BUTTONS ─────────────────────────────────── */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 10px;
  font-size: 0.82rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  cursor: pointer;
  border: none;
  transition: all 0.25s;
  text-decoration: none;
  white-space: nowrap;
}

.btn-primary {
  background: linear-gradient(135deg, #00d9ff, #8e76ff);
  color: #0a0e27;
  box-shadow: 0 0 20px rgba(0,217,255,0.25);
}
.btn-primary:hover {
  box-shadow: 0 0 35px rgba(0,217,255,0.45);
  transform: translateY(-1px);
}

.btn-secondary {
  background: rgba(0,217,255,0.08);
  color: #00d9ff;
  border: 1px solid rgba(0,217,255,0.3);
}
.btn-secondary:hover {
  background: rgba(0,217,255,0.16);
  border-color: #00d9ff;
}

.btn-danger {
  background: rgba(255,0,110,0.12);
  color: #ff006e;
  border: 1px solid rgba(255,0,110,0.3);
}
.btn-danger:hover {
  background: #ff006e;
  color: white;
  border-color: #ff006e;
}

.btn:disabled, .btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.btn-sm { padding: 6px 12px; font-size: 0.75rem; }

/* ── NAVBAR ──────────────────────────────────── */
.navbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(5, 8, 17, 0.85);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid #1a1f3a;
  box-shadow: 0 4px 30px rgba(0,0,0,0.4);
}

/* ── TABLE ───────────────────────────────────── */
.table-container {
  overflow-x: auto;
  border-radius: 12px;
  border: 1px solid #1a1f3a;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}

.table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #00d9ff;
  background: rgba(0,217,255,0.06);
  border-bottom: 1px solid #1a1f3a;
  white-space: nowrap;
}

.table td {
  padding: 12px 16px;
  color: #a5b4fc;
  border-bottom: 1px solid rgba(26,31,58,0.8);
  vertical-align: middle;
}

.table tr:hover td { background: rgba(0,217,255,0.04); color: #e0e7ff; }
.table tr:last-child td { border-bottom: none; }

/* ── BADGES ──────────────────────────────────── */
.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 50px;
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.badge-ct {
  background: rgba(59,130,246,0.15);
  color: #60a5fa;
  border: 1px solid rgba(59,130,246,0.35);
}

.badge-pt {
  background: rgba(16,185,129,0.15);
  color: #34d399;
  border: 1px solid rgba(16,185,129,0.35);
}

.badge-power {
  background: rgba(245,158,11,0.15);
  color: #fbbf24;
  border: 1px solid rgba(245,158,11,0.35);
}

/* ── RESULT ITEMS ─────────────────────────────── */
.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.result-item {
  background: rgba(10,14,39,0.7);
  border: 1px solid #1a1f3a;
  border-radius: 14px;
  padding: 1rem 1.25rem;
  text-align: center;
  transition: all 0.25s;
}
.result-item:hover {
  border-color: rgba(0,217,255,0.4);
  transform: translateY(-2px);
}

.result-value {
  font-size: 1.5rem;
  font-weight: 900;
  background: linear-gradient(135deg, #00d9ff, #8e76ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  line-height: 1.2;
}

.result-label {
  color: #475569;
  font-size: 0.75rem;
  margin-top: 6px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* ── TABS ────────────────────────────────────── */
.tab-btn {
  padding: 8px 18px;
  border-radius: 10px;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s;
}
.tab-btn-active {
  background: linear-gradient(135deg, #00d9ff, #8e76ff);
  color: #0a0e27;
  border-color: transparent;
  box-shadow: 0 0 20px rgba(0,217,255,0.25);
}
.tab-btn-inactive {
  background: rgba(26,31,58,0.5);
  color: #64748b;
  border-color: #1a1f3a;
}
.tab-btn-inactive:hover { color: #a5b4fc; border-color: #334155; }

/* ── LOADING SPINNER ─────────────────────────── */
.spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(0,217,255,0.2);
  border-top-color: #00d9ff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ── PAGINATION ──────────────────────────────── */
.pagination-btn {
  padding: 8px 18px;
  border-radius: 10px;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid rgba(0,217,255,0.25);
  background: rgba(26,31,58,0.5);
  color: #64748b;
  transition: all 0.2s;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.pagination-btn:hover:not(:disabled) { border-color: #00d9ff; color: #00d9ff; }
.pagination-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.pagination-btn-active { color: #00d9ff; border-color: #00d9ff; background: rgba(0,217,255,0.08); }

/* ── SECTION HEADER ──────────────────────────── */
.section-tag {
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: #00d9ff;
  margin-bottom: 6px;
}

/* ── UTILS ────────────────────────────────────── */
.hidden-mobile { display: flex !important; }
.show-mobile { display: none !important; }

@media (max-width: 768px) {
  .hidden-mobile { display: none !important; }
  .show-mobile { display: flex !important; }
  .card { padding: 1.25rem; }
}

/* ── GLOW ANIMATIONS ────────────────────────── */
@keyframes glow-pulse {
  0%, 100% { box-shadow: 0 0 20px rgba(0,217,255,0.2); }
  50% { box-shadow: 0 0 40px rgba(0,217,255,0.5); }
}

.glow { animation: glow-pulse 2s ease-in-out infinite; }
"""

# ─────────────────────────────────────────────
# TRANSFORMER FORM  (dark redesign, preserve all logic)
# ─────────────────────────────────────────────
transformer_form = r"""import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { transformerAPI } from '../services/api';
import { toast } from 'react-toastify';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';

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
    transformer_rating: '', primary_voltage: '', secondary_voltage: '', winding_type: 'Copper',
    voltage_class_kv: '', cooling_type: 'Oil Cooled', installation_type: 'Outdoor',
    burden_va: '', accuracy_class_pt: '0.5',
  });

  const [ctRatios, setCtRatios] = useState([{ primary_current: '', secondary_current: '5' }]);
  const [ctBurden, setCtBurden] = useState({ metering_va: '', protection_va: '' });
  const [ctAccuracyClass, setCtAccuracyClass] = useState({ metering: '0.5', protection: '5P10' });

  useEffect(() => { setTransformerType(initialType); }, [initialType]);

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
        payload = { ...payload, voltage_class_kv: parseFloat(formData.voltage_class_kv), cooling_type: formData.cooling_type, installation_type: formData.installation_type, ct_ratios: ctRatios.map(r => ({ primary_current: parseFloat(r.primary_current), secondary_current: parseFloat(r.secondary_current) })), burden: { metering_va: parseFloat(ctBurden.metering_va), protection_va: parseFloat(ctBurden.protection_va) }, accuracy_class: { metering: ctAccuracyClass.metering, protection: ctAccuracyClass.protection } };
      } else if (transformerType === 'PT') {
        payload = { ...payload, primary_voltage: parseFloat(formData.primary_voltage), secondary_voltage: parseFloat(formData.secondary_voltage), voltage_ratio: parseFloat(formData.primary_voltage) / parseFloat(formData.secondary_voltage), burden_va: parseFloat(formData.burden_va), accuracy_class_pt: formData.accuracy_class_pt, cooling_type: formData.cooling_type };
      }
      await transformerAPI.calculate(payload);
      toast.success('✅ Transformer specification saved!');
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
            {/* Type selector */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: `${color}0d`, border: `1px solid ${color}33`, borderRadius: 14 }}>
              <label style={{ ...S.label, color: color }}>Transformer Type *</label>
              <select value={transformerType} onChange={e => setTransformerType(e.target.value)}
                style={{ ...S.select, border: `1px solid ${color}44`, fontWeight: 700, fontSize: '1rem' }}
                onFocus={e => e.target.style.borderColor=color}
                onBlur={e => e.target.style.borderColor=`${color}44`}>
                <option value="POWER">⚡ Power Transformer</option>
                <option value="CT">🔄 Current Transformer (CT)</option>
                <option value="PT">📡 Potential Transformer (PT)</option>
              </select>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 8 }}>
                {transformerType === 'POWER' && '⚡ For voltage transformation and power distribution'}
                {transformerType === 'CT' && '🔄 For current measurement and protection circuits'}
                {transformerType === 'PT' && '📡 For voltage measurement and metering'}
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
                  <div><label style={S.label}>Core Type</label>
                    <select {...inputProps('core_type')} style={S.select} onFocus={e=>e.target.style.borderColor='#00d9ff'} onBlur={e=>e.target.style.borderColor='rgba(0,217,255,0.2)'}>
                      <option value="CRGO">CRGO</option><option value="Nano">Nano</option>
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
                {transformerType === 'POWER' ? '⚡' : transformerType === 'CT' ? '🔄' : '📡'}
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
"""

# ─────────────────────────────────────────────
# RESULT PAGE
# ─────────────────────────────────────────────
result_page = r"""import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { transformerAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';

const InfoRow = ({ label, value, accent }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(26,31,58,0.8)' }}>
    <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>{label}</span>
    <span style={{ fontWeight: 800, fontSize: '0.95rem', color: accent || '#e0e7ff' }}>{value}</span>
  </div>
);

const ResultCard = ({ label, value, color }) => (
  <div style={{ background: 'rgba(10,14,39,0.7)', border: `1px solid ${color || '#1a1f3a'}`, borderRadius: 14, padding: '1.25rem', textAlign: 'center', transition: 'all 0.25s' }}
    onMouseEnter={e => { e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow=`0 8px 30px ${color||'#00d9ff'}33`; }}
    onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none'; }}>
    <div style={{ fontSize: '1.6rem', fontWeight: 900, background: `linear-gradient(135deg, ${color||'#00d9ff'}, ${color||'#8e76ff'}88)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{value}</div>
    <div style={{ color: '#475569', fontSize: '0.72rem', marginTop: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
  </div>
);

const ResultPage = () => {
  const { id } = useParams();
  const [transformer, setTransformer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTransformer = async () => {
      try {
        const response = await transformerAPI.getById(id);
        setTransformer(response.data.data);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to load transformer';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    };
    id ? fetchTransformer() : (setError('No ID provided'), setLoading(false));
  }, [id]);

  const generatePDF = () => {
    const doc = new jsPDF();
    const t = transformer;
    doc.setFontSize(20); doc.setTextColor(37, 99, 235);
    doc.text(`${t.type} Design Specification`, 105, 20, { align: 'center' });
    doc.setFontSize(10); doc.setTextColor(100);
    doc.text(`Generated on ${new Date().toLocaleString()}`, 105, 28, { align: 'center' });
    doc.setFontSize(14); doc.setTextColor(0); doc.text('Input Parameters', 14, 45);
    const inputParams = t.type === 'CT'
      ? [['Primary Current', `${t.input_parameters.primary_current} A`],['Secondary Current', `${t.input_parameters.secondary_current} A`],['Burden', `${t.input_parameters.burden} VA`],['Accuracy Class', t.input_parameters.accuracy_class]]
      : [['Primary Voltage', `${t.input_parameters.primary_voltage} V`],['Secondary Voltage', `${t.input_parameters.secondary_voltage} V`],['Burden', `${t.input_parameters.burden} VA`],['Accuracy Class', t.input_parameters.accuracy_class]];
    doc.autoTable({ startY: 50, head: [['Parameter', 'Value']], body: inputParams, theme: 'striped', headStyles: { fillColor: [37, 99, 235] } });
    const y = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14); doc.text('Calculated Parameters', 14, y);
    const calcParams = t.type === 'CT'
      ? [['Current Ratio', `${t.calculated_parameters.current_ratio}:1`],['Rated VA', `${t.calculated_parameters.rated_va} VA`],['Efficiency', `${t.calculated_parameters.efficiency_percent}%`],['Core Losses', `${t.calculated_parameters.core_losses_w} W`],['Copper Losses', `${t.calculated_parameters.copper_losses_w} W`],['Total Losses', `${t.calculated_parameters.total_losses_w} W`]]
      : [['Voltage Ratio', `${t.calculated_parameters.voltage_ratio}:1`],['Rated VA', `${t.calculated_parameters.rated_va} VA`],['Voltage Regulation', `${t.calculated_parameters.voltage_regulation_percent}%`],['Core Losses', `${t.calculated_parameters.core_losses_w} W`],['Copper Losses', `${t.calculated_parameters.copper_losses_w} W`],['Total Losses', `${t.calculated_parameters.total_losses_w} W`]];
    doc.autoTable({ startY: y + 5, head: [['Parameter', 'Value']], body: calcParams, theme: 'striped', headStyles: { fillColor: [16, 185, 129] } });
    doc.setFontSize(8); doc.setTextColor(150);
    doc.text('Generated by TransformerCalc Platform', 105, 280, { align: 'center' });
    doc.save(`${t.type}_design_${id}.pdf`);
    toast.success('PDF downloaded!');
  };

  if (loading) return <Loading />;

  if (error || !transformer) return (
    <div style={{ textAlign: 'center', padding: '6rem 0' }}>
      <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>⚠️</div>
      <h2 style={{ color: '#e0e7ff', marginBottom: '0.5rem' }}>{error || 'Transformer Not Found'}</h2>
      <p style={{ color: '#475569', marginBottom: '2rem' }}>There was an error loading the transformer data.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <Link to="/dashboard" className="btn btn-primary">Dashboard</Link>
        <Link to="/history" className="btn btn-secondary">History</Link>
      </div>
    </div>
  );

  const t = transformer;
  const prediction = t.predictions?.[0] || null;
  const type = t.type || t.transformer_type;
  const typeColor = type === 'CT' ? '#3b82f6' : type === 'PT' ? '#10b981' : '#f59e0b';

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ background: `${typeColor}22`, color: typeColor, border: `1px solid ${typeColor}55`, borderRadius: 50, padding: '4px 14px', fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{type}</span>
            <span style={{ fontSize: '0.75rem', color: '#334155', fontFamily: 'monospace' }}>#{id}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Calculation Results
          </h1>
          <p style={{ color: '#475569', margin: 0 }}>{new Date(t.created_at).toLocaleString()}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={generatePDF} className="btn btn-primary">📄 Download PDF</button>
          <Link to="/new-calculation" className="btn btn-secondary">+ New Calc</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Left: Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Input Params */}
          <div className="card">
            <div className="card-header">Input Parameters</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {type === 'CT' ? [
                ['Primary Current', `${t.input_parameters?.primary_current || 'N/A'} A`, '#3b82f6'],
                ['Secondary Current', `${t.input_parameters?.secondary_current || 'N/A'} A`, '#3b82f6'],
                ['Burden', `${t.input_parameters?.burden || 'N/A'} VA`, '#00d9ff'],
                ['Accuracy Class', t.input_parameters?.accuracy_class || 'N/A', '#8e76ff'],
              ] : type === 'PT' ? [
                ['Primary Voltage', `${(t.input_parameters?.primary_voltage||'N/A').toLocaleString()} V`, '#10b981'],
                ['Secondary Voltage', `${t.input_parameters?.secondary_voltage || 'N/A'} V`, '#10b981'],
                ['Burden', `${t.input_parameters?.burden || 'N/A'} VA`, '#00d9ff'],
                ['Accuracy Class', t.input_parameters?.accuracy_class || 'N/A', '#8e76ff'],
              ] : [
                ['Rating', `${t.transformer_rating || 'N/A'} kVA`, '#f59e0b'],
                ['Primary', `${(t.primary_voltage||'N/A').toLocaleString()} V`, '#f59e0b'],
                ['Secondary', `${t.secondary_voltage || 'N/A'} V`, '#f59e0b'],
                ['Phase', t.input_parameters?.phase || 'N/A', '#8e76ff'],
              ].map(([label, value, color]) => <ResultCard key={label} label={label} value={value} color={color} />)}
            </div>
          </div>

          {/* Calculated */}
          <div className="card">
            <div className="card-header">Calculated Parameters</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {type === 'CT' ? [
                [`${t.calculated_parameters?.current_ratio||'N/A'}:1`, 'Current Ratio', '#00d9ff'],
                [`${t.calculated_parameters?.rated_va||'N/A'} VA`, 'Rated VA', '#8e76ff'],
                [`${t.calculated_parameters?.efficiency_percent||'N/A'}%`, 'Efficiency', '#10b981'],
                [`${t.calculated_parameters?.core_losses_w||'N/A'} W`, 'Core Losses', '#f59e0b'],
                [`${t.calculated_parameters?.copper_losses_w||'N/A'} W`, 'Copper Losses', '#f59e0b'],
                [`${t.calculated_parameters?.total_losses_w||'N/A'} W`, 'Total Losses', '#ef4444'],
              ] : type === 'PT' ? [
                [`${t.calculated_parameters?.voltage_ratio||'N/A'}:1`, 'Voltage Ratio', '#00d9ff'],
                [`${t.calculated_parameters?.rated_va||'N/A'} VA`, 'Rated VA', '#8e76ff'],
                [`${t.calculated_parameters?.voltage_regulation_percent||'N/A'}%`, 'Voltage Reg.', '#10b981'],
                [`${t.calculated_parameters?.core_losses_w||'N/A'} W`, 'Core Losses', '#f59e0b'],
                [`${t.calculated_parameters?.copper_losses_w||'N/A'} W`, 'Copper Losses', '#f59e0b'],
                [`${t.calculated_parameters?.total_losses_w||'N/A'} W`, 'Total Losses', '#ef4444'],
              ] : [
                [`${t.calculated_parameters?.turns_ratio||'N/A'}:1`, 'Turns Ratio', '#00d9ff'],
                [`${t.calculated_parameters?.core_area_sqm||'N/A'}`, 'Core Area (m²)', '#8e76ff'],
                [`${t.calculated_parameters?.efficiency_percent||'N/A'}%`, 'Efficiency', '#10b981'],
                [`${t.calculated_parameters?.total_losses_w||'N/A'} W`, 'Total Losses', '#ef4444'],
              ].map(([value, label, color]) => <ResultCard key={label} label={label} value={value} color={color} />)}
            </div>
          </div>

          {/* ML Predictions */}
          <div className="card">
            <div className="card-header">ML Predicted Errors</div>
            {prediction ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <ResultCard label="Phase Error" value={`${prediction.phase_error.toFixed(6)}°`} color="#ef4444" />
                <ResultCard label="Ratio Error" value={`${prediction.ratio_error.toFixed(6)}%`} color="#ef4444" />
              </div>
            ) : (
              <p style={{ color: '#334155', textAlign: 'center', padding: '1.5rem 0', margin: 0 }}>Predictions not available for this type</p>
            )}
          </div>
        </div>

        {/* Right: 3D + Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div className="card-header">3D Model</div>
            <TransformerModel
              type={type}
              dimensions={type === 'CT' ? { primary_current: t.input_parameters?.primary_current||600, secondary_current: t.input_parameters?.secondary_current||5 }
                : type === 'PT' ? { primary_voltage: t.input_parameters?.primary_voltage||11000, secondary_voltage: t.input_parameters?.secondary_voltage||110 }
                : { rating: t.transformer_rating||100, primary_voltage: t.primary_voltage||11000, secondary_voltage: t.secondary_voltage||415 }} />
          </div>

          <div className="card">
            <div className="card-header">Summary</div>
            <InfoRow label="Type" value={type === 'CT' ? 'Current Transformer' : type === 'PT' ? 'Potential Transformer' : 'Power Transformer'} accent={typeColor} />
            <InfoRow label="Rating" value={`${t.calculated_parameters?.rated_va || t.transformer_rating || 'N/A'} ${t.type === 'POWER' ? 'kVA' : 'VA'}`} />
            <InfoRow label="Ratio" value={type === 'CT' ? `${t.calculated_parameters?.current_ratio||'N/A'}:1` : type === 'PT' ? `${t.calculated_parameters?.voltage_ratio||'N/A'}:1` : `${t.calculated_parameters?.turns_ratio||'N/A'}:1`} />
            <InfoRow label="Total Losses" value={`${t.calculated_parameters?.total_losses_w || 'N/A'} W`} />
            <InfoRow label="Created" value={new Date(t.created_at).toLocaleDateString()} />
          </div>

          <div style={{ textAlign: 'center', marginTop: 8 }}>
            <Link to="/history" style={{ color: '#64748b', fontWeight: 700, textDecoration: 'none', fontSize: '0.85rem' }}>
              ← Back to History
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultPage;
"""

# ─────────────────────────────────────────────
# ADMIN PANEL
# ─────────────────────────────────────────────
admin_panel = r"""import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { toast } from 'react-toastify';
import Loading from '../components/Loading';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [transformers, setTransformers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });

  useEffect(() => { fetchData(); }, [activeTab, pagination.page]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const r = await adminAPI.getStats();
        setStats(r.data.data);
      } else if (activeTab === 'users') {
        const r = await adminAPI.getUsers(pagination.page, pagination.limit);
        setUsers(r.data.data.users);
        setPagination(r.data.data.pagination);
      } else if (activeTab === 'transformers') {
        const r = await adminAPI.getAllTransformers(pagination.page, pagination.limit);
        setTransformers(r.data.data.transformers);
        setPagination(r.data.data.pagination);
      }
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to fetch data'); }
    finally { setLoading(false); }
  };

  const handleRoleChange = async (userId, newRole) => {
    try { await adminAPI.updateUserRole(userId, newRole); toast.success('Role updated'); fetchData(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed to update role'); }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Delete this user?')) return;
    try { await adminAPI.deleteUser(userId); toast.success('User deleted'); fetchData(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed to delete user'); }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'transformers', label: 'Transformers', icon: '⚡' },
  ];

  if (loading && !stats && activeTab === 'overview') return <Loading />;

  const typeColor = (t) => t === 'CT' ? '#3b82f6' : t === 'PT' ? '#10b981' : '#f59e0b';

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#ff006e', marginBottom: 8 }}>🛡️ Administrator Access</div>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Admin Panel</h1>
        <p style={{ color: '#475569', margin: 0 }}>Manage users, transformers, and system settings</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => { setActiveTab(tab.id); setPagination(p => ({ ...p, page: 1 })); }}
            style={{ padding: '9px 20px', borderRadius: 10, fontWeight: 800, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer', border: '1px solid transparent', transition: 'all 0.2s',
              ...(activeTab === tab.id
                ? { background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', color: '#0a0e27', borderColor: 'transparent', boxShadow: '0 0 20px rgba(0,217,255,0.25)' }
                : { background: 'rgba(26,31,58,0.5)', color: '#64748b', borderColor: '#1a1f3a' }
              )
            }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
          {[
            { value: stats.users.total, label: 'Total Users', icon: '👥', color: '#00d9ff' },
            { value: stats.transformers.total, label: 'Total Calculations', icon: '📊', color: '#8e76ff' },
            { value: stats.transformers.ct_count, label: 'CT Calculations', icon: '⚡', color: '#3b82f6' },
            { value: stats.transformers.pt_count, label: 'PT Calculations', icon: '📡', color: '#10b981' },
          ].map(s => (
            <div key={s.label} style={{ background: 'rgba(26,31,58,0.6)', backdropFilter: 'blur(12px)', border: `1px solid ${s.color}33`, borderRadius: 20, padding: '1.75rem', textAlign: 'center', transition: 'all 0.3s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor=s.color; e.currentTarget.style.transform='translateY(-4px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor=`${s.color}33`; e.currentTarget.style.transform='none'; }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>{s.icon}</div>
              <div style={{ fontSize: '2.8rem', fontWeight: 900, background: `linear-gradient(135deg, ${s.color}, ${s.color}88)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{s.value}</div>
              <div style={{ color: '#64748b', fontSize: '0.82rem', marginTop: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Users */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">User Management</div>
          {loading ? <Loading /> : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td style={{ fontFamily: 'monospace', color: '#334155' }}>#{user.id}</td>
                        <td style={{ fontWeight: 700, color: '#e0e7ff' }}>{user.name}</td>
                        <td style={{ color: '#64748b' }}>{user.email}</td>
                        <td>
                          <select value={user.role} onChange={e => handleRoleChange(user.id, e.target.value)}
                            style={{ padding: '5px 10px', background: 'rgba(10,14,39,0.8)', border: '1px solid #1a1f3a', borderRadius: 8, color: '#e0e7ff', fontSize: '0.8rem', cursor: 'pointer' }}>
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td style={{ color: '#475569' }}>{new Date(user.created_at).toLocaleDateString()}</td>
                        <td>
                          <button onClick={() => handleDeleteUser(user.id)}
                            style={{ background: 'none', border: 'none', color: '#ff006e', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}
                            onMouseEnter={e => e.target.style.textDecoration='underline'}
                            onMouseLeave={e => e.target.style.textDecoration='none'}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination.pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: '1.5rem' }}>
                  <button onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))} disabled={pagination.page === 1} className="pagination-btn">← Prev</button>
                  <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>Page {pagination.page} of {pagination.pages}</span>
                  <button onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))} disabled={pagination.page === pagination.pages} className="pagination-btn">Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Transformers */}
      {activeTab === 'transformers' && (
        <div className="card">
          <div className="card-header">All Calculations</div>
          {loading ? <Loading /> : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr><th>ID</th><th>Type</th><th>Rating</th><th>User</th><th>Created</th></tr>
                  </thead>
                  <tbody>
                    {transformers.map(t => (
                      <tr key={t.id}>
                        <td style={{ fontFamily: 'monospace', color: '#334155' }}>#{t.id}</td>
                        <td>
                          <span style={{ background: `${typeColor(t.type)}22`, color: typeColor(t.type), border: `1px solid ${typeColor(t.type)}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{t.type}</span>
                        </td>
                        <td style={{ fontFamily: 'monospace', color: '#a5b4fc' }}>
                          {t.type === 'CT' ? `${t.input_parameters?.primary_current||'N/A'}A/${t.input_parameters?.secondary_current||'N/A'}A`
                            : `${(t.input_parameters?.primary_voltage||0).toLocaleString()}V/${t.input_parameters?.secondary_voltage||'N/A'}V`}
                        </td>
                        <td style={{ color: '#64748b' }}>{t.created_by_name || 'Unknown'}</td>
                        <td style={{ color: '#475569' }}>{new Date(t.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination.pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: '1.5rem' }}>
                  <button onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))} disabled={pagination.page === 1} className="pagination-btn">← Prev</button>
                  <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>Page {pagination.page} of {pagination.pages}</span>
                  <button onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))} disabled={pagination.page === pagination.pages} className="pagination-btn">Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
"""

files = {
    'index.css': index_css,
    'pages/TransformerForm.jsx': transformer_form,
    'pages/ResultPage.jsx': result_page,
    'pages/AdminPanel.jsx': admin_panel,
}

for rel_path, content in files.items():
    full = os.path.join(BASE, rel_path)
    with open(full, 'w') as f:
        f.write(content)
    print(f'✅ {rel_path}')

print('\n🎉 Phase 2 complete!')
