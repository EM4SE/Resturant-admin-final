import React, { useState } from 'react';
import { DollarSign, CreditCard, Printer } from 'lucide-react';

const Billing = () => {
  const [bills, setBills] = useState([
    { id: 1, billId: '#BILL-001', orderId: '#ORD-001', table: 'T-05', subtotal: 45.50, tax: 4.55, serviceCharge: 2.28, total: 52.33, paymentMethod: 'Card', status: 'paid', date: '2024-01-15' },
    { id: 2, billId: '#BILL-002', orderId: '#ORD-002', table: 'T-12', subtotal: 32.00, tax: 3.20, serviceCharge: 1.60, total: 36.80, paymentMethod: 'Cash', status: 'paid', date: '2024-01-15' },
    { id: 3, billId: '#BILL-003', orderId: '#ORD-003', table: 'T-08', subtotal: 78.25, tax: 7.83, serviceCharge: 3.91, total: 89.99, paymentMethod: 'Online', status: 'unpaid', date: '2024-01-15' }
  ]);

  const handlePrint = (bill) => {
    alert(`Printing bill: ${bill.billId}`);
  };

  const handleMarkPaid = (id) => {
    setBills(bills.map(bill => 
      bill.id === id ? { ...bill, status: 'paid' } : bill
    ));
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-2">Billing & Payments</h1>
        <p className="text-muted">Process payments and generate invoices</p>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card-hover" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #f3f4f6'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '10px',
              background: '#d1fae5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <DollarSign size={24} color="#10b981" />
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>$179.12</h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>Total Revenue Today</p>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card-hover" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #f3f4f6'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '10px',
              background: '#dbeafe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <CreditCard size={24} color="#3b82f6" />
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>2</h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>Paid Bills</p>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card-hover" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #f3f4f6'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '10px',
              background: '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <DollarSign size={24} color="#ef4444" />
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>1</h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>Pending Bills</p>
          </div>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
        <div className="table-responsive">
          <table className="table-custom">
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Order ID</th>
                <th>Table</th>
                <th>Subtotal</th>
                <th>Tax</th>
                <th>Service</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id}>
                  <td style={{ fontWeight: '600', color: '#1f2937' }}>{bill.billId}</td>
                  <td style={{ color: '#6b7280' }}>{bill.orderId}</td>
                  <td style={{ color: '#6b7280' }}>{bill.table}</td>
                  <td style={{ color: '#6b7280' }}>${bill.subtotal}</td>
                  <td style={{ color: '#6b7280' }}>${bill.tax}</td>
                  <td style={{ color: '#6b7280' }}>${bill.serviceCharge}</td>
                  <td style={{ fontWeight: '600', color: '#1f2937' }}>${bill.total}</td>
                  <td style={{ color: '#6b7280' }}>{bill.paymentMethod}</td>
                  <td>
                    <span className={`status-badge ${bill.status === 'paid' ? 'status-available' : 'status-occupied'}`}>
                      {bill.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => handlePrint(bill)}
                      className="btn btn-sm me-2"
                      style={{ background: '#dbeafe', color: '#1e40af', border: 'none' }}
                    >
                      <Printer size={16} />
                    </button>
                    {bill.status === 'unpaid' && (
                      <button
                        onClick={() => handleMarkPaid(bill.id)}
                        className="btn btn-sm"
                        style={{ background: '#d1fae5', color: '#065f46', border: 'none' }}
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Billing;