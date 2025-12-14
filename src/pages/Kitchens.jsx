import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Search } from 'lucide-react';

// API Configuration
const API_BASE_URL = 'http://127.0.0.1:8000';

// Token Manager
const TokenManager = {
  getToken: () => sessionStorage.getItem('auth_token'),
  getAuthHeaders: () => ({
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${TokenManager.getToken()}`
  }),
  authenticatedFetch: async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...TokenManager.getAuthHeaders(),
        ...options.headers,
      },
    });
    if (response.status === 401) {
      sessionStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return response;
  }
};

// Modal Component
const Modal = ({ show, onClose, title, children }) => {
  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '500px',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const Kitchens = () => {
  const [kitchens, setKitchens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentKitchen, setCurrentKitchen] = useState({
    name: '',
    location: '',
    status: 'active'
  });

  // Fetch Kitchens with useCallback
  const fetchKitchens = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/kitchens`);
      const data = await response.json();
      
      if (response.ok) {
        setKitchens(data.kitchens || []);
      } else {
        setError(data.message || 'Failed to fetch kitchens');
      }
    } catch (err) {
      setError('Error fetching kitchens: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKitchens();
  }, [fetchKitchens]);

  // Filter kitchens based on search term
  const filteredKitchens = useMemo(() => {
    if (!searchTerm) return kitchens;
    
    const lowercasedSearch = searchTerm.toLowerCase();
    return kitchens.filter(kitchen => 
      kitchen.name.toLowerCase().includes(lowercasedSearch) ||
      kitchen.location.toLowerCase().includes(lowercasedSearch) ||
      kitchen.status.toLowerCase().includes(lowercasedSearch)
    );
  }, [kitchens, searchTerm]);

  // Kitchen CRUD Operations
  const handleAddKitchen = () => {
    setEditMode(false);
    setCurrentKitchen({
      name: '',
      location: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEditKitchen = (kitchen) => {
    setEditMode(true);
    setCurrentKitchen({
      id: kitchen.id,
      name: kitchen.name,
      location: kitchen.location,
      status: kitchen.status
    });
    setShowModal(true);
  };

  const handleSaveKitchen = async () => {
    // Validation
    if (!currentKitchen.name.trim()) {
      setError('Kitchen name is required');
      return;
    }

    if (!currentKitchen.location.trim()) {
      setError('Location is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/kitchens/${currentKitchen.id}`
        : `${API_BASE_URL}/api/kitchens`;
      
      const method = editMode ? 'PUT' : 'POST';

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify({
          name: currentKitchen.name.trim(),
          location: currentKitchen.location.trim(),
          status: currentKitchen.status
        })
      });

      const data = await response.json();

      if (response.ok) {
        setShowModal(false);
        fetchKitchens();
        setError('');
      } else {
        setError(data.message || 'Failed to save kitchen');
      }
    } catch (err) {
      setError('Error saving kitchen: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteKitchen = async (id) => {
    if (!window.confirm('Are you sure you want to delete this kitchen?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/kitchens/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchKitchens();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete kitchen');
      }
    } catch (err) {
      alert('Error deleting kitchen: ' + err.message);
    }
  };

  const getStatusColor = (status) => {
    return status === 'active' 
      ? { bg: '#dcfce7', text: '#166534' }
      : { bg: '#fee2e2', text: '#991b1b' };
  };

  // Clear error when modal opens/closes
  const handleModalClose = () => {
    setShowModal(false);
    setError('');
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700' }}>
            Kitchen Management
          </h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage kitchen locations and status</p>
        </div>
        <button
          onClick={handleAddKitchen}
          style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Plus size={18} /> Add Kitchen
        </button>
      </div>

      {error && (
        <div style={{
          marginBottom: '24px',
          padding: '12px 16px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <AlertCircle size={18} color="#dc2626" />
          <span style={{ fontSize: '14px', color: '#dc2626' }}>{error}</span>
        </div>
      )}

      {/* Search Bar */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ 
            position: 'absolute', 
            left: '16px', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: '#9ca3af' 
          }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search kitchens by name, location, or status..."
            style={{
              width: '100%',
              padding: '12px 16px 12px 44px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '14px',
              minHeight: '48px'
            }}
          />
        </div>
      </div>

      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}>
        {loading && kitchens.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading kitchens...
          </div>
        ) : filteredKitchens.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            {searchTerm ? 'No kitchens found matching your search.' : 'No kitchens found. Add your first kitchen!'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Name</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Location</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredKitchens.map((kitchen) => {
                  const statusColor = getStatusColor(kitchen.status);
                  return (
                    <tr key={kitchen.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '16px', fontWeight: '600', color: '#1f2937' }}>
                        {kitchen.name}
                      </td>
                      <td style={{ padding: '16px', color: '#6b7280' }}>
                        {kitchen.location}
                      </td>
                      <td style={{ padding: '16px' }}>
                        <span style={{
                          padding: '4px 12px',
                          background: statusColor.bg,
                          color: statusColor.text,
                          borderRadius: '6px',
                          fontSize: '13px',
                          fontWeight: '600',
                          textTransform: 'capitalize'
                        }}>
                          {kitchen.status}
                        </span>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleEditKitchen(kitchen)}
                          style={{
                            padding: '6px 12px',
                            background: '#dbeafe',
                            color: '#1e40af',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            marginRight: '8px'
                          }}
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteKitchen(kitchen.id)}
                          style={{
                            padding: '6px 12px',
                            background: '#fee2e2',
                            color: '#991b1b',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Kitchen Form Modal */}
      <Modal
        show={showModal}
        onClose={handleModalClose}
        title={editMode ? 'Edit Kitchen' : 'Add New Kitchen'}
      >
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Kitchen Name *
          </label>
          <input
            type="text"
            value={currentKitchen.name}
            onChange={(e) => setCurrentKitchen({ ...currentKitchen, name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="e.g., Main Kitchen, Pastry Kitchen"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Location *
          </label>
          <input
            type="text"
            value={currentKitchen.location}
            onChange={(e) => setCurrentKitchen({ ...currentKitchen, location: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="e.g., Ground Floor - Block A"
          />
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Status
          </label>
          <select
            value={currentKitchen.status}
            onChange={(e) => setCurrentKitchen({ ...currentKitchen, status: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSaveKitchen}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Kitchen'}
          </button>
          <button
            onClick={handleModalClose}
            style={{
              flex: 1,
              padding: '12px',
              background: '#e5e7eb',
              color: '#374151',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default Kitchens;