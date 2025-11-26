import React, { useState } from 'react';
import { Plus, Eye, CheckCircle, XCircle } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState([
    { 
      id: 1, 
      orderId: '#ORD-001', 
      table_id: 5,
      table: 'T-05', 
      waiter: 'John Doe',
      customer_id: null,
      order_type: 'dine-in',
      items: 3, 
      total_amount: 45.50,
      discount_amount: 0,
      tax_amount: 4.55,
      service_charge_amount: 2.28,
      payment_method: 'card',
      payment_status: 'unpaid',
      status: 'preparing', 
      time: '10:30 AM' 
    },
    { 
      id: 2, 
      orderId: '#ORD-002', 
      table_id: 12,
      table: 'T-12', 
      waiter: 'Jane Smith',
      customer_id: 1,
      order_type: 'dine-in',
      items: 2, 
      total_amount: 32.00,
      discount_amount: 0,
      tax_amount: 3.20,
      service_charge_amount: 1.60,
      payment_method: 'cash',
      payment_status: 'paid',
      status: 'served', 
      time: '10:45 AM' 
    }
  ]);

  const getStatusBadge = (status) => {
    const statusMap = {
      new: { class: 'status-reserved', text: 'New' },
      preparing: { class: 'status-cleaning', text: 'Preparing' },
      ready: { class: 'status-reserved', text: 'Ready' },
      served: { class: 'status-available', text: 'Served' },
      completed: { class: 'status-available', text: 'Completed' },
      cancelled: { class: 'status-occupied', text: 'Cancelled' }
    };
    return statusMap[status] || statusMap.new;
  };

  const handleStatusChange = (id, newStatus) => {
    setOrders(orders.map(order => 
      order.id === id ? { ...order, status: newStatus } : order
    ));
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2" style={{ fontSize: '32px', fontWeight: '700' }}>Order Management</h1>
          <p className="text-muted" style={{ fontSize: '16px' }}>View and manage all restaurant orders</p>
        </div>
       
      </div>

      {/* Card View for Touch Screen */}
      <div className="row g-4">
        {orders.map((order) => {
          const badge = getStatusBadge(order.status);
          return (
            <div key={order.id} className="col-md-6 col-lg-4">
              <div 
                style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  border: '2px solid #f3f4f6',
                  transition: 'all 0.2s'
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
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <h3 style={{ 
                      margin: '0 0 4px', 
                      fontSize: '22px', 
                      fontWeight: '700', 
                      color: '#1f2937' 
                    }}>
                      {order.orderId}
                    </h3>
                    <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
                      {order.table} • {order.time}
                    </p>
                  </div>
                  <span className={`status-badge ${badge.class}`} style={{ padding: '8px 14px', fontSize: '12px' }}>
                    {badge.text}
                  </span>
                </div>

                <div style={{
                  background: '#f9fafb',
                  padding: '16px',
                  borderRadius: '12px',
                  marginBottom: '16px'
                }}>
                  <div className="d-flex justify-content-between mb-2">
                    <span style={{ color: '#6b7280', fontSize: '14px' }}>Waiter</span>
                    <span style={{ fontWeight: '600', color: '#1f2937' }}>{order.waiter}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span style={{ color: '#6b7280', fontSize: '14px' }}>Items</span>
                    <span style={{ fontWeight: '600', color: '#1f2937' }}>{order.items} items</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span style={{ color: '#6b7280', fontSize: '14px' }}>Order Type</span>
                    <span style={{ 
                      fontWeight: '600', 
                      color: '#1f2937',
                      textTransform: 'capitalize'
                    }}>
                      {order.order_type}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span style={{ color: '#6b7280', fontSize: '14px' }}>Payment</span>
                    <span style={{ 
                      fontWeight: '600', 
                      color: '#1f2937',
                      textTransform: 'capitalize'
                    }}>
                      {order.payment_method}
                    </span>
                  </div>
                  <div style={{ 
                    borderTop: '2px dashed #e5e7eb', 
                    marginTop: '12px', 
                    paddingTop: '12px' 
                  }}>
                    <div className="d-flex justify-content-between">
                      <span style={{ fontWeight: '700', fontSize: '16px', color: '#1f2937' }}>Total</span>
                      <span style={{ fontWeight: '700', fontSize: '18px', color: '#1f2937' }}>
                        ${order.total_amount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    className="btn btn-sm flex-fill"
                    style={{ 
                      background: '#dbeafe', 
                      color: '#1e40af', 
                      border: 'none',
                      padding: '12px',
                      minHeight: '48px',
                      borderRadius: '10px',
                      fontWeight: '600',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <Eye size={16} /> View
                  </button>
                  {order.status !== 'completed' && order.status !== 'cancelled' && (
                    <>
                      <button
                        onClick={() => handleStatusChange(order.id, 'completed')}
                        className="btn btn-sm flex-fill"
                        style={{ 
                          background: '#d1fae5', 
                          color: '#065f46', 
                          border: 'none',
                          padding: '12px',
                          minHeight: '48px',
                          borderRadius: '10px',
                          fontWeight: '600',
                          fontSize: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <CheckCircle size={16} /> Done
                      </button>
                      <button
                        onClick={() => handleStatusChange(order.id, 'cancelled')}
                        className="btn btn-sm"
                        style={{ 
                          background: '#fee2e2', 
                          color: '#991b1b', 
                          border: 'none',
                          padding: '12px',
                          minHeight: '48px',
                          minWidth: '48px',
                          borderRadius: '10px'
                        }}
                      >
                        <XCircle size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Orders;