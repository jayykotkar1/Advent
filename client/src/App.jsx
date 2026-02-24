import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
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

// Components
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import Loading from './components/Loading';

// Layout component
const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="bg-white border-t mt-auto py-4">
        <div className="container mx-auto px-4 text-center text-gray-600">
          &copy; {new Date().getFullYear()} Instrument Transformer Calculator. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

// Public Route - redirects to dashboard if already logged in
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loading />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// App Routes
const AppRoutes = () => {
  const { loading } = useAuth();

  if (loading) {
    return <Loading />;
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <div className="min-h-screen flex items-center justify-center">
              <Login />
            </div>
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <div className="min-h-screen flex items-center justify-center">
              <Register />
            </div>
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/new-calculation"
        element={
          <PrivateRoute>
            <Layout>
              <TransformerForm />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/result/:id"
        element={
          <PrivateRoute>
            <Layout>
              <ResultPage />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/history"
        element={
          <PrivateRoute>
            <Layout>
              <History />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <PrivateRoute>
            <Layout>
              <AdminPanel />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/quotation"
        element={
          <PrivateRoute>
            <Layout>
              <Quotation />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/quotation/:id"
        element={
          <PrivateRoute>
            <Layout>
              <QuotationDetails />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/3d-models"
        element={
          <PrivateRoute>
            <Layout>
              <ThreeDModels />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/3d-test"
        element={
          <PrivateRoute>
            <Layout>
              <ThreeDModels />
            </Layout>
          </PrivateRoute>
        }
      />

      {/* Redirect root to dashboard or login */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      
      {/* 404 */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-300">404</h1>
              <p className="text-xl text-gray-600 mt-4">Page not found</p>
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="btn btn-primary mt-6"
              >
                Go Home
              </button>
            </div>
          </div>
        }
      />
    </Routes>
  );
};

// Main App Component
function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;

