import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { transformerAPI, quotationAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';

const History = () => {
  const navigate = useNavigate();
  const [transformers, setTransformers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [viewMode, setViewMode] = useState('transformers'); // 'transformers' or 'quotations'
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [sortBy, setSortBy] = useState('date_desc');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [layoutMode, setLayoutMode] = useState('table'); // 'table' or 'cards'

  useEffect(() => {
    if (viewMode === 'transformers') {
      fetchHistory();
    } else {
      fetchQuotations();
    }
  }, [pagination.page, filter, viewMode]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const type = filter === 'all' ? null : filter;
      const response = await transformerAPI.getHistory(pagination.page, pagination.limit, type);
      const { transformers: data, pagination: pag } = response.data.data;
      setTransformers(data);
      setPagination(pag);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch history';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this calculation?')) {
      return;
    }

    try {
      await transformerAPI.delete(id);
      toast.success('Calculation deleted successfully');
      fetchHistory();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete calculation';
      toast.error(message);
    }
  };

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const response = await quotationAPI.getQuotations(pagination.page, pagination.limit);
      const { quotations: data, pagination: pag } = response.data.data;
      setQuotations(data);
      setPagination(pag);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch quotations';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuotation = async (id) => {
    if (!window.confirm('Are you sure you want to delete this quotation?')) {
      return;
    }

    try {
      await quotationAPI.deleteQuotation(id);
      toast.success('Quotation deleted successfully');
      fetchQuotations();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete quotation';
      toast.error(message);
    }
  };

  const downloadTransformerPDF = async (id) => {
    try {
      const response = await transformerAPI.getById(id);
      const t = response.data.data;
      
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(`Transformer Specification - ${t.type}`, 14, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
      
      const specData = [];
      if (t.type === 'POWER') {
        specData.push(['Rating', `${t.transformer_rating} kVA`]);
        specData.push(['Primary Voltage', `${t.primary_voltage} V`]);
        specData.push(['Secondary Voltage', `${t.secondary_voltage} V`]);
      } else if (t.type === 'CT') {
        if (t.ct_ratios && t.ct_ratios.length > 0) {
          specData.push(['Ratio', `${t.ct_ratios[0].primary_current}A → ${t.ct_ratios[0].secondary_current}A`]);
        }
      } else if (t.type === 'PT') {
        specData.push(['Primary Voltage', `${t.primary_voltage} V`]);
        specData.push(['Secondary Voltage', `${t.secondary_voltage} V`]);
      }
      specData.push(['Created', new Date(t.created_at).toLocaleString()]);
      
      doc.autoTable({
        startY: 35,
        head: [['Parameter', 'Value']],
        body: specData,
        theme: 'striped'
      });
      
      doc.save(`Transformer_${t.type}_${id}.pdf`);
      toast.success('PDF downloaded!');
    } catch (error) {
      toast.error('Failed to download PDF');
    }
  };

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const getTypeIcon = (type) => {
    if (type === 'CT') return '🔄';
    if (type === 'PT') return '📊';
    if (type === 'POWER') return '⚡';
    return '🔌';
  };

  const getTransformerRating = (t) => {
    if (t.transformer_type === 'POWER' || t.type === 'POWER') {
      return `${t.transformer_rating || 'N/A'} kVA`;
    } else if (t.transformer_type === 'CT' || t.type === 'CT') {
      // CT uses ct_ratios array
      if (t.ct_ratios && Array.isArray(t.ct_ratios) && t.ct_ratios.length > 0) {
        const firstRatio = t.ct_ratios[0];
        return `${firstRatio.primary_current}A → ${firstRatio.secondary_current}A`;
      }
      // Fallback to old structure
      return t.input_parameters 
        ? `${t.input_parameters.primary_current || 'N/A'}A → ${t.input_parameters.secondary_current || 'N/A'}A`
        : 'N/A';
    } else if (t.transformer_type === 'PT' || t.type === 'PT') {
      return t.primary_voltage && t.secondary_voltage
        ? `${t.primary_voltage.toLocaleString()}V → ${t.secondary_voltage}V`
        : t.input_parameters
        ? `${(t.input_parameters.primary_voltage || 0).toLocaleString()}V → ${t.input_parameters.secondary_voltage || 'N/A'}V`
        : 'N/A';
    }
    return 'N/A';
  };

  const getBurden = (t) => {
    if (t.transformer_type === 'CT' || t.type === 'CT') {
      return t.burden
        ? `M:${t.burden.metering_va || 0} P:${t.burden.protection_va || 0} VA`
        : t.input_parameters?.burden
        ? `${t.input_parameters.burden} VA`
        : 'N/A';
    } else if (t.transformer_type === 'PT' || t.type === 'PT') {
      return t.burden_va
        ? `${t.burden_va} VA`
        : t.input_parameters?.burden
        ? `${t.input_parameters.burden} VA`
        : 'N/A';
    } else if (t.transformer_type === 'POWER' || t.type === 'POWER') {
      return t.primary_voltage && t.secondary_voltage
        ? `${t.primary_voltage}V / ${t.secondary_voltage}V`
        : 'N/A';
    }
    return 'N/A';
  };

  const getAccuracy = (t) => {
    if (t.transformer_type === 'CT' || t.type === 'CT') {
      return t.accuracy_class
        ? `${t.accuracy_class.metering || ''} / ${t.accuracy_class.protection || ''}`
        : t.input_parameters?.accuracy_class
        ? `Class ${t.input_parameters.accuracy_class}`
        : 'N/A';
    } else if (t.transformer_type === 'PT' || t.type === 'PT') {
      return t.accuracy_class_pt
        ? `Class ${t.accuracy_class_pt}`
        : t.input_parameters?.accuracy_class
        ? `Class ${t.input_parameters.accuracy_class}`
        : 'N/A';
    } else if (t.transformer_type === 'POWER' || t.type === 'POWER') {
      return t.phase || 'N/A';
    }
    return 'N/A';
  };

  return (
    <div className="max-w-7xl mx-auto px-4">
      {/* Header with Enhanced Actions */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">📚 History</h1>
          <p className="text-gray-600 mt-1">View, manage, and export your calculations</p>
        </div>
        <div className="flex space-x-3">
          {selectedItems.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm(`Delete ${selectedItems.length} selected items?`)) {
                  toast.info('Batch delete coming soon!');
                  setSelectedItems([]);
                }
              }}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              🗑️ Delete ({selectedItems.length})
            </button>
          )}
          <Link to="/new-calculation" className="btn btn-secondary">
            ⚡ New Calculation
          </Link>
          <Link to="/quotation" className="btn btn-primary">
            📄 New Quotation
          </Link>
        </div>
      </div>

      {/* Advanced Filter Bar */}
      <div className="card mb-6 p-6">
        {/* Search and Layout Toggle */}
        <div className="flex gap-4 mb-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <input
              type="text"
              placeholder="🔍 Search by type, rating, or specs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
            />
          </div>
          
          {/* Layout Toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setLayoutMode('table')}
              className={`p-2 rounded-lg ${layoutMode === 'table' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
              title="Table View"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={() => setLayoutMode('cards')}
              className={`p-2 rounded-lg ${layoutMode === 'cards' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
              title="Card View"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM13 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2h-2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex gap-4 flex-wrap">
          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600"
          >
            <option value="date_desc">📅 Newest First</option>
            <option value="date_asc">📅 Oldest First</option>
            <option value="type">🔤 By Type</option>
            <option value="rating">📊 By Rating</option>
          </select>

          {/* Date Range */}
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600"
            placeholder="Start Date"
          />
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600"
            placeholder="End Date"
          />

          {/* Clear Filters */}
          {(searchQuery || dateRange.start || dateRange.end) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setDateRange({ start: '', end: '' });
              }}
              className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              ✕ Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setViewMode('transformers');
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className={`px-6 py-3 font-medium transition-colors rounded-t-lg ${
                viewMode === 'transformers'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              🔌 Transformer Specifications
            </button>
            <button
              onClick={() => {
                setViewMode('quotations');
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className={`px-6 py-3 font-medium transition-colors rounded-t-lg ${
                viewMode === 'quotations'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              💰 Quotations
            </button>
          </div>
        </div>
      </div>

      {/* Filters (only for transformers) */}
      {viewMode === 'transformers' && (
        <div className="card mb-6">
          <div className="flex items-center space-x-4">
            <span className="text-gray-600 font-medium">Filter by Type:</span>
            <div className="flex space-x-2">
              {['all', 'POWER', 'CT', 'PT'].map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    setFilter(type);
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === type
                      ? type === 'POWER'
                        ? 'bg-yellow-500 text-white'
                        : type === 'CT'
                        ? 'bg-blue-500 text-white'
                        : type === 'PT'
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {type === 'all' ? 'All' : type}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loading message="Loading history..." />
          </div>
        ) : transformers.length > 0 ? (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Rating / Ratio</th>
                    <th>Burden / Voltages</th>
                    <th>Accuracy / Phase</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transformers.map((t) => {
                    const displayType = t.transformer_type || t.type || 'N/A';
                    return (
                    <tr key={t.id}>
                      <td>
                        <span className={`badge ${
                          displayType === 'POWER' ? 'bg-yellow-500 text-white' : 
                          displayType === 'CT' ? 'badge-ct' : 
                          'badge-pt'
                        }`}>
                          {getTypeIcon(displayType)} {displayType}
                        </span>
                      </td>
                      <td>{getTransformerRating(t)}</td>
                      <td>{getBurden(t)}</td>
                      <td>{getAccuracy(t)}</td>
                      <td>{new Date(t.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="flex items-center space-x-3">
                          <Link
                            to={`/result/${t.id}`}
                            className="text-primary-600 hover:text-primary-800 font-medium"
                          >
                            View
                          </Link>
                          <button
                            onClick={() => handleDelete(t.id)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => downloadTransformerPDF(t.id)}
                            className="text-green-600 hover:text-green-800 font-medium"
                            title="Download PDF"
                          >
                            📄 PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  )})}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t">
                <div className="text-sm text-gray-600">
                  Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                  {pagination.total} results
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                    className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : viewMode === 'transformers' ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No calculations yet</h3>
            <p className="text-gray-600 mb-6">
              Start by creating your first transformer calculation
            </p>
            <Link to="/new-calculation" className="btn btn-primary">
              Create Calculation
            </Link>
          </div>
        ) : quotations.length > 0 ? (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Quotation #</th>
                    <th>Type</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((q) => (
                    <tr key={q.id}>
                      <td className="font-mono font-medium">{q.quotation_number}</td>
                      <td>
                        <span className={`badge ${
                          q.transformer_type === 'POWER' ? 'bg-yellow-500' :
                          q.transformer_type === 'CT' ? 'badge-ct' :
                          'badge-pt'
                        } text-white`}>
                          {q.transformer_type || 'N/A'}
                        </span>
                      </td>
                      <td>{q.customer_name || 'N/A'}</td>
                      <td className="font-semibold">
                        ₹{parseFloat(q.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <span className={`badge ${
                          q.status === 'draft' ? 'bg-gray-500' :
                          q.status === 'sent' ? 'bg-blue-500' :
                          q.status === 'approved' ? 'bg-green-500' :
                          'bg-red-500'
                        } text-white`}>
                          {q.status}
                        </span>
                      </td>
                      <td>{new Date(q.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="flex items-center space-x-3">
                          <Link
                            to={`/quotation/${q.id}`}
                            className="text-primary-600 hover:text-primary-800 font-medium"
                          >
                            View
                          </Link>
                          <button
                            onClick={() => handleDeleteQuotation(q.id)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t">
                <div className="text-sm text-gray-600">
                  Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                  {pagination.total} results
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                    className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💰</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No quotations yet</h3>
            <p className="text-gray-600 mb-6">
              Start by creating your first quotation
            </p>
            <Link to="/quotation" className="btn btn-primary">
              Create Quotation
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;

