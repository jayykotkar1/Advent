import os

BASE = '/Users/jayvedrajkotkar/Desktop/Advent/client/src'

# ─────────────────────────────────────────────
# HISTORY PAGE
# ─────────────────────────────────────────────
history = r"""import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { transformerAPI, quotationAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';

const tc = (t) => t === 'CT' ? '#3b82f6' : t === 'PT' ? '#10b981' : '#f59e0b';

const History = () => {
  const [transformers, setTransformers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [viewMode, setViewMode] = useState('transformers');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState('table');

  useEffect(() => {
    viewMode === 'transformers' ? fetchHistory() : fetchQuotations();
  }, [pagination.page, filter, viewMode]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const type = filter === 'all' ? null : filter;
      const r = await transformerAPI.getHistory(pagination.page, pagination.limit, type);
      setTransformers(r.data.data.transformers);
      setPagination(r.data.data.pagination);
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to fetch history'); }
    finally { setLoading(false); }
  };

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const r = await quotationAPI.getQuotations(pagination.page, pagination.limit);
      setQuotations(r.data.data.quotations);
      setPagination(r.data.data.pagination);
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to fetch quotations'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this calculation?')) return;
    try { await transformerAPI.delete(id); toast.success('Deleted'); fetchHistory(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed to delete'); }
  };

  const handleDeleteQuotation = async (id) => {
    if (!window.confirm('Delete this quotation?')) return;
    try { await quotationAPI.deleteQuotation(id); toast.success('Deleted'); fetchQuotations(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed to delete'); }
  };

  const downloadTransformerPDF = async (id) => {
    try {
      const r = await transformerAPI.getById(id);
      const t = r.data.data;
      const doc = new jsPDF();
      doc.setFontSize(16); doc.text(`Transformer Specification - ${t.type}`, 14, 20);
      doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
      const specData = [];
      if (t.type === 'POWER') { specData.push(['Rating', `${t.transformer_rating} kVA`], ['Primary', `${t.primary_voltage} V`], ['Secondary', `${t.secondary_voltage} V`]); }
      else if (t.type === 'CT' && t.ct_ratios?.[0]) { specData.push(['Ratio', `${t.ct_ratios[0].primary_current}A → ${t.ct_ratios[0].secondary_current}A`]); }
      else if (t.type === 'PT') { specData.push(['Primary', `${t.primary_voltage} V`], ['Secondary', `${t.secondary_voltage} V`]); }
      specData.push(['Created', new Date(t.created_at).toLocaleString()]);
      doc.autoTable({ startY: 35, head: [['Parameter', 'Value']], body: specData, theme: 'striped' });
      doc.save(`Transformer_${t.type}_${id}.pdf`);
      toast.success('PDF downloaded!');
    } catch { toast.error('Failed to download PDF'); }
  };

  const getTransformerRating = (t) => {
    const type = t.transformer_type || t.type;
    if (type === 'POWER') return `${t.transformer_rating || 'N/A'} kVA`;
    if (type === 'CT') {
      if (t.ct_ratios?.[0]) return `${t.ct_ratios[0].primary_current}A → ${t.ct_ratios[0].secondary_current}A`;
      return t.input_parameters ? `${t.input_parameters.primary_current||'N/A'}A → ${t.input_parameters.secondary_current||'N/A'}A` : 'N/A';
    }
    if (type === 'PT') return t.primary_voltage ? `${t.primary_voltage.toLocaleString()}V → ${t.secondary_voltage}V` : t.input_parameters ? `${(t.input_parameters.primary_voltage||0).toLocaleString()}V → ${t.input_parameters.secondary_voltage||'N/A'}V` : 'N/A';
    return 'N/A';
  };

  const getBurden = (t) => {
    const type = t.transformer_type || t.type;
    if (type === 'CT') return t.burden ? `M:${t.burden.metering_va||0} P:${t.burden.protection_va||0} VA` : t.input_parameters?.burden ? `${t.input_parameters.burden} VA` : 'N/A';
    if (type === 'PT') return t.burden_va ? `${t.burden_va} VA` : t.input_parameters?.burden ? `${t.input_parameters.burden} VA` : 'N/A';
    if (type === 'POWER') return t.primary_voltage ? `${t.primary_voltage}V / ${t.secondary_voltage}V` : 'N/A';
    return 'N/A';
  };

  const getAccuracy = (t) => {
    const type = t.transformer_type || t.type;
    if (type === 'CT') return t.accuracy_class ? `${t.accuracy_class.metering||''}/${t.accuracy_class.protection||''}` : t.input_parameters?.accuracy_class ? `Class ${t.input_parameters.accuracy_class}` : 'N/A';
    if (type === 'PT') return t.accuracy_class_pt ? `Class ${t.accuracy_class_pt}` : t.input_parameters?.accuracy_class ? `Class ${t.input_parameters.accuracy_class}` : 'N/A';
    if (type === 'POWER') return t.phase || 'N/A';
    return 'N/A';
  };

  const filteredTransformers = transformers.filter(t => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const type = (t.transformer_type || t.type || '').toLowerCase();
    const rating = getTransformerRating(t).toLowerCase();
    return type.includes(q) || rating.includes(q);
  });

  const tabStyle = (active) => ({
    padding: '10px 24px', borderRadius: 10, fontWeight: 800, fontSize: '0.82rem',
    textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer',
    border: '1px solid transparent', transition: 'all 0.2s',
    ...(active
      ? { background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', color: '#0a0e27', boxShadow: '0 0 20px rgba(0,217,255,0.25)' }
      : { background: 'rgba(26,31,58,0.5)', color: '#64748b', borderColor: '#1a1f3a' })
  });

  const filterStyle = (active, color) => ({
    padding: '7px 16px', borderRadius: 8, fontWeight: 800, fontSize: '0.78rem',
    textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer',
    border: `1px solid ${active ? color : '#1a1f3a'}`,
    background: active ? `${color}22` : 'rgba(26,31,58,0.3)',
    color: active ? color : '#475569', transition: 'all 0.2s',
  });

  const inputStyle = { padding: '10px 16px', background: 'rgba(10,14,39,0.85)', border: '1px solid rgba(0,217,255,0.2)', borderRadius: 10, color: '#e0e7ff', fontSize: '0.9rem', outline: 'none', fontFamily: 'inherit' };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: '2rem' }}>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#00d9ff', marginBottom: 8 }}>📚 Records</div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, margin: '0 0 0.5rem', background: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>History</h1>
          <p style={{ color: '#475569', margin: 0 }}>View, manage, and export your calculations and quotations</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/new-calculation" className="btn btn-secondary">⚡ New Calc</Link>
          <Link to="/quotation" className="btn btn-primary">📄 New Quotation</Link>
        </div>
      </div>

      {/* Search + Layout toggle */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="text" placeholder="🔍 Search by type or rating..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: 200 }}
            onFocus={e => e.target.style.borderColor='#00d9ff'}
            onBlur={e => e.target.style.borderColor='rgba(0,217,255,0.2)'}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            {['table','cards'].map(mode => (
              <button key={mode} onClick={() => setLayoutMode(mode)}
                style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid transparent', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', transition: 'all 0.2s',
                  ...(layoutMode === mode ? { background: 'rgba(0,217,255,0.15)', color: '#00d9ff', borderColor: 'rgba(0,217,255,0.4)' } : { background: 'rgba(26,31,58,0.4)', color: '#475569', borderColor: '#1a1f3a' })
                }}>
                {mode === 'table' ? '≡ Table' : '⊞ Cards'}
              </button>
            ))}
          </div>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', color: '#ff006e', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}>✕ Clear</button>
          )}
        </div>
      </div>

      {/* View mode tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {[{ id: 'transformers', label: '🔌 Transformers' }, { id: 'quotations', label: '💰 Quotations' }].map(tab => (
          <button key={tab.id} onClick={() => { setViewMode(tab.id); setPagination(p => ({ ...p, page: 1 })); }} style={tabStyle(viewMode === tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Type filters (transformers only) */}
      {viewMode === 'transformers' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Filter:</span>
          {[['all','All','#a5b4fc'], ['POWER','⚡ Power','#f59e0b'], ['CT','🔄 CT','#3b82f6'], ['PT','📡 PT','#10b981']].map(([val, label, color]) => (
            <button key={val} onClick={() => { setFilter(val); setPagination(p => ({ ...p, page: 1 })); }} style={filterStyle(filter === val, color)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Main content */}
      <div className="card">
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><Loading /></div>
        ) : viewMode === 'transformers' ? (
          filteredTransformers.length > 0 ? (
            <>
              {layoutMode === 'table' ? (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr><th>Type</th><th>Rating / Ratio</th><th>Burden / Voltages</th><th>Accuracy / Phase</th><th>Date</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {filteredTransformers.map(t => {
                        const type = t.transformer_type || t.type || 'N/A';
                        const color = tc(type);
                        return (
                          <tr key={t.id}>
                            <td>
                              <span style={{ background: `${color}22`, color, border: `1px solid ${color}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                                {type}
                              </span>
                            </td>
                            <td style={{ fontFamily: 'monospace', color: '#a5b4fc', fontWeight: 700 }}>{getTransformerRating(t)}</td>
                            <td style={{ color: '#64748b' }}>{getBurden(t)}</td>
                            <td style={{ color: '#64748b' }}>{getAccuracy(t)}</td>
                            <td style={{ color: '#475569' }}>{new Date(t.created_at).toLocaleDateString()}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                <Link to={`/result/${t.id}`} style={{ color: '#00d9ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>View</Link>
                                <button onClick={() => downloadTransformerPDF(t.id)} style={{ background: 'none', border: 'none', color: '#10b981', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>PDF</button>
                                <button onClick={() => handleDelete(t.id)} style={{ background: 'none', border: 'none', color: '#ff006e', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Del</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                  {filteredTransformers.map(t => {
                    const type = t.transformer_type || t.type || 'N/A';
                    const color = tc(type);
                    return (
                      <div key={t.id} style={{ background: `${color}0d`, border: `1px solid ${color}33`, borderRadius: 16, padding: '1.25rem', transition: 'all 0.25s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor=color; e.currentTarget.style.transform='translateY(-3px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor=`${color}33`; e.currentTarget.style.transform='none'; }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                          <span style={{ background: `${color}22`, color, border: `1px solid ${color}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase' }}>{type}</span>
                          <span style={{ color: '#334155', fontSize: '0.75rem' }}>{new Date(t.created_at).toLocaleDateString()}</span>
                        </div>
                        <div style={{ fontFamily: 'monospace', color: '#a5b4fc', fontWeight: 700, marginBottom: 4 }}>{getTransformerRating(t)}</div>
                        <div style={{ color: '#475569', fontSize: '0.82rem', marginBottom: '0.75rem' }}>{getBurden(t)}</div>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <Link to={`/result/${t.id}`} style={{ color: '#00d9ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.78rem' }}>View →</Link>
                          <button onClick={() => downloadTransformerPDF(t.id)} style={{ background: 'none', border: 'none', color: '#10b981', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}>PDF</button>
                          <button onClick={() => handleDelete(t.id)} style={{ background: 'none', border: 'none', color: '#ff006e', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}>Delete</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {pagination.pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #1a1f3a', flexWrap: 'wrap', gap: 12 }}>
                  <span style={{ color: '#475569', fontSize: '0.85rem' }}>
                    {(pagination.page-1)*pagination.limit+1}–{Math.min(pagination.page*pagination.limit, pagination.total)} of {pagination.total}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setPagination(p=>({...p,page:p.page-1}))} disabled={pagination.page===1} className="pagination-btn">← Prev</button>
                    <button onClick={() => setPagination(p=>({...p,page:p.page+1}))} disabled={pagination.page===pagination.pages} className="pagination-btn">Next →</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '4rem 0' }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📋</div>
              <h3 style={{ color: '#e0e7ff', fontWeight: 800, marginBottom: '0.5rem' }}>No calculations yet</h3>
              <p style={{ color: '#475569', marginBottom: '1.5rem' }}>Start by creating your first transformer calculation</p>
              <Link to="/new-calculation" className="btn btn-primary">Create Calculation →</Link>
            </div>
          )
        ) : quotations.length > 0 ? (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr><th>Quotation #</th><th>Type</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {quotations.map(q => {
                    const qColor = q.transformer_type === 'POWER' ? '#f59e0b' : q.transformer_type === 'CT' ? '#3b82f6' : '#10b981';
                    const statusColor = q.status === 'draft' ? '#475569' : q.status === 'sent' ? '#3b82f6' : q.status === 'approved' ? '#10b981' : '#ff006e';
                    return (
                      <tr key={q.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#a5b4fc' }}>{q.quotation_number}</td>
                        <td>
                          <span style={{ background: `${qColor}22`, color: qColor, border: `1px solid ${qColor}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase' }}>{q.transformer_type||'N/A'}</span>
                        </td>
                        <td style={{ color: '#64748b' }}>{q.customer_name || '—'}</td>
                        <td style={{ fontWeight: 800, color: '#10b981', fontFamily: 'monospace' }}>
                          ₹{parseFloat(q.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td>
                          <span style={{ background: `${statusColor}22`, color: statusColor, border: `1px solid ${statusColor}55`, borderRadius: 50, padding: '3px 10px', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase' }}>{q.status}</span>
                        </td>
                        <td style={{ color: '#475569' }}>{new Date(q.created_at).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 12 }}>
                            <Link to={`/quotation/${q.id}`} style={{ color: '#00d9ff', fontWeight: 700, textDecoration: 'none', fontSize: '0.82rem', textTransform: 'uppercase' }}>View</Link>
                            <button onClick={() => handleDeleteQuotation(q.id)} style={{ background: 'none', border: 'none', color: '#ff006e', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem', textTransform: 'uppercase' }}>Del</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #1a1f3a', flexWrap: 'wrap', gap: 12 }}>
                <span style={{ color: '#475569', fontSize: '0.85rem' }}>
                  {(pagination.page-1)*pagination.limit+1}–{Math.min(pagination.page*pagination.limit, pagination.total)} of {pagination.total}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setPagination(p=>({...p,page:p.page-1}))} disabled={pagination.page===1} className="pagination-btn">← Prev</button>
                  <button onClick={() => setPagination(p=>({...p,page:p.page+1}))} disabled={pagination.page===pagination.pages} className="pagination-btn">Next →</button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>💰</div>
            <h3 style={{ color: '#e0e7ff', fontWeight: 800, marginBottom: '0.5rem' }}>No quotations yet</h3>
            <p style={{ color: '#475569', marginBottom: '1.5rem' }}>Create your first quotation to get started</p>
            <Link to="/quotation" className="btn btn-primary">Create Quotation →</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
"""

# ─────────────────────────────────────────────
# MODERN.CSS - add tailwind overrides for Quotation pages
# ─────────────────────────────────────────────
modern_css_additions = """

/* ── TAILWIND UTILITY OVERRIDES (for Quotation pages) ── */
.text-gray-800, .text-gray-900 { color: #e0e7ff !important; }
.text-gray-700 { color: #a5b4fc !important; }
.text-gray-600 { color: #64748b !important; }
.text-gray-500 { color: #475569 !important; }
.text-gray-400 { color: #334155 !important; }

.bg-gray-50 { background: transparent !important; }
.bg-gray-100 { background: rgba(26,31,58,0.5) !important; }
.bg-gray-200 { background: rgba(26,31,58,0.7) !important; }
.bg-white { background: rgba(26,31,58,0.5) !important; }

.border-gray-200, .border-gray-300 { border-color: #1a1f3a !important; }
.border-t { border-top-color: #1a1f3a !important; }
.border-b { border-bottom-color: #1a1f3a !important; }
.divide-gray-200 > * + * { border-color: #1a1f3a !important; }

.bg-blue-50 { background: rgba(59,130,246,0.08) !important; }
.bg-green-50 { background: rgba(16,185,129,0.08) !important; }
.bg-yellow-50 { background: rgba(245,158,11,0.08) !important; }
.bg-red-50 { background: rgba(255,0,110,0.08) !important; }
.bg-indigo-50 { background: rgba(0,217,255,0.06) !important; }

.text-primary-600, .text-indigo-600, .text-blue-600 { color: #00d9ff !important; }
.text-primary-700, .text-indigo-700 { color: #00b8d9 !important; }
.text-primary-800, .text-indigo-800 { color: #009ab5 !important; }
.text-green-600, .text-green-700 { color: #34d399 !important; }
.text-red-600, .text-red-700 { color: #ff006e !important; }
.text-yellow-600 { color: #fbbf24 !important; }
.text-purple-600 { color: #8e76ff !important; }
.text-blue-800 { color: #93c5fd !important; }
.text-yellow-800 { color: #fde68a !important; }

.bg-primary-600, .bg-indigo-600 { background: linear-gradient(135deg, #00d9ff, #8e76ff) !important; }
.hover\\:bg-primary-700:hover, .hover\\:bg-indigo-700:hover { opacity: 0.9 !important; }
.bg-green-500, .bg-green-600 { background: rgba(16,185,129,0.2) !important; color: #34d399 !important; }
.bg-red-500, .bg-red-600 { background: rgba(255,0,110,0.15) !important; color: #ff006e !important; }
.bg-blue-500, .bg-blue-600 { background: rgba(59,130,246,0.15) !important; color: #60a5fa !important; }
.bg-yellow-500 { background: rgba(245,158,11,0.15) !important; color: #fbbf24 !important; }
.bg-gray-500, .bg-gray-600 { background: rgba(100,116,139,0.2) !important; color: #94a3b8 !important; }
.bg-purple-500, .bg-purple-600 { background: rgba(142,118,255,0.15) !important; color: #8e76ff !important; }

/* Focus rings */
.focus\\:ring-indigo-600:focus, .focus\\:ring-2:focus { box-shadow: 0 0 0 3px rgba(0,217,255,0.2) !important; }
.focus\\:border-transparent:focus { border-color: #00d9ff !important; }

/* Input overrides */
input[type="text"], input[type="email"], input[type="number"], input[type="date"],
input[type="password"], select, textarea {
  background: rgba(10,14,39,0.85) !important;
  border-color: rgba(0,217,255,0.2) !important;
  color: #e0e7ff !important;
}
input::placeholder, textarea::placeholder { color: #334155 !important; }
input:focus, select:focus, textarea:focus {
  border-color: #00d9ff !important;
  box-shadow: 0 0 0 3px rgba(0,217,255,0.12) !important;
}
select option { background: #0a0e27 !important; color: #e0e7ff !important; }

/* shadow overrides */
.shadow, .shadow-md, .shadow-lg, .shadow-xl {
  box-shadow: 0 4px 20px rgba(0,0,0,0.4) !important;
}

/* Rounded */
.rounded-lg { border-radius: 12px; }
.rounded-xl { border-radius: 16px; }
.rounded-2xl { border-radius: 20px; }

/* Max width layout containers that should be transparent */
.max-w-6xl, .max-w-7xl, .max-w-5xl, .max-w-4xl {
  background: transparent !important;
}
"""

# Read and append to modern.css
modern_path = os.path.join(BASE, 'modern.css')
with open(modern_path, 'a') as f:
    f.write(modern_css_additions)
print('✅ modern.css (appended Tailwind overrides)')

# Write History.jsx
hist_path = os.path.join(BASE, 'pages/History.jsx')
with open(hist_path, 'w') as f:
    f.write(history)
print('✅ pages/History.jsx')

print('\n🎉 Phase 3 complete!')
