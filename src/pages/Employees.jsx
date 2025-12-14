import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, UserCheck, UserX, Shield, AlertCircle, X, Search } from 'lucide-react';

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

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentEmployee, setCurrentEmployee] = useState({
    first_name: '',
    last_name: '',
    mobile: '',
    address: '',
    email: '',
    role: 'user',
    password: '',
    password_confirmation: '',
    status: 'active'
  });

  // Roles Management State
  const [showRoleFormModal, setShowRoleFormModal] = useState(false);
  const [editRoleMode, setEditRoleMode] = useState(false);
  const [currentRole, setCurrentRole] = useState({ name: '', description: '' });

  // Fetch all data in parallel
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [employeesResponse, rolesResponse] = await Promise.all([
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/users`),
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/roles`)
      ]);

      const employeesData = await employeesResponse.json();
      const rolesData = await rolesResponse.json();

      if (employeesResponse.ok) {
        setEmployees(employeesData.users || []);
      } else {
        setError(employeesData.message || 'Failed to fetch employees');
      }

      if (rolesResponse.ok) {
        setRoles(rolesData.roles || []);
      }

    } catch (err) {
      setError('Error fetching data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Filter employees based on search term
  const filteredEmployees = useMemo(() => {
    if (!searchTerm) return employees;
    
    const lowercasedSearch = searchTerm.toLowerCase();
    return employees.filter(employee => 
      employee.first_name.toLowerCase().includes(lowercasedSearch) ||
      employee.last_name.toLowerCase().includes(lowercasedSearch) ||
      employee.email.toLowerCase().includes(lowercasedSearch) ||
      employee.mobile.toLowerCase().includes(lowercasedSearch) ||
      employee.role.toLowerCase().includes(lowercasedSearch) ||
      employee.status.toLowerCase().includes(lowercasedSearch) ||
      (employee.address && employee.address.toLowerCase().includes(lowercasedSearch))
    );
  }, [employees, searchTerm]);

  // Employee CRUD Operations
  const handleAddEmployee = () => {
    setEditMode(false);
    setCurrentEmployee({
      first_name: '',
      last_name: '',
      mobile: '',
      address: '',
      email: '',
      role: 'user',
      password: '',
      password_confirmation: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEditEmployee = (employee) => {
    setEditMode(true);
    setCurrentEmployee({
      id: employee.id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      mobile: employee.mobile,
      address: employee.address,
      email: employee.email,
      role: employee.role,
      status: employee.status,
      password: '',
      password_confirmation: ''
    });
    setShowModal(true);
  };

  const handleSaveEmployee = async () => {
    // Validation
    if (!currentEmployee.first_name.trim()) {
      setError('First name is required');
      return;
    }

    if (!currentEmployee.last_name.trim()) {
      setError('Last name is required');
      return;
    }

    if (!currentEmployee.email.trim()) {
      setError('Email is required');
      return;
    }

    if (!editMode && !currentEmployee.password) {
      setError('Password is required for new employees');
      return;
    }

    if (!editMode && currentEmployee.password !== currentEmployee.password_confirmation) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/users/${currentEmployee.id}`
        : `${API_BASE_URL}/api/users`;
      
      const method = editMode ? 'PUT' : 'POST';
      
      // Don't send password fields if they're empty during edit
      const payload = { 
        first_name: currentEmployee.first_name.trim(),
        last_name: currentEmployee.last_name.trim(),
        mobile: currentEmployee.mobile.trim(),
        address: currentEmployee.address.trim(),
        email: currentEmployee.email.trim(),
        role: currentEmployee.role,
        status: currentEmployee.status
      };

      if (!editMode || currentEmployee.password) {
        payload.password = currentEmployee.password;
        payload.password_confirmation = currentEmployee.password_confirmation;
      }

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        setShowModal(false);
        fetchAllData();
        setError('');
      } else {
        setError(data.message || 'Failed to save employee');
      }
    } catch (err) {
      setError('Error saving employee: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/users/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchAllData();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete employee');
      }
    } catch (err) {
      alert('Error deleting employee: ' + err.message);
    }
  };

  // Roles CRUD Operations
  const handleAddRole = () => {
    setEditRoleMode(false);
    setCurrentRole({ name: '', description: '' });
    setShowRoleFormModal(true);
  };

  const handleEditRole = (role) => {
    setEditRoleMode(true);
    setCurrentRole({ ...role });
    setShowRoleFormModal(true);
  };

  const handleSaveRole = async () => {
    if (!currentRole.name.trim()) {
      alert('Role name is required');
      return;
    }

    setLoading(true);

    try {
      const url = editRoleMode
        ? `${API_BASE_URL}/api/roles/${currentRole.id}`
        : `${API_BASE_URL}/api/roles`;
      
      const method = editRoleMode ? 'PUT' : 'POST';

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify({
          name: currentRole.name.trim(),
          description: currentRole.description?.trim() || ''
        })
      });

      const data = await response.json();

      if (response.ok) {
        setShowRoleFormModal(false);
        fetchAllData();
      } else {
        alert(data.message || 'Failed to save role');
      }
    } catch (err) {
      alert('Error saving role: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRole = async (id) => {
    if (!window.confirm('Are you sure you want to delete this role?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/roles/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchAllData();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete role');
      }
    } catch (err) {
      alert('Error deleting role: ' + err.message);
    }
  };

  // Clear error when modal opens/closes
  const handleModalClose = () => {
    setShowModal(false);
    setError('');
  };

  const handleRolesModalClose = () => {
    setShowRolesModal(false);
  };

  const handleRoleFormModalClose = () => {
    setShowRoleFormModal(false);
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
            Employee Management
          </h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage staff and user accounts</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => setShowRolesModal(true)}
            style={{
              padding: '10px 20px',
              background: '#6366f1',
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
            <Shield size={18} /> Manage Roles
          </button>
          <button
            onClick={handleAddEmployee}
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
            <Plus size={18} /> Add Employee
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
            placeholder="Search employees by name, email, mobile, role, or status..."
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
        {loading && employees.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading employees...
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            {searchTerm ? 'No employees found matching your search.' : 'No employees found. Add your first employee!'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Name</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Email</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Mobile</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Role</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '16px', fontWeight: '600', color: '#1f2937' }}>
                      {employee.first_name} {employee.last_name}
                    </td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>{employee.email}</td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>{employee.mobile}</td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 12px',
                        background: employee.role === 'admin' ? '#dbeafe' : 
                                   employee.role === 'manager' ? '#f0f9ff' : '#f3f4f6',
                        color: employee.role === 'admin' ? '#1e40af' : 
                              employee.role === 'manager' ? '#0369a1' : '#374151',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        textTransform: 'capitalize'
                      }}>
                        {employee.role}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 12px',
                        background: employee.status === 'active' ? '#dcfce7' : '#fee2e2',
                        color: employee.status === 'active' ? '#166534' : '#991b1b',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        {employee.status === 'active' ? <UserCheck size={14} /> : <UserX size={14} />}
                        {employee.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleEditEmployee(employee)}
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
                        onClick={() => handleDeleteEmployee(employee.id)}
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

      {/* Employee Form Modal */}
      <Modal
        show={showModal}
        onClose={handleModalClose}
        title={editMode ? 'Edit Employee' : 'Add New Employee'}
      >
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            First Name *
          </label>
          <input
            type="text"
            value={currentEmployee.first_name}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, first_name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="Enter first name"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Last Name *
          </label>
          <input
            type="text"
            value={currentEmployee.last_name}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, last_name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="Enter last name"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Email *
          </label>
          <input
            type="email"
            value={currentEmployee.email}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, email: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="employee@example.com"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Mobile
          </label>
          <input
            type="tel"
            value={currentEmployee.mobile}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, mobile: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="0771234567"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Address
          </label>
          <input
            type="text"
            value={currentEmployee.address}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, address: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="Enter address"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Role
          </label>
          <select
            value={currentEmployee.role}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, role: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          >
            {roles.length === 0 ? (
              <option value="user">User</option>
            ) : (
              roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name.charAt(0).toUpperCase() + role.name.slice(1)}
                </option>
              ))
            )}
          </select>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Status
          </label>
          <select
            value={currentEmployee.status}
            onChange={(e) => setCurrentEmployee({ ...currentEmployee, status: e.target.value })}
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

        {!editMode && (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Password *
              </label>
              <input
                type="password"
                value={currentEmployee.password}
                onChange={(e) => setCurrentEmployee({ ...currentEmployee, password: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="Enter password"
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Confirm Password *
              </label>
              <input
                type="password"
                value={currentEmployee.password_confirmation}
                onChange={(e) => setCurrentEmployee({ ...currentEmployee, password_confirmation: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="Confirm password"
              />
            </div>
          </>
        )}

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSaveEmployee}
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
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Employee'}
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

      {/* Roles Management Modal */}
      <Modal
        show={showRolesModal}
        onClose={handleRolesModalClose}
        title="Manage Roles"
      >
        <button
          onClick={handleAddRole}
          style={{
            width: '100%',
            padding: '12px',
            background: '#6366f1',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <Plus size={18} /> Add New Role
        </button>

        {roles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
            No roles found. Create your first role!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {roles.map((role) => (
              <div
                key={role.id}
                style={{
                  padding: '16px',
                  background: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                    {role.name}
                  </div>
                  {role.description && (
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      {role.description}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleEditRole(role)}
                    style={{
                      padding: '6px 12px',
                      background: '#dbeafe',
                      color: '#1e40af',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteRole(role.id)}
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
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Role Form Modal */}
      <Modal
        show={showRoleFormModal}
        onClose={handleRoleFormModalClose}
        title={editRoleMode ? 'Edit Role' : 'Add New Role'}
      >
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Role Name *
          </label>
          <input
            type="text"
            value={currentRole.name}
            onChange={(e) => setCurrentRole({ ...currentRole, name: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="e.g., admin, manager"
          />
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
            Description
          </label>
          <input
            type="text"
            value={currentRole.description || ''}
            onChange={(e) => setCurrentRole({ ...currentRole, description: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px'
            }}
            placeholder="Enter role description"
          />
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSaveRole}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px',
              background: loading ? '#9ca3af' : '#6366f1',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Saving...' : (editRoleMode ? 'Update' : 'Add') + ' Role'}
          </button>
          <button
            onClick={handleRoleFormModalClose}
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

export default Employees;