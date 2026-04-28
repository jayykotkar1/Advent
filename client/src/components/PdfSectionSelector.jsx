import React from 'react';

const S = {
  wrap: {
    marginBottom: '1.5rem',
    padding: '1rem',
    border: '1px solid rgba(0,217,255,0.2)',
    borderRadius: 12,
    background: 'rgba(10,14,39,0.5)',
  },
  title: {
    display: 'block',
    fontSize: '0.72rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: '#00d9ff',
    marginBottom: 10,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr 140px 110px',
    gap: 10,
    alignItems: 'center',
    border: '1px solid rgba(165,180,252,0.15)',
    borderRadius: 10,
    padding: '10px 12px',
    marginBottom: 10,
    background: 'rgba(26,31,58,0.45)',
  },
  label: { color: '#e0e7ff', fontSize: '0.88rem' },
  meta: { color: '#a5b4fc', fontSize: '0.78rem', textAlign: 'right' },
  warn: {
    marginTop: 10,
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid rgba(245,158,11,0.28)',
    background: 'rgba(245,158,11,0.08)',
    color: '#fbbf24',
    fontSize: '0.85rem',
  },
  actions: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 },
  button: {
    padding: '8px 14px',
    background: 'rgba(16,185,129,0.12)',
    border: '1px solid rgba(16,185,129,0.35)',
    color: '#34d399',
    borderRadius: 8,
    fontWeight: 700,
    fontSize: '0.78rem',
    cursor: 'pointer',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
};

const PdfSectionSelector = ({
  sections = [],
  selectedKeys = [],
  overrides = {},
  onToggleSection,
  onOverrideType,
  onContinue,
}) => {
  if (!sections.length) return null;

  return (
    <div style={S.wrap}>
      <span style={S.title}>Detected PDF Sections</span>
      <div style={{ display: 'grid', gap: 10 }}>
        {sections.map((section, idx) => {
          const key = (section.pages || []).join(',');
          const selected = selectedKeys.includes(key);
          const currentType = overrides[key] || section.type;
          const confidence = Math.round((section.confidence || 0) * 100);
          const lowConfidence = (section.confidence || 0) < 0.6;

          return (
            <div key={`${key}-${idx}`} style={S.row}>
              <input type="checkbox" checked={selected} onChange={() => onToggleSection(section)} />
              <div style={S.label}>
                <strong>{currentType}</strong> • Pages {section.page_range || key}
              </div>
              <select
                value={currentType}
                onChange={(e) => onOverrideType(key, e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid rgba(0,217,255,0.2)',
                  background: 'rgba(10,14,39,0.85)',
                  color: '#e0e7ff',
                  fontSize: '0.82rem',
                }}
              >
                <option value="CT">CT</option>
                <option value="PT">PT</option>
                <option value="UNKNOWN">UNKNOWN</option>
              </select>
              <div style={S.meta}>Conf: {confidence}%</div>
              {lowConfidence && <div style={S.warn}>Detection uncertain. Please verify.</div>}
            </div>
          );
        })}
      </div>
      <div style={S.actions}>
        <button type="button" onClick={onContinue} style={S.button}>Continue with selected</button>
      </div>
    </div>
  );
};

export default PdfSectionSelector;
