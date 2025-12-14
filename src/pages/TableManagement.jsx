import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Merge, Split, Users, UserCheck } from 'lucide-react';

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
const Modal = ({ show, onClose, title, children, wide = false }) => {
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
        maxWidth: wide ? '900px' : '500px',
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

const TableManagement = () => {
  const [tables, setTables] = useState([]);
  const [tableMerges, setTableMerges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentTable, setCurrentTable] = useState({ 
    code: '', 
    capacity: '', 
    reserved_seats: 0,
    zone: '', 
    status: 'available',
    description: '',
    location: '',
    table_type: 'standard',
    min_occupancy: '',
    max_occupancy: '',
    features: []
  });
  const [mergeData, setMergeData] = useState({
    table_id_1: '',
    table_id_2: '',
    table_id_3: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [mergeErrors, setMergeErrors] = useState({});

  const tableFeatures = [
    'wheelchair_accessible',
    'outdoor',
    'window_view',
    'private_room',
    'power_outlets',
    'high_chair'
  ];

  const tableTypes = [
    { value: 'standard', label: 'Standard' },
    { value: 'booth', label: 'Booth' },
    { value: 'bar', label: 'Bar Counter' },
    { value: 'high_top', label: 'High Top' },
    { value: 'family', label: 'Family Style' },
    { value: 'round', label: 'Round' },
    { value: 'oval', label: 'Oval' }
  ];

  // Fetch Tables
  const fetchTables = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/tables`);
      const data = await response.json();
      
      if (response.ok) {
        setTables(data.tables || []);
      } else {
        setError(data.message || 'Failed to fetch tables');
      }
    } catch (err) {
      setError('Error fetching tables: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Table Merges
  const fetchTableMerges = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/table-merges`);
      const data = await response.json();
      
      if (response.ok) {
        setTableMerges(data.table_merges || []);
      }
    } catch (err) {
      console.error('Error fetching table merges:', err);
    }
  };

  useEffect(() => {
    fetchTables();
    fetchTableMerges();
  }, []);

  // Form Validations
  const validateTableForm = () => {
    const errors = {};

    if (!currentTable.code?.trim()) {
      errors.code = 'Table code is required';
    } else if (currentTable.code.length > 20) {
      errors.code = 'Table code must be less than 20 characters';
    }

    if (!currentTable.capacity || currentTable.capacity <= 0) {
      errors.capacity = 'Capacity must be greater than 0';
    } else if (currentTable.capacity > 50) {
      errors.capacity = 'Capacity cannot exceed 50 persons';
    }

    if (currentTable.reserved_seats < 0) {
      errors.reserved_seats = 'Reserved seats cannot be negative';
    } else if (parseInt(currentTable.reserved_seats) > parseInt(currentTable.capacity || 0)) {
      errors.reserved_seats = 'Reserved seats cannot exceed total capacity';
    }

    if (!currentTable.zone?.trim()) {
      errors.zone = 'Zone is required';
    }

    if (currentTable.min_occupancy && currentTable.min_occupancy > currentTable.capacity) {
      errors.min_occupancy = 'Minimum occupancy cannot exceed capacity';
    }

    if (currentTable.max_occupancy && currentTable.max_occupancy > currentTable.capacity) {
      errors.max_occupancy = 'Maximum occupancy cannot exceed capacity';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateMergeForm = () => {
    const errors = {};

    if (!mergeData.table_id_1) {
      errors.table_id_1 = 'First table is required';
    }

    if (!mergeData.table_id_2) {
      errors.table_id_2 = 'Second table is required';
    }

    if (mergeData.table_id_1 && mergeData.table_id_2 && mergeData.table_id_1 === mergeData.table_id_2) {
      errors.table_id_2 = 'Cannot merge the same table';
    }

    if (mergeData.table_id_3) {
      if (mergeData.table_id_3 === mergeData.table_id_1 || mergeData.table_id_3 === mergeData.table_id_2) {
        errors.table_id_3 = 'Cannot merge duplicate tables';
      }
    }

    setMergeErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAdd = () => {
    setEditMode(false);
    setCurrentTable({ 
      code: '', 
      capacity: '', 
      reserved_seats: 0, 
      zone: '', 
      status: 'available',
      description: '',
      location: '',
      table_type: 'standard',
      min_occupancy: '',
      max_occupancy: '',
      features: []
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleEdit = (table) => {
    setEditMode(true);
    setCurrentTable({
      id: table.id,
      code: table.code,
      capacity: table.capacity,
      reserved_seats: table.reserved_seats || 0,
      zone: table.zone,
      status: table.status,
      description: table.description || '',
      location: table.location || '',
      table_type: table.table_type || 'standard',
      min_occupancy: table.min_occupancy || '',
      max_occupancy: table.max_occupancy || '',
      features: table.features || []
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!validateTableForm()) return;

    setLoading(true);
    setError('');

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/tables/${currentTable.id}`
        : `${API_BASE_URL}/api/tables`;
      
      const method = editMode ? 'PUT' : 'POST';

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify(currentTable)
      });

      const data = await response.json();

      if (response.ok) {
        setShowModal(false);
        fetchTables();
        setError('');
      } else {
        setError(data.message || 'Failed to save table');
      }
    } catch (err) {
      setError('Error saving table: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this table?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/tables/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchTables();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete table');
      }
    } catch (err) {
      alert('Error deleting table: ' + err.message);
    }
  };

  // Feature toggle handler
  const handleFeatureToggle = (feature) => {
    setCurrentTable(prev => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter(f => f !== feature)
        : [...prev.features, feature]
    }));
  };

  // Table Merge Functions
  const handleMergeTables = () => {
    setMergeData({ table_id_1: '', table_id_2: '', table_id_3: '' });
    setMergeErrors({});
    setShowMergeModal(true);
  };

  const handleSaveMerge = async () => {
    if (!validateMergeForm()) return;

    setLoading(true);
    setError('');

    try {
      const payload = {
        table_id_1: parseInt(mergeData.table_id_1),
        table_id_2: parseInt(mergeData.table_id_2),
        ...(mergeData.table_id_3 && { table_id_3: parseInt(mergeData.table_id_3) })
      };

      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/table-merges`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        setShowMergeModal(false);
        fetchTables();
        fetchTableMerges();
        setError('');
      } else {
        setError(data.message || 'Failed to merge tables');
      }
    } catch (err) {
      setError('Error merging tables: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUnmerge = async (mergeId) => {
    if (!window.confirm('Are you sure you want to unmerge these tables?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/table-merges/${mergeId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchTables();
        fetchTableMerges();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to unmerge tables');
      }
    } catch (err) {
      alert('Error unmerging tables: ' + err.message);
    }
  };

  // Get available tables for merging (tables that are available and not already in a merge)
  const getAvailableTablesForMerge = () => {
    const mergedTableIds = new Set();
    tableMerges.forEach(merge => {
      if (merge.table1) mergedTableIds.add(merge.table1.id);
      if (merge.table2) mergedTableIds.add(merge.table2.id);
      if (merge.table3) mergedTableIds.add(merge.table3.id);
    });

    return tables.filter(table => 
      table.status === 'available' && 
      !mergedTableIds.has(table.id) &&
      table.reserved_seats === 0 // Only tables with no reserved seats can be merged
    );
  };

  // ADMIN PANEL: Allow all tables to be modified (remove restrictions)
  const canTableBeModified = (table) => {
    return true; // Admin can edit any table regardless of status
  };

  // Only restrict merging for occupied/reserved tables
  const canTableBeMerged = (table) => {
    return table.status === 'available' && table.reserved_seats === 0;
  };

  const availableTables = getAvailableTablesForMerge();

  // Calculate available seats
  const getAvailableSeats = (table) => {
    return parseInt(table.capacity) - parseInt(table.reserved_seats || 0);
  };

  // Feature labels
  const getFeatureLabel = (feature) => {
    const labels = {
      wheelchair_accessible: 'Wheelchair Accessible',
      outdoor: 'Outdoor',
      window_view: 'Window View',
      private_room: 'Private Room',
      power_outlets: 'Power Outlets',
      high_chair: 'High Chair Available'
    };
    return labels[feature] || feature;
  };

  // Get status warning message for occupied/reserved tables
  const getStatusWarning = (table) => {
    if (table.status === 'occupied') {
      return 'Currently occupied by customers';
    } else if (table.status === 'reserved') {
      return 'Has active reservation';
    }
    return null;
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', fontWeight: '700' }}>
            Table Management - Admin Panel
          </h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '16px' }}>
            Full administrative control over all tables and seating arrangements
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button 
            onClick={handleMergeTables}
            disabled={availableTables.length < 2}
            style={{
              padding: '16px 28px',
              background: availableTables.length < 2 ? '#9ca3af' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: availableTables.length < 2 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              minHeight: '56px'
            }}
          >
            <Merge size={22} /> Merge Tables
          </button>
          <button 
            onClick={handleAdd}
            style={{
              padding: '16px 28px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              minHeight: '56px'
            }}
          >
            <Plus size={22} /> Add Table
          </button>
        </div>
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

      {/* Active Table Merges Section */}
      {tableMerges.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: '24px', fontWeight: '600' }}>
            Active Table Merges
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '20px'
          }}>
            {tableMerges.map((merge) => (
              <div key={merge.id} style={{
                background: 'white',
                borderRadius: '16px',
                padding: '20px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                border: '3px solid #3b82f6',
                position: 'relative'
              }}>
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <h3 style={{ 
                    margin: '0 0 12px', 
                    fontSize: '20px', 
                    fontWeight: '700', 
                    color: '#1f2937' 
                  }}>
                    Merged Table Group
                  </h3>
                  <div style={{ 
                    display: 'flex', 
                    flexWrap: 'wrap', 
                    gap: '8px', 
                    justifyContent: 'center',
                    marginBottom: '12px'
                  }}>
                    {merge.table1 && (
                      <span style={{
                        padding: '6px 12px',
                        background: '#dbeafe',
                        color: '#1e40af',
                        borderRadius: '20px',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        {merge.table1.code}
                      </span>
                    )}
                    {merge.table2 && (
                      <span style={{
                        padding: '6px 12px',
                        background: '#dbeafe',
                        color: '#1e40af',
                        borderRadius: '20px',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        {merge.table2.code}
                      </span>
                    )}
                    {merge.table3 && (
                      <span style={{
                        padding: '6px 12px',
                        background: '#dbeafe',
                        color: '#1e40af',
                        borderRadius: '20px',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        {merge.table3.code}
                      </span>
                    )}
                  </div>
                  <p style={{ 
                    margin: '0', 
                    color: '#6b7280', 
                    fontSize: '14px',
                    fontStyle: 'italic'
                  }}>
                    Merged by {merge.user?.name || 'System'} • {new Date(merge.merged_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => handleUnmerge(merge.id)}
                  style={{
                    width: '100%',
                    background: '#fee2e2',
                    color: '#dc2626',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '10px',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    marginTop: '12px'
                  }}
                >
                  <Split size={16} /> Unmerge Tables
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Individual Tables Section */}
      <h2 style={{ margin: '0 0 16px', fontSize: '24px', fontWeight: '600' }}>
        All Tables
      </h2>
      {loading && tables.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          Loading tables...
        </div>
      ) : tables.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          No tables found. Add your first table!
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '24px'
        }}>
          {tables.map((table) => {
            const availableSeats = getAvailableSeats(table);
            const canModify = canTableBeModified(table);
            const canMerge = canTableBeMerged(table);
            const statusWarning = getStatusWarning(table);
            
            return (
              <div key={table.id}>
                <div 
                  style={{
                    background: 'white',
                    borderRadius: '16px',
                    padding: '24px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    border: `3px solid ${
                      table.status === 'available' ? '#10b981' :
                      table.status === 'occupied' ? '#ef4444' :
                      table.status === 'reserved' ? '#3b82f6' : '#f59e0b'
                    }`,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    position: 'relative'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                  }}
                >
                  {/* Status Warning Badge */}
                  {statusWarning && (
                    <div style={{
                      position: 'absolute',
                      top: '-8px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: '#fee2e2',
                      color: '#dc2626',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '600',
                      border: '1px solid #fecaca',
                      whiteSpace: 'nowrap'
                    }}>
                      {statusWarning}
                    </div>
                  )}

                  <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                    <h2 style={{ 
                      margin: '0 0 8px', 
                      fontSize: '32px', 
                      fontWeight: '700', 
                      color: '#1f2937' 
                    }}>
                      {table.code}
                    </h2>
                    <p style={{ margin: '0 0 12px', color: '#6b7280', fontSize: '15px' }}>
                      {table.capacity} Persons • {table.zone}
                    </p>
                    
                    {/* Enhanced Seat Count Display */}
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'center', 
                      gap: '16px',
                      marginBottom: '12px',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '4px',
                        padding: '6px 12px',
                        background: '#f0f9ff',
                        borderRadius: '8px',
                        border: '1px solid #bae6fd'
                      }}>
                        <Users size={14} color="#0369a1" />
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#0369a1' }}>
                          Total: {table.capacity}
                        </span>
                      </div>
                      
                      {table.reserved_seats > 0 && (
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '4px',
                          padding: '6px 12px',
                          background: '#fffbeb',
                          borderRadius: '8px',
                          border: '1px solid #fed7aa'
                        }}>
                          <UserCheck size={14} color="#d97706" />
                          <span style={{ fontSize: '13px', fontWeight: '600', color: '#d97706' }}>
                            Reserved: {table.reserved_seats}
                          </span>
                        </div>
                      )}
                      
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '4px',
                        padding: '6px 12px',
                        background: '#f0fdf4',
                        borderRadius: '8px',
                        border: '1px solid #bbf7d0'
                      }}>
                        <Users size={14} color="#16a34a" />
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#16a34a' }}>
                          Available: {availableSeats}
                        </span>
                      </div>
                    </div>

                    <span 
                      style={{ 
                        padding: '10px 20px', 
                        fontSize: '14px',
                        display: 'inline-block',
                        textTransform: 'capitalize',
                        borderRadius: '8px',
                        fontWeight: '600',
                        background: 
                          table.status === 'available' ? '#dcfce7' :
                          table.status === 'occupied' ? '#fee2e2' :
                          table.status === 'reserved' ? '#dbeafe' : '#fef3c7',
                        color:
                          table.status === 'available' ? '#166534' :
                          table.status === 'occupied' ? '#991b1b' :
                          table.status === 'reserved' ? '#1e40af' : '#92400e'
                      }}
                    >
                      {table.status}
                      {!canMerge && table.status === 'available' && ' (Has Reservations)'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                    <button
                      onClick={() => handleEdit(table)}
                      style={{ 
                        flex: 1,
                        background: '#dbeafe', 
                        color: '#1e40af', 
                        border: 'none',
                        padding: '12px',
                        minHeight: '48px',
                        borderRadius: '10px',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Edit2 size={16} /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(table.id)}
                      disabled={table.status === 'occupied' || table.status === 'reserved'}
                      style={{ 
                        flex: 1,
                        background: (table.status === 'occupied' || table.status === 'reserved') ? '#e5e7eb' : '#fee2e2', 
                        color: (table.status === 'occupied' || table.status === 'reserved') ? '#9ca3af' : '#991b1b', 
                        border: 'none',
                        padding: '12px',
                        minHeight: '48px',
                        borderRadius: '10px',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: (table.status === 'occupied' || table.status === 'reserved') ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Table Modal - LANDSCAPE LARGE FORM */}
      <Modal show={showModal} onClose={() => setShowModal(false)} title={editMode ? 'Edit Table' : 'Add New Table'} wide={true}>
        {/* Status Warning for Occupied/Reserved Tables */}
        {editMode && (currentTable.status === 'occupied' || currentTable.status === 'reserved') && (
          <div style={{
            marginBottom: '20px',
            padding: '12px 16px',
            background: '#fffbeb',
            border: '1px solid #fed7aa',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={18} color="#d97706" />
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
                {currentTable.status === 'occupied' ? 'Table is Currently Occupied' : 'Table Has Active Reservation'}
              </p>
              <p style={{ margin: 0, fontSize: '13px', color: '#b45309' }}>
                {currentTable.status === 'occupied' 
                  ? 'This table is currently being used by customers. Changes may affect active orders.' 
                  : 'This table has an active reservation. Changes may affect upcoming bookings.'}
              </p>
            </div>
          </div>
        )}

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: '1fr 1fr', 
          gap: '24px',
          marginBottom: '24px'
        }}>
          {/* Left Column - Basic Information */}
          <div>
            <h4 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
              Basic Information
            </h4>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Table Code *
              </label>
              <input
                type="text"
                value={currentTable.code}
                onChange={(e) => setCurrentTable({ ...currentTable, code: e.target.value })}
                placeholder="e.g., TBL-001"
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: formErrors.code ? '1px solid #dc2626' : '1px solid #e5e7eb'
                }}
              />
              {formErrors.code && (
                <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                  {formErrors.code}
                </p>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Table Type
              </label>
              <select
                value={currentTable.table_type}
                onChange={(e) => setCurrentTable({ ...currentTable, table_type: e.target.value })}
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb'
                }}
              >
                {tableTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Zone *
              </label>
              <input
                type="text"
                value={currentTable.zone}
                onChange={(e) => setCurrentTable({ ...currentTable, zone: e.target.value })}
                placeholder="e.g., Main Hall, VIP, Outdoor"
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: formErrors.zone ? '1px solid #dc2626' : '1px solid #e5e7eb'
                }}
              />
              {formErrors.zone && (
                <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                  {formErrors.zone}
                </p>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Location
              </label>
              <input
                type="text"
                value={currentTable.location}
                onChange={(e) => setCurrentTable({ ...currentTable, location: e.target.value })}
                placeholder="e.g., Near entrance, Corner spot"
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb'
                }}
              />
            </div>
          </div>

          {/* Right Column - Capacity & Status */}
          <div>
            <h4 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
              Capacity & Status
            </h4>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Capacity *
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={currentTable.capacity}
                onChange={(e) => setCurrentTable({ ...currentTable, capacity: e.target.value })}
                placeholder="Number of persons"
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: formErrors.capacity ? '1px solid #dc2626' : '1px solid #e5e7eb'
                }}
              />
              {formErrors.capacity && (
                <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                  {formErrors.capacity}
                </p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                  Min Occupancy
                </label>
                <input
                  type="number"
                  min="1"
                  max={currentTable.capacity || 50}
                  value={currentTable.min_occupancy}
                  onChange={(e) => setCurrentTable({ ...currentTable, min_occupancy: e.target.value })}
                  placeholder="Min"
                  style={{ 
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    minHeight: '48px',
                    borderRadius: '8px',
                    border: formErrors.min_occupancy ? '1px solid #dc2626' : '1px solid #e5e7eb'
                  }}
                />
                {formErrors.min_occupancy && (
                  <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                    {formErrors.min_occupancy}
                  </p>
                )}
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                  Max Occupancy
                </label>
                <input
                  type="number"
                  min="1"
                  max={currentTable.capacity || 50}
                  value={currentTable.max_occupancy}
                  onChange={(e) => setCurrentTable({ ...currentTable, max_occupancy: e.target.value })}
                  placeholder="Max"
                  style={{ 
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    minHeight: '48px',
                    borderRadius: '8px',
                    border: formErrors.max_occupancy ? '1px solid #dc2626' : '1px solid #e5e7eb'
                  }}
                />
                {formErrors.max_occupancy && (
                  <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                    {formErrors.max_occupancy}
                  </p>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Reserved Seats
              </label>
              <input
                type="number"
                min="0"
                max={currentTable.capacity || 50}
                value={currentTable.reserved_seats}
                onChange={(e) => setCurrentTable({ ...currentTable, reserved_seats: e.target.value })}
                placeholder="Number of reserved seats"
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: formErrors.reserved_seats ? '1px solid #dc2626' : '1px solid #e5e7eb'
                }}
              />
              {formErrors.reserved_seats && (
                <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '12px' }}>
                  {formErrors.reserved_seats}
                </p>
              )}
              <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: '12px' }}>
                Available seats: {Math.max(0, (parseInt(currentTable.capacity) || 0) - (parseInt(currentTable.reserved_seats) || 0))}
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Status
              </label>
              <select
                value={currentTable.status}
                onChange={(e) => setCurrentTable({ ...currentTable, status: e.target.value })}
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '14px',
                  minHeight: '48px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb'
                }}
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="cleaning">Cleaning</option>
              </select>
            </div>
          </div>
        </div>

        {/* Features Section - Full Width */}
        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
            Features
          </h4>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '12px' 
          }}>
            {tableFeatures.map(feature => (
              <label key={feature} style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                cursor: 'pointer',
                background: currentTable.features.includes(feature) ? '#f0f9ff' : 'white'
              }}>
                <input
                  type="checkbox"
                  checked={currentTable.features.includes(feature)}
                  onChange={() => handleFeatureToggle(feature)}
                  style={{ margin: 0 }}
                />
                <span style={{ fontSize: '14px', fontWeight: '500' }}>
                  {getFeatureLabel(feature)}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Description - Full Width */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Description
          </label>
          <textarea
            value={currentTable.description}
            onChange={(e) => setCurrentTable({ ...currentTable, description: e.target.value })}
            placeholder="Additional notes or description about this table..."
            rows="3"
            style={{ 
              width: '100%',
              padding: '12px 16px',
              fontSize: '14px',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              resize: 'vertical'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={handleSave}
            disabled={loading}
            style={{ 
              flex: 1,
              padding: '16px',
              fontSize: '16px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Table'}
          </button>
          <button 
            onClick={() => setShowModal(false)}
            style={{ 
              flex: 1,
              padding: '16px',
              fontSize: '16px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600',
              background: '#e5e7eb',
              color: '#374151',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Merge Tables Modal */}
      <Modal show={showMergeModal} onClose={() => setShowMergeModal(false)} title="Merge Tables">
        <div style={{ marginBottom: '20px' }}>
          <p style={{ margin: '0 0 16px', color: '#6b7280', fontSize: '14px' }}>
            Select tables to merge. Only available tables with no reserved seats can be merged.
          </p>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '15px', fontWeight: '600' }}>
              First Table *
            </label>
            <select
              value={mergeData.table_id_1}
              onChange={(e) => setMergeData({ ...mergeData, table_id_1: e.target.value })}
              style={{ 
                width: '100%',
                padding: '14px 16px',
                fontSize: '15px',
                minHeight: '52px',
                borderRadius: '10px',
                border: mergeErrors.table_id_1 ? '1px solid #dc2626' : '1px solid #e5e7eb'
              }}
            >
              <option value="">Select first table</option>
              {availableTables.map(table => (
                <option key={table.id} value={table.id}>
                  {table.code} ({table.capacity} persons, {getAvailableSeats(table)} available) - {table.zone}
                </option>
              ))}
            </select>
            {mergeErrors.table_id_1 && (
              <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '13px' }}>
                {mergeErrors.table_id_1}
              </p>
            )}
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '15px', fontWeight: '600' }}>
              Second Table *
            </label>
            <select
              value={mergeData.table_id_2}
              onChange={(e) => setMergeData({ ...mergeData, table_id_2: e.target.value })}
              style={{ 
                width: '100%',
                padding: '14px 16px',
                fontSize: '15px',
                minHeight: '52px',
                borderRadius: '10px',
                border: mergeErrors.table_id_2 ? '1px solid #dc2626' : '1px solid #e5e7eb'
              }}
            >
              <option value="">Select second table</option>
              {availableTables
                .filter(table => table.id !== parseInt(mergeData.table_id_1))
                .map(table => (
                  <option key={table.id} value={table.id}>
                    {table.code} ({table.capacity} persons, {getAvailableSeats(table)} available) - {table.zone}
                  </option>
                ))
              }
            </select>
            {mergeErrors.table_id_2 && (
              <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '13px' }}>
                {mergeErrors.table_id_2}
              </p>
            )}
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '15px', fontWeight: '600' }}>
              Third Table (Optional)
            </label>
            <select
              value={mergeData.table_id_3}
              onChange={(e) => setMergeData({ ...mergeData, table_id_3: e.target.value })}
              style={{ 
                width: '100%',
                padding: '14px 16px',
                fontSize: '15px',
                minHeight: '52px',
                borderRadius: '10px',
                border: mergeErrors.table_id_3 ? '1px solid #dc2626' : '1px solid #e5e7eb'
              }}
            >
              <option value="">Select third table (optional)</option>
              {availableTables
                .filter(table => 
                  table.id !== parseInt(mergeData.table_id_1) && 
                  table.id !== parseInt(mergeData.table_id_2)
                )
                .map(table => (
                  <option key={table.id} value={table.id}>
                    {table.code} ({table.capacity} persons, {getAvailableSeats(table)} available) - {table.zone}
                  </option>
                ))
              }
            </select>
            {mergeErrors.table_id_3 && (
              <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '13px' }}>
                {mergeErrors.table_id_3}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={handleSaveMerge}
            disabled={loading || !mergeData.table_id_1 || !mergeData.table_id_2}
            style={{ 
              flex: 1,
              padding: '16px',
              fontSize: '16px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600',
              background: (loading || !mergeData.table_id_1 || !mergeData.table_id_2) ? '#9ca3af' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              cursor: (loading || !mergeData.table_id_1 || !mergeData.table_id_2) ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Merging...' : 'Merge Tables'}
          </button>
          <button 
            onClick={() => setShowMergeModal(false)}
            style={{ 
              flex: 1,
              padding: '16px',
              fontSize: '16px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600',
              background: '#e5e7eb',
              color: '#374151',
              border: 'none',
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

export default TableManagement;