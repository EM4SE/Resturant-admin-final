import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Star } from 'lucide-react';
import Modal from '../components/Modal';

const Customers = () => {
  const [customers, setCustomers] = useState([
    { id: 1, name: 'Robert Johnson', phone: '+1 234-567-8901', email: 'robert@email.com', loyaltyPoints: 450, visits: 23, type: 'VIP' },
    { id: 2, name: 'Sarah Williams', phone: '+1 234-567-8902', email: 'sarah@email.com', loyaltyPoints: 230, visits: 12, type: 'Regular' },
    { id: 3, name: 'Michael Brown', phone: '+1 234-567-8903', email: 'michael@email.com', loyaltyPoints: 180, visits: 8, type: 'Regular' },
    { id: 4, name: 'Emily Davis', phone: '+1 234-567-8904', email: 'emily@email.com', loyaltyPoints: 95, visits: 5, type: 'New' }
  ]);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState({ 
    name: '', phone: '', email: '', loyaltyPoints: 0, visits: 0, type: 'New' 
  });

  const handleAdd = () => {
    setEditMode(false);
    setCurrentCustomer({ name: '', phone: '', email: '', loyaltyPoints: 0, visits: 0, type: 'New' });
    setShowModal(true);
  };

  const handleEdit = (customer) => {
    setEditMode(true);
    setCurrentCustomer(customer);
    setShowModal(true);
  };

  const handleSave = () => {
    if (editMode) {
      setCustomers(customers.map(c => c.id === currentCustomer.id ? currentCustomer : c));
    } else {
      setCustomers([...customers, { ...currentCustomer, id: customers.length + 1 }]);
    }
    setShowModal(false);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this customer?')) {
      setCustomers(customers.filter(c => c.id !== id));
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2">Customer Management</h1>
          <p className="text-muted">Manage customer profiles and loyalty points</p>
        </div>
        <button onClick={handleAdd} className="btn btn-gradient d-flex align-items-center gap-2">
          <Plus size={18} /> Add Customer
        </button>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
        <div className="table-responsive">
          <table className="table-custom">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Loyalty Points</th>
                <th>Total Visits</th>
                <th>Type</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td style={{ fontWeight: '600', color: '#1f2937' }}>{customer.name}</td>
                  <td style={{ color: '#6b7280' }}>{customer.phone}</td>
                  <td style={{ color: '#6b7280' }}>{customer.email}</td>
                  <td>
                    <div className="d-flex align-items-center gap-1">
                      <Star size={16} color="#f59e0b" fill="#f59e0b" />
                      <span style={{ fontWeight: '600', color: '#1f2937' }}>{customer.loyaltyPoints}</span>
                    </div>
                  </td>
                  <td style={{ color: '#6b7280' }}>{customer.visits} visits</td>
                  <td>
                    <span className={`status-badge ${
                      customer.type === 'VIP' ? 'status-reserved' : 
                      customer.type === 'Regular' ? 'status-available' : 'status-cleaning'
                    }`}>
                      {customer.type}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => handleEdit(customer)}
                      className="btn btn-sm btn-primary me-2"
                      style={{ background: '#dbeafe', color: '#1e40af', border: 'none' }}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(customer.id)}
                      className="btn btn-sm btn-danger"
                      style={{ background: '#fee2e2', color: '#991b1b', border: 'none' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editMode ? 'Edit Customer' : 'Add New Customer'}>
        <div className="mb-3">
          <label className="form-label">Customer Name</label>
          <input
            type="text"
            className="form-control"
            value={currentCustomer.name}
            onChange={(e) => setCurrentCustomer({ ...currentCustomer, name: e.target.value })}
            placeholder="Enter customer name"
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Phone</label>
          <input
            type="tel"
            className="form-control"
            value={currentCustomer.phone}
            onChange={(e) => setCurrentCustomer({ ...currentCustomer, phone: e.target.value })}
            placeholder="+1 234-567-8900"
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-control"
            value={currentCustomer.email}
            onChange={(e) => setCurrentCustomer({ ...currentCustomer, email: e.target.value })}
            placeholder="customer@email.com"
          />
        </div>

        <div className="row mb-3">
          <div className="col-md-6">
            <label className="form-label">Loyalty Points</label>
            <input
              type="number"
              className="form-control"
              value={currentCustomer.loyaltyPoints}
              onChange={(e) => setCurrentCustomer({ ...currentCustomer, loyaltyPoints: e.target.value })}
              placeholder="0"
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Total Visits</label>
            <input
              type="number"
              className="form-control"
              value={currentCustomer.visits}
              onChange={(e) => setCurrentCustomer({ ...currentCustomer, visits: e.target.value })}
              placeholder="0"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label">Customer Type</label>
          <select
            className="form-select"
            value={currentCustomer.type}
            onChange={(e) => setCurrentCustomer({ ...currentCustomer, type: e.target.value })}
          >
            <option value="New">New</option>
            <option value="Regular">Regular</option>
            <option value="VIP">VIP</option>
          </select>
        </div>

        <div className="d-flex gap-2">
          <button onClick={handleSave} className="btn btn-gradient flex-fill">
            {editMode ? 'Update' : 'Add'} Customer
          </button>
          <button onClick={() => setShowModal(false)} className="btn btn-secondary flex-fill">
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default Customers;