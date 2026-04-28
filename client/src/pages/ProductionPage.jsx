import React from 'react';
import { Link } from 'react-router-dom';

const S = {
  wrap: { color: '#e0e7ff' },
  panel: {
    background: 'rgba(26,31,58,0.72)',
    border: '1px solid #1a1f3a',
    borderRadius: 24,
    padding: '1.5rem',
    backdropFilter: 'blur(14px)',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
  },
  badge: {
    display: 'inline-flex',
    padding: '0.5rem 0.9rem',
    borderRadius: 999,
    border: '1px solid rgba(16,185,129,0.25)',
    background: 'rgba(16,185,129,0.08)',
    color: '#10b981',
    fontSize: '0.78rem',
    fontWeight: 800,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '1rem',
  },
  title: {
    fontSize: 'clamp(2.3rem, 6vw, 4.4rem)',
    lineHeight: 0.98,
    margin: '0 0 1rem',
    fontWeight: 900,
    background: 'linear-gradient(135deg, #f8fafc 0%, #86efac 50%, #10b981 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: { color: '#94a3b8', fontSize: '1.05rem', lineHeight: 1.7, maxWidth: 820 },
  list: { display: 'grid', gap: 12, marginTop: '1.25rem' },
  item: { display: 'flex', gap: 12, alignItems: 'flex-start', color: '#cbd5e1', lineHeight: 1.6 },
  btns: { display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: '1.5rem' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.5rem' },
  feature: { background: 'rgba(26,31,58,0.62)', border: '1px solid #1a1f3a', borderRadius: 20, padding: '1.1rem' },
  flowGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.5rem' },
  primary: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0.95rem 1.35rem',
    borderRadius: 14, background: 'linear-gradient(135deg, #10b981, #047857)', color: 'white', textDecoration: 'none',
    fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', boxShadow: '0 14px 36px rgba(16,185,129,0.25)'
  },
  secondary: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0.95rem 1.35rem',
    borderRadius: 14, border: '1px solid rgba(165,180,252,0.28)', background: 'rgba(165,180,252,0.08)', color: '#e0e7ff',
    textDecoration: 'none', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase'
  },
};

const ProductionPage = () => (
  <div style={S.wrap}>
    <section style={S.panel}>
      <div style={S.badge}>Production</div>
      <h1 style={S.title}>Scale transformer production with confidence.</h1>
      <p style={S.subtitle}>
        Use the production workflow to move from validated engineering inputs into repeatable manufacturing output, while keeping
        quality, traceability, and delivery visibility in one place.
      </p>

      <div style={S.list}>
        <div style={S.item}><span style={{ color: '#10b981', fontWeight: 900 }}>01</span><span>Track production-ready specifications from the sales and calculation stages.</span></div>
        <div style={S.item}><span style={{ color: '#10b981', fontWeight: 900 }}>02</span><span>Align materials, quotations, and transformer type logic before manufacturing starts.</span></div>
        <div style={S.item}><span style={{ color: '#10b981', fontWeight: 900 }}>03</span><span>Support internal coordination between engineering, purchase, and shop-floor teams.</span></div>
      </div>

      <div style={S.btns}>
        <Link to="/new-calculation" style={S.primary}>Start Calculation</Link>
        <Link to="/purchase" style={S.secondary}>Go to Purchase</Link>
      </div>
    </section>

    <section style={{ ...S.panel, marginTop: '1.5rem' }}>
      <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Production features</div>
      <div style={S.grid}>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Work-order visibility</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Track approved jobs and prepare them for manufacturing execution.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Material readiness</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Confirm the required materials and align them with the quotation subtotal.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>QC handoff</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Keep quality checks close to production so the process stays consistent.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Delivery planning</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Give production and dispatch teams a shared view of what’s next.</div></div>
      </div>
    </section>

    <section style={{ ...S.panel, marginTop: '1.5rem' }}>
      <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Execution flow</div>
      <div style={S.flowGrid}>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>3D output source</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Use the sanctioned drawing from the customer as the input basis for 3D output.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Project BOM</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Convert the placed customer PO into the BOM needed for manufacturing.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Engineering sync</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Keep engineering, planning, and production aligned before fabrication starts.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Release control</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Move only approved, customer-backed jobs into the shop-floor workflow.</div></div>
      </div>
    </section>
  </div>
);

export default ProductionPage;