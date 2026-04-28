import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const S = {
  wrap: { color: '#e0e7ff' },
  hero: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '2rem',
    alignItems: 'center',
    padding: '2rem 0 3rem',
  },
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
    alignItems: 'center',
    gap: 8,
    padding: '0.5rem 0.9rem',
    borderRadius: 999,
    border: '1px solid rgba(0,217,255,0.25)',
    background: 'rgba(0,217,255,0.08)',
    color: '#00d9ff',
    fontSize: '0.78rem',
    fontWeight: 800,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '1rem',
  },
  title: {
    fontSize: 'clamp(2.4rem, 6vw, 4.8rem)',
    lineHeight: 0.96,
    margin: '0 0 1rem',
    fontWeight: 900,
    background: 'linear-gradient(135deg, #f8fafc 0%, #a5b4fc 45%, #00d9ff 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: '1.05rem',
    lineHeight: 1.7,
    maxWidth: 680,
    marginBottom: '1.5rem',
  },
  ctas: { display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: '1.5rem' },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.95rem 1.35rem',
    borderRadius: 14,
    background: 'linear-gradient(135deg, #00d9ff, #8e76ff)',
    color: '#0a0e27',
    textDecoration: 'none',
    fontWeight: 900,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    boxShadow: '0 14px 36px rgba(0,217,255,0.25)',
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.95rem 1.35rem',
    borderRadius: 14,
    border: '1px solid rgba(165,180,252,0.28)',
    background: 'rgba(165,180,252,0.08)',
    color: '#e0e7ff',
    textDecoration: 'none',
    fontWeight: 800,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    margin: '1.5rem 0 3rem',
  },
  feature: {
    background: 'rgba(26,31,58,0.62)',
    border: '1px solid #1a1f3a',
    borderRadius: 20,
    padding: '1.25rem',
  },
  section: { marginBottom: '3rem' },
  sectionTitle: { margin: '0 0 0.4rem', fontSize: '1.7rem', fontWeight: 900, color: '#f8fafc' },
  sectionText: { margin: 0, color: '#94a3b8', lineHeight: 1.7, maxWidth: 820 },
  statRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '1rem',
    marginTop: '1.5rem',
  },
  stat: {
    background: 'rgba(10,14,39,0.72)',
    border: '1px solid rgba(0,217,255,0.16)',
    borderRadius: 18,
    padding: '1rem',
  },
  statValue: { fontSize: '1.8rem', fontWeight: 900, color: '#00d9ff', marginBottom: 4 },
  statLabel: { color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 },
  checklist: { listStyle: 'none', padding: 0, margin: '1rem 0 0', display: 'grid', gap: 10 },
  checkItem: { display: 'flex', gap: 10, alignItems: 'flex-start', color: '#cbd5e1', lineHeight: 1.6 },
  trustRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: '1.25rem' },
  trustCard: { background: 'rgba(10,14,39,0.7)', border: '1px solid rgba(0,217,255,0.16)', borderRadius: 18, padding: '1rem' },
  flowGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.25rem' },
  flowCard: { background: 'rgba(26,31,58,0.62)', border: '1px solid #1a1f3a', borderRadius: 20, padding: '1.2rem' },
};

const Feature = ({ title, text }) => (
  <div style={S.feature}>
    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#f8fafc', marginBottom: 8 }}>{title}</div>
    <div style={{ color: '#94a3b8', lineHeight: 1.6, fontSize: '0.95rem' }}>{text}</div>
  </div>
);

const SalesPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div style={S.wrap}>
      <section style={S.hero}>
        <div>
          <div style={S.badge}>Transformer Engineering Sales Platform</div>
          <h1 style={S.title}>Sell faster with accurate transformer engineering.</h1>
          <p style={S.subtitle}>
            Advent Engineers gives your team a polished sales experience for power, CT, and PT transformers — with guided calculations,
            quotation generation, and professional deliverables built into one platform.
          </p>

          <div style={S.ctas}>
            {isAuthenticated ? (
              <Link to="/dashboard" style={S.primaryBtn}>Open Dashboard</Link>
            ) : (
              <Link to="/register" style={S.primaryBtn}>Start Free Trial</Link>
            )}
            <Link to="/quotation" style={S.secondaryBtn}>View Quotations</Link>
          </div>

          <div style={S.trustRow}>

        <section style={{ ...S.panel, ...S.section }}>
          <div style={{ fontSize: '0.8rem', color: '#00d9ff', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Project execution inputs</div>
          <h2 style={S.sectionTitle}>Sanctioned drawing, tender specs, and PO drive the workflow</h2>
          <p style={S.sectionText}>
            The project should now start from the customer-sanctioned drawing, convert tender technical specs into a BOQ, and use the placed PO to prepare the BOM.
          </p>
          <div style={S.flowGrid}>
            <div style={S.flowCard}>
              <div style={{ fontWeight: 800, color: '#f8fafc', marginBottom: 6 }}>Sanctioned drawing</div>
              <div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Use the sanctioned drawing as the direct input for the 3D output of the project.</div>
            </div>
            <div style={S.flowCard}>
              <div style={{ fontWeight: 800, color: '#f8fafc', marginBottom: 6 }}>Technical specs</div>
              <div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Generate the BOQ from the tender technical specifications instead of generic estimates.</div>
            </div>
            <div style={S.flowCard}>
              <div style={{ fontWeight: 800, color: '#f8fafc', marginBottom: 6 }}>Customer PO</div>
              <div style={{ color: '#94a3b8', lineHeight: 1.6 }}>Use the customer PO to prepare the BOM and support project execution.</div>
            </div>
          </div>
        </section>
            <div style={S.trustCard}>
              <div style={{ fontWeight: 900, color: '#f8fafc', marginBottom: 4 }}>Fast customer demos</div>
              <div style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6 }}>Show capabilities in minutes with a clean, guided landing experience.</div>
            </div>
            <div style={S.trustCard}>
              <div style={{ fontWeight: 900, color: '#f8fafc', marginBottom: 4 }}>Sales + engineering alignment</div>
              <div style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6 }}>Present real calculation inputs instead of generic brochure copy.</div>
            </div>
          </div>

          <div style={S.statRow}>
            <div style={S.stat}>
              <div style={S.statValue}>3</div>
              <div style={S.statLabel}>Transformer types</div>
            </div>
            <div style={S.stat}>
              <div style={S.statValue}>1</div>
              <div style={S.statLabel}>Unified workflow</div>
            </div>
            <div style={S.stat}>
              <div style={S.statValue}>24/7</div>
              <div style={S.statLabel}>Quote readiness</div>
            </div>
          </div>
        </div>

        <div style={S.panel}>
          <div style={{ fontSize: '0.8rem', color: '#00d9ff', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 12 }}>What your sales team gets</div>
          <div style={{ display: 'grid', gap: 12 }}>
            <Feature title="Fast transformer quoting" text="Convert engineering inputs into material estimates and customer-ready quotation output in fewer steps." />
            <Feature title="Supports CT, PT, and Power" text="Handle the three major transformer types without changing tools or juggling spreadsheets." />
            <Feature title="Engineer-friendly validation" text="Keep calculations aligned with workflow rules, transformer type checks, and ML-assisted image handling." />
            <Feature title="Production-ready handoff" text="Move directly into production and purchase follow-ups from one customer-facing platform." />
            <Feature title="Public-facing sales page" text="Use a polished homepage to route new visitors into the right business flow." />
          </div>
        </div>
      </section>

      <section style={S.section}>
        <h2 style={S.sectionTitle}>Built for selling, not just calculating</h2>
        <p style={S.sectionText}>
          This landing page is designed to help customers and internal teams understand the value quickly, then move straight into login,
          quoting, or calculation workflows.
        </p>

        <div style={S.grid}>
          <Feature title="Quotation-ready outputs" text="Generate structured outputs your team can share with customers and procurement teams." />
          <Feature title="Engineering confidence" text="Keep the sales conversation grounded in actual transformer parameters and validated inputs." />
          <Feature title="Single platform" text="Move from lead → calculation → quotation without switching systems or re-entering data." />
          <Feature title="Professional UI" text="Present a modern, trustworthy product experience for demos and client walkthroughs." />
          <Feature title="Production workflow" text="Hand off approved jobs into the next stage with a dedicated production page." />
          <Feature title="Purchase workflow" text="Keep sourcing and procurement one click away for your sales and operations teams." />
          <Feature title="Reusable CTA paths" text="Drive visitors into register, quotation, production, or purchase actions from one page." />
        </div>
      </section>

      <section style={{ ...S.panel, ...S.section }}>
        <h2 style={S.sectionTitle}>Customer journey</h2>
        <ul style={S.checklist}>
          <li style={S.checkItem}><span style={{ color: '#00d9ff', fontWeight: 900 }}>01</span><span>Capture transformer requirements from the customer or design team.</span></li>
          <li style={S.checkItem}><span style={{ color: '#00d9ff', fontWeight: 900 }}>02</span><span>Run calculations for power, CT, or PT configurations.</span></li>
          <li style={S.checkItem}><span style={{ color: '#00d9ff', fontWeight: 900 }}>03</span><span>Generate quotations and share a polished sales-ready deliverable.</span></li>
        </ul>
      </section>

      <section style={{ ...S.panel, textAlign: 'center' }}>
        <div style={{ fontSize: '0.8rem', color: '#8e76ff', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Ready to demo?</div>
        <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.9rem', fontWeight: 900, color: '#f8fafc' }}>Launch the sales workflow now.</h2>
        <p style={{ margin: '0 auto 1.3rem', maxWidth: 760, color: '#94a3b8', lineHeight: 1.7 }}>
          Use this landing page to present the platform to prospects, then guide them into login and quotation generation with one click.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          {isAuthenticated ? (
            <Link to="/dashboard" style={S.primaryBtn}>Go to Dashboard</Link>
          ) : (
            <Link to="/login" style={S.primaryBtn}>Login to Continue</Link>
          )}
          <Link to="/new-calculation" style={S.secondaryBtn}>Start Calculation</Link>
          <Link to="/production" style={S.secondaryBtn}>Production</Link>
          <Link to="/purchase" style={S.secondaryBtn}>Purchase</Link>
        </div>
      </section>
    </div>
  );
};

export default SalesPage;