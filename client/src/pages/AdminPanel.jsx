import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    fetchData();
  }, [activeTab, pagination.page]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const response = await adminAPI.getStats();
        setStats(response.data.data);
      } else if (activeTab === 'users') {
        const response = await adminAPI.getUsers(pagination.page, pagination.limit);
        setUsers(response.data.data.users);
        setPagination(response.data.data.pagination);
      } else if (activeTab === 'transformers') {
        const response = await adminAPI.getAllTransformers(pagination.page, pagination.limit);
        setTransformers(response.data.data.transformers);
        setPagination(response.data.data.pagination);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch data';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, newRole);
      toast.success('User role updated successfully');
      fetchData();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update role';
      toast.error(message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await adminAPI.deleteUser(userId);
      toast.success('User deleted successfully');
      fetchData();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete user';
      toast.error(message);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'transformers', label: 'Transformers', icon: '⚡' },
  ];

  if (loading && !stats) {
    return <Loading />;
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Admin Panel</h1>
        <p className="text-gray-600 mt-1">Manage users, transformers, and system settings</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'overview' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card text-center">
            <div className="text-4xl font-bold text-primary-600">{stats.users.total}</div>
            <div className="text-gray-600 mt-1">Total Users</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl font-bold text-blue-600">{stats.transformers.total}</div>
            <div className="text-gray-600 mt-1">Total Calculations</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl font-bold text-green-600">{stats.transformers.ct_count}</div>
            <div className="text-gray-600 mt-1">CT Calculations</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl font-bold text-purple-600">{stats.transformers.pt_count}</div>
            <div className="text-gray-600 mt-1">PT Calculations</div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">User Management</h2>
          {loading ? (
            <Loading />
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td>{user.id}</td>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>
                          <select
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            className="form-input py-1 px-2 text-sm"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>{new Date(user.created_at).toLocaleDateString()}</td>
                        <td>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.pages > 1 && (
                <div className="flex justify-center mt-6 space-x-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.pages}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'transformers' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">All Calculations</h2>
          {loading ? (
            <Loading />
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Type</th>
                      <th>Rating</th>
                      <th>User</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transformers.map((t) => (
                      <tr key={t.id}>
                        <td>{t.id}</td>
                        <td>
                          <span className={`badge ${t.type === 'CT' ? 'badge-ct' : 'badge-pt'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td>
                          {t.type === 'CT'
                            ? `${t.input_parameters?.primary_current || 'N/A'}A/${t.input_parameters?.secondary_current || 'N/A'}A`
                            : `${(t.input_parameters?.primary_voltage || 0).toLocaleString()}V/${t.input_parameters?.secondary_voltage || 'N/A'}V`}
                        </td>
                        <td>{t.created_by_name || 'Unknown'}</td>
                        <td>{new Date(t.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.pages > 1 && (
                <div className="flex justify-center mt-6 space-x-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.pages}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Next
                  </button>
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

