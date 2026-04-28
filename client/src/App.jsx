import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TransformerForm from './pages/TransformerForm';
import ResultPage from './pages/ResultPage';
import History from './pages/History';
import AdminPanel from './pages/AdminPanel';
import Quotation from './pages/Quotation';
import QuotationDetails from './pages/QuotationDetails';
import ThreeDModels from './pages/3DTest';
import SalesPage from './pages/SalesPage';
import ProductionPage from './pages/ProductionPage';
import PurchasePage from './pages/PurchasePage';
import DocumentIngest from './pages/DocumentIngest';
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import Loading from './components/Loading';

const BG = { minHeight: '100vh', background: 'linear-gradient(135deg, #0a0e27 0%, #050811 100%)' };

const Layout = ({ children }) => (
  <div style={BG}>
    <Navbar />
    <main style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem 1.5rem' }}>
      {children}
    </main>
    <footer style={{ borderTop: '1px solid #1a1f3a', padding: '2rem', textAlign: 'center', color: '#334155', fontSize: '0.85rem', marginTop: '4rem' }}>
      <span style={{ background: 'linear-gradient(135deg, #00d9ff, #8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>
        TransformerCalc
      </span>
      {' '}&copy; {new Date().getFullYear()} — Built for Precision Engineers
    </footer>
  </div>
);

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
};

const AuthPage = ({ children }) => (
  <div style={{ ...BG, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
    {children}
  </div>
);

const HomeRoute = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading />;
  if (isAuthenticated) return <PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>;
  return <Layout><SalesPage /></Layout>;
};

const AppRoutes = () => {
  const { loading } = useAuth();
  if (loading) return <Loading />;

  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><AuthPage><Login /></AuthPage></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><AuthPage><Register /></AuthPage></PublicRoute>} />
      <Route path="/dashboard" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
      <Route path="/new-calculation" element={<PrivateRoute><Layout><TransformerForm /></Layout></PrivateRoute>} />
      <Route path="/result/:id" element={<PrivateRoute><Layout><ResultPage /></Layout></PrivateRoute>} />
      <Route path="/history" element={<PrivateRoute><Layout><History /></Layout></PrivateRoute>} />
      <Route path="/admin" element={<PrivateRoute><Layout><AdminPanel /></Layout></PrivateRoute>} />
      <Route path="/quotation" element={<PrivateRoute><Layout><Quotation /></Layout></PrivateRoute>} />
      <Route path="/quotation/:id" element={<PrivateRoute><Layout><QuotationDetails /></Layout></PrivateRoute>} />
      <Route path="/3d-models" element={<PrivateRoute><Layout><ThreeDModels /></Layout></PrivateRoute>} />
      <Route path="/3d-test" element={<PrivateRoute><Layout><ThreeDModels /></Layout></PrivateRoute>} />
      <Route path="/" element={<HomeRoute />} />
      <Route path="/sales" element={<Layout><SalesPage /></Layout>} />
      <Route path="/production" element={<Layout><ProductionPage /></Layout>} />
      <Route path="/purchase" element={<Layout><PurchasePage /></Layout>} />
      <Route path="/documents/ingest" element={<PrivateRoute><Layout><DocumentIngest /></Layout></PrivateRoute>} />
      <Route path="*" element={
        <div style={{ ...BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <div style={{ fontSize: '8rem', fontWeight: 900, background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>404</div>
          <p style={{ color: '#a5b4fc', fontSize: '1.2rem', margin: 0 }}>Page not found</p>
          <button onClick={() => window.location.href='/dashboard'} style={{ background: 'linear-gradient(135deg,#00d9ff,#8e76ff)', color: '#0a0e27', fontWeight: 900, padding: '12px 32px', borderRadius: 12, border: 'none', cursor: 'pointer', fontSize: '0.9rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Go Home
          </button>
        </div>
      } />
    </Routes>
  );
};

function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}

export default App;
