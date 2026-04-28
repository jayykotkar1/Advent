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
    border: '1px solid rgba(245,158,11,0.25)',
    background: 'rgba(245,158,11,0.08)',
    color: '#f59e0b',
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
    background: 'linear-gradient(135deg, #f8fafc 0%, #fde68a 45%, #f59e0b 100%)',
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
    borderRadius: 14, background: 'linear-gradient(135deg, #f59e0b, #b45309)', color: '#0a0e27', textDecoration: 'none',
    fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', boxShadow: '0 14px 36px rgba(245,158,11,0.25)'
  },
  secondary: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0.95rem 1.35rem',
    borderRadius: 14, border: '1px solid rgba(165,180,252,0.28)', background: 'rgba(165,180,252,0.08)', color: '#e0e7ff',
    textDecoration: 'none', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase'
  },
};

const PurchasePage = () => (
  <div style={S.wrap}>
    <section style={S.panel}>
      <div style={S.badge}>Purchase</div>
      <h1 style={S.title}>Simplify sourcing and procurement.</h1>
      <p style={S.subtitle}>
        The purchase workflow helps teams review estimated materials, align vendor expectations, and move faster from quotation to
        procurement without losing engineering context.
      </p>

      <div style={S.list}>
        <div style={S.item}><span style={{ color: '#f59e0b', fontWeight: 900 }}>01</span><span>Review material subtotals and transformer inputs before issuing purchase requests.</span></div>
        <div style={S.item}><span style={{ color: '#f59e0b', fontWeight: 900 }}>02</span><span>Keep buyer, sales, and engineering teams aligned on quantities and specifications.</span></div>
        <div style={S.item}><span style={{ color: '#f59e0b', fontWeight: 900 }}>03</span><span>Use a consistent workflow for approval, sourcing, and follow-up.</span></div>
      </div>

      <div style={S.btns}>
        <Link to="/quotation" style={S.primary}>View Quotations</Link>
        <Link to="/production" style={S.secondary}>Go to Production</Link>
      </div>
    </section>

    <section style={{ ...S.panel, marginTop: '1.5rem' }}>
      <div style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Purchase features</div>
      <div style={S.grid}>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Vendor comparison</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Compare sourcing options against the actual engineering requirement.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Approval flow</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Keep internal approvals visible before purchase orders move forward.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Material traceability</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Map items back to transformer estimates and quotation outputs.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Procurement speed</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Reduce manual follow-up with a shared, sales-friendly workflow.</div></div>
      </div>
    </section>

    <section style={{ ...S.panel, marginTop: '1.5rem' }}>
      <div style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Meeting requirements</div>
      <div style={S.flowGrid}>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Tender BOQ</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Generate the BOQ from the technical specifications listed in the tender.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Customer PO</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Use the placed PO to derive the BOM and align procurement actions.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Budget clarity</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Keep sourcing decisions tied to approved quantities and specifications.</div></div>
        <div style={S.feature}><div style={{ fontWeight: 800, marginBottom: 6 }}>Execution support</div><div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Bridge the gap between sales, engineering, and procurement teams.</div></div>
      </div>
    </section>
  </div>
);

export default PurchasePage;