import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { transformerAPI } from '../services/api';
import { useState, useEffect } from 'react';
import Loading from '../components/Loading';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalCalculations: 0,
    ctCount: 0,
    ptCount: 0,
  });
  const [recentTransformers, setRecentTransformers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'success', message: 'System updated successfully', time: '2 min ago' },
    { id: 2, type: 'info', message: 'New ML model available', time: '1 hour ago' }
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showTips, setShowTips] = useState(true);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
          case 'k':
            e.preventDefault();
            document.querySelector('input[type="text"]')?.focus();
            break;
          case '/':
            e.preventDefault();
            setShowShortcuts(true);
            break;
          case 'n':
            e.preventDefault();
            window.location.href = '/new-calculation';
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await transformerAPI.getHistory(1, 5);
        const { transformers, total } = response.data.data;
        setRecentTransformers(transformers);
        setStats({
          totalCalculations: total,
          ctCount: transformers.filter(t => t.type === 'CT').length,
          ptCount: transformers.filter(t => t.type === 'PT').length,
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <Loading />;
  }

  // Filter transformers based on search query
  const filteredTransformers = recentTransformers.filter(transformer => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      transformer.type?.toLowerCase().includes(query) ||
      transformer.input_parameters?.primary_current?.toString().includes(query) ||
      transformer.input_parameters?.secondary_current?.toString().includes(query) ||
      transformer.input_parameters?.primary_voltage?.toString().includes(query) ||
      transformer.input_parameters?.secondary_voltage?.toString().includes(query)
    );
  });

  return (
    <div>
      {/* Notifications Bar */}
      {notifications.length > 0 && (
        <div className="mb-6 space-y-2">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-center justify-between p-4 rounded-lg border-l-4 ${
                notif.type === 'success' ? 'bg-green-50 border-green-500' :
                notif.type === 'error' ? 'bg-red-50 border-red-500' :
                'bg-blue-50 border-blue-500'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {notif.type === 'success' ? '✅' : notif.type === 'error' ? '❌' : 'ℹ️'}
                </span>
                <div>
                  <p className="font-medium text-gray-800">{notif.message}</p>
                  <p className="text-xs text-gray-500">{notif.time}</p>
                </div>
              </div>
              <button
                onClick={() => setNotifications(notifications.filter(n => n.id !== notif.id))}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Welcome Section with Quick Search */}
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.name}! 👋
          </h1>
          <p className="text-gray-600 mt-2">
            Start calculating transformer parameters or view your history.
          </p>
        </div>
        
        {/* Search Bar */}
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="🔍 Search transformers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 pr-4"
          />
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            🔍
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Link
          to="/new-calculation?type=CT"
          className="card hover:shadow-lg transition-shadow border-l-4 border-blue-500"
        >
          <div className="flex items-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Current Transformer</h3>
              <p className="text-sm text-gray-600">Calculate CT parameters</p>
            </div>
          </div>
        </Link>

        <Link
          to="/new-calculation?type=PT"
          className="card hover:shadow-lg transition-shadow border-l-4 border-green-500"
        >
          <div className="flex items-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
              <svg
                className="w-6 h-6 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Potential Transformer</h3>
              <p className="text-sm text-gray-600">Calculate PT parameters</p>
            </div>
          </div>
        </Link>

        <Link
          to="/3d-models"
          className="card hover:shadow-lg transition-shadow border-l-4 border-purple-500"
        >
          <div className="flex items-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <svg
                className="w-6 h-6 text-purple-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">3D Models</h3>
              <p className="text-sm text-gray-600">Interactive transformer visualization</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card text-center hover:shadow-xl transition-shadow cursor-pointer transform hover:scale-105 duration-200">
          <div className="text-5xl mb-2">📊</div>
          <p className="text-4xl font-bold text-primary-600">{stats.totalCalculations}</p>
          <p className="text-gray-600 mt-1">Total Calculations</p>
          <div className="mt-2 text-xs text-green-600">↗ +12% this week</div>
        </div>
        <div className="card text-center hover:shadow-xl transition-shadow cursor-pointer transform hover:scale-105 duration-200">
          <div className="text-5xl mb-2">⚡</div>
          <p className="text-4xl font-bold text-blue-600">{stats.ctCount}</p>
          <p className="text-gray-600 mt-1">Current Transformers</p>
          <div className="mt-2 text-xs text-blue-600">Most popular</div>
        </div>
        <div className="card text-center hover:shadow-xl transition-shadow cursor-pointer transform hover:scale-105 duration-200">
          <div className="text-5xl mb-2">🔌</div>
          <p className="text-4xl font-bold text-green-600">{stats.ptCount}</p>
          <p className="text-gray-600 mt-1">Potential Transformers</p>
          <div className="mt-2 text-xs text-gray-500">Active projects</div>
        </div>
        <div className="card text-center hover:shadow-xl transition-shadow cursor-pointer transform hover:scale-105 duration-200">
          <div className="text-5xl mb-2">🎯</div>
          <p className="text-4xl font-bold text-purple-600">98%</p>
          <p className="text-gray-600 mt-1">Accuracy Rate</p>
          <div className="mt-2 text-xs text-purple-600">ML Predictions</div>
        </div>
      </div>

      {/* Recent Calculations */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 gap-3">
          <h2 className="text-xl font-semibold text-gray-800">Recent Calculations</h2>
          <div className="flex items-center gap-2">
            {/* View Toggle */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded text-sm ${viewMode === 'grid' ? 'bg-white shadow' : ''}`}
              >
                📊 Grid
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded text-sm ${viewMode === 'list' ? 'bg-white shadow' : ''}`}
              >
                📋 List
              </button>
            </div>
            <Link to="/history" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View All →
            </Link>
          </div>
        </div>

        {filteredTransformers.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📊</div>
            <p className="text-gray-500 mb-4">No calculations found</p>
            <Link to="/new-calculation" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors inline-block">
              Start Your First Calculation
            </Link>
          </div>
        ) : viewMode === 'list' ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Rating</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransformers.map((transformer) => (
                  <tr key={transformer.id}>
                    <td>
                      <span className={`badge ${transformer.type === 'CT' ? 'badge-ct' : 'badge-pt'}`}>
                        {transformer.type === 'POWER' && '⚡ '}
                        {transformer.type === 'CT' && '🔌 '}
                        {transformer.type === 'PT' && '📊 '}
                        {transformer.type}
                      </span>
                    </td>
                    <td>
                      {transformer.type === 'CT'
                        ? `${transformer.input_parameters?.primary_current || 'N/A'}A/${transformer.input_parameters?.secondary_current || 'N/A'}A`
                        : `${transformer.input_parameters?.primary_voltage || 'N/A'}V/${transformer.input_parameters?.secondary_voltage || 'N/A'}V`
                      }
                    </td>
                    <td>{new Date(transformer.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link
                        to={`/result/${transformer.id}`}
                        className="text-primary-600 hover:text-primary-800 font-medium"
                      >
                        View Details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTransformers.map((transformer) => (
              <Link
                key={transformer.id}
                to={`/result/${transformer.id}`}
                className="bg-gradient-to-br from-white to-gray-50 rounded-lg p-5 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">
                    {transformer.type === 'POWER' && '⚡'}
                    {transformer.type === 'CT' && '🔌'}
                    {transformer.type === 'PT' && '📊'}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    transformer.type === 'POWER' ? 'bg-blue-500 text-white' :
                    transformer.type === 'CT' ? 'bg-green-500 text-white' :
                    'bg-purple-500 text-white'
                  }`}>
                    {transformer.type}
                  </span>
                </div>
                
                <h3 className="font-bold text-lg text-gray-800 mb-2">
                  {transformer.type} Transformer
                </h3>
                
                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <div className="flex justify-between">
                    <span>Rating:</span>
                    <strong>
                      {transformer.type === 'CT'
                        ? `${transformer.input_parameters?.primary_current || 'N/A'}A/${transformer.input_parameters?.secondary_current || 'N/A'}A`
                        : `${transformer.input_parameters?.primary_voltage || 'N/A'}V/${transformer.input_parameters?.secondary_voltage || 'N/A'}V`
                      }
                    </strong>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                  <span className="text-xs text-gray-500">
                    {new Date(transformer.created_at).toLocaleDateString()}
                  </span>
                  <span className="text-indigo-600 font-medium text-sm">
                    View Details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick Info */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
          <h3 className="text-lg font-semibold text-blue-800 mb-2">🔧 ML-Powered Predictions</h3>
          <p className="text-blue-700 text-sm">
            Our machine learning models predict phase and ratio errors based on historical transformer data,
            helping you optimize your designs.
          </p>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100">
          <h3 className="text-lg font-semibold text-green-800 mb-2">📐 3D Visualization</h3>
          <p className="text-green-700 text-sm">
            View dynamic 3D models of your transformers that update based on your design parameters.
            Perfect for presentations and documentation.
          </p>
        </div>
      </div>

      {/* Pro Tips Banner */}
      {showTips && (
        <div className="mt-8 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-xl p-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 text-9xl opacity-10">💡</div>
          <button
            onClick={() => setShowTips(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white"
          >
            ✕
          </button>
          <h3 className="text-2xl font-bold mb-2">🚀 Pro Tips</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-yellow-300 font-bold mb-1">⌨️ Keyboard Shortcuts</div>
              <div className="text-sm">Press <kbd className="px-2 py-1 bg-white/20 rounded">Ctrl+/</kbd> to see all shortcuts</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-green-300 font-bold mb-1">🎯 Quick Search</div>
              <div className="text-sm">Press <kbd className="px-2 py-1 bg-white/20 rounded">Ctrl+K</kbd> to focus search</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-blue-300 font-bold mb-1">📊 View Modes</div>
              <div className="text-sm">Switch between grid and list views for better organization</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-purple-300 font-bold mb-1">💾 Save Presets</div>
              <div className="text-sm">Save your favorite 3D configurations for quick access</div>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowShortcuts(false)}>
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">⌨️ Keyboard Shortcuts</h2>
              <button
                onClick={() => setShowShortcuts(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-lg text-gray-700 mb-3">Navigation</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>New Calculation</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Ctrl + N</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Focus Search</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Ctrl + K</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Open This Menu</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Ctrl + /</kbd>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lg text-gray-700 mb-3">3D Viewer</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Take Screenshot</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">S</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Toggle Fullscreen</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">F</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Reset View</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">R</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Toggle Auto-Rotate</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Space</kbd>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lg text-gray-700 mb-3">General</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Escape/Cancel</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Esc</kbd>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span>Save/Submit</span>
                    <kbd className="px-3 py-1 bg-gray-200 rounded font-mono text-sm">Ctrl + Enter</kbd>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                💡 <strong>Tip:</strong> Press <kbd className="px-2 py-1 bg-blue-100 rounded text-xs">?</kbd> on any page to see context-specific shortcuts!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

