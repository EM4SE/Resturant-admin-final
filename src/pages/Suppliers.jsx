import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Phone, Mail, MapPin, Search, Building, User } from 'lucide-react';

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
        maxWidth: '600px',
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

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [currentSupplier, setCurrentSupplier] = useState({
    name: '',
    business_name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    notes: ''
  });

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/suppliers`);
      const data = await response.json();
      
      if (response.ok) {
        setSuppliers(data.suppliers || []);
      } else {
        setError(data.message || 'Failed to fetch suppliers');
      }
    } catch (err) {
      setError('Error fetching suppliers: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // Filter suppliers based on search term
  const filteredSuppliers = useMemo(() => {
    if (!searchTerm) return suppliers;
    
    return suppliers.filter(supplier => 
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.business_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.contact_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.contact_phone.includes(searchTerm) ||
      (supplier.address && supplier.address.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [suppliers, searchTerm]);

  const handleAddSupplier = useCallback(() => {
    setEditMode(false);
    setCurrentSupplier({
      name: '',
      business_name: '',
      contact_email: '',
      contact_phone: '',
      address: '',
      notes: ''
    });
    setShowModal(true);
  }, []);

  const handleEditSupplier = useCallback((supplier) => {
    setEditMode(true);
    setCurrentSupplier({
      id: supplier.id,
      name: supplier.name,
      business_name: supplier.business_name,
      contact_email: supplier.contact_email,
      contact_phone: supplier.contact_phone,
      address: supplier.address,
      notes: supplier.notes || ''
    });
    setShowModal(true);
  }, []);

  const handleSaveSupplier = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/suppliers/${currentSupplier.id}`
        : `${API_BASE_URL}/api/suppliers`;
      
      const method = editMode ? 'PUT' : 'POST';

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify(currentSupplier)
      });

      const data = await response.json();

      if (response.ok) {
        setShowModal(false);
        fetchSuppliers();
        setError('');
      } else {
        setError(data.message || 'Failed to save supplier');
      }
    } catch (err) {
      setError('Error saving supplier: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [currentSupplier, editMode, fetchSuppliers]);

  const handleDeleteSupplier = useCallback(async (id) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/suppliers/${id}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (response.ok) {
        fetchSuppliers();
      } else {
        alert(data.message || 'Failed to delete supplier');
      }
    } catch (err) {
      alert('Error deleting supplier: ' + err.message);
    }
  }, [fetchSuppliers]);

  // Statistics
  const stats = useMemo(() => {
    const totalSuppliers = suppliers.length;
    const suppliersWithEmail = suppliers.filter(s => s.contact_email).length;
    const suppliersWithAddress = suppliers.filter(s => s.address).length;
    
    return { totalSuppliers, suppliersWithEmail, suppliersWithAddress };
  }, [suppliers]);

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
          <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700' }}>Suppliers</h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage your supplier contacts and information</p>
        </div>
        <button
          onClick={handleAddSupplier}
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
          <Plus size={18} /> Add Supplier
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
            placeholder="Search suppliers by name, business, email, phone, or address..."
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

      {/* Quick Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
            {stats.totalSuppliers}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>Total Suppliers</div>
        </div>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#059669' }}>
            {stats.suppliersWithEmail}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>With Email</div>
        </div>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#3b82f6' }}>
            {stats.suppliersWithAddress}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>With Address</div>
        </div>
      </div>

      {/* Results Count */}
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#6b7280', fontSize: '14px' }}>
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
        </div>
      </div>

      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}>
        {loading && suppliers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading suppliers...
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            {searchTerm ? 'No suppliers found matching your search.' : 'No suppliers found. Add your first supplier!'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Contact Name</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Business Name</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Email</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Phone</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Address</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '16px', fontWeight: '600', color: '#1f2937' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={16} color="#6b7280" />
                        {supplier.name}
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Building size={16} color="#6b7280" />
                        {supplier.business_name}
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6b7280' }}>
                        <Mail size={14} />
                        <span style={{ fontSize: '14px' }}>{supplier.contact_email}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6b7280' }}>
                        <Phone size={14} />
                        <span style={{ fontSize: '14px' }}>{supplier.contact_phone}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: '#6b7280', maxWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                        <MapPin size={14} style={{ marginTop: '2px', flexShrink: 0 }} />
                        <span style={{ fontSize: '14px', lineHeight: '1.4' }}>{supplier.address}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleEditSupplier(supplier)}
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
                        onClick={() => handleDeleteSupplier(supplier.id)}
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        show={showModal}
        onClose={() => setShowModal(false)}
        title={editMode ? 'Edit Supplier' : 'Add New Supplier'}
      >
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Contact Name
          </label>
          <input
            type="text"
            value={currentSupplier.name}
            onChange={(e) => setCurrentSupplier({ ...currentSupplier, name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="e.g., John Doe"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Business Name
          </label>
          <input
            type="text"
            value={currentSupplier.business_name}
            onChange={(e) => setCurrentSupplier({ ...currentSupplier, business_name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="e.g., Fresh Foods Ltd"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Email
            </label>
            <input
              type="email"
              value={currentSupplier.contact_email}
              onChange={(e) => setCurrentSupplier({ ...currentSupplier, contact_email: e.target.value })}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
              placeholder="contact@email.com"
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Phone
            </label>
            <input
              type="tel"
              value={currentSupplier.contact_phone}
              onChange={(e) => setCurrentSupplier({ ...currentSupplier, contact_phone: e.target.value })}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
              placeholder="+1234567890"
            />
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Address
          </label>
          <textarea
            value={currentSupplier.address}
            onChange={(e) => setCurrentSupplier({ ...currentSupplier, address: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px',
              minHeight: '80px'
            }}
            placeholder="Full address"
          />
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Notes (Optional)
          </label>
          <textarea
            value={currentSupplier.notes}
            onChange={(e) => setCurrentSupplier({ ...currentSupplier, notes: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px',
              minHeight: '80px'
            }}
            placeholder="Additional information about the supplier"
          />
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSaveSupplier}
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
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Supplier'}
          </button>
          <button
            onClick={() => setShowModal(false)}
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

export default Suppliers;