import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download, Calendar } from 'lucide-react';

const Reports = () => {
  const [reportType, setReportType] = useState('sales');

  const salesData = [
    { day: 'Mon', sales: 4200, orders: 45 },
    { day: 'Tue', sales: 3800, orders: 38 },
    { day: 'Wed', sales: 5100, orders: 52 },
    { day: 'Thu', sales: 4600, orders: 48 },
    { day: 'Fri', sales: 6200, orders: 65 },
    { day: 'Sat', sales: 7800, orders: 82 },
    { day: 'Sun', sales: 7200, orders: 75 }
  ];

  const topItems = [
    { item: 'Grilled Chicken', orders: 156, revenue: 2964 },
    { item: 'Caesar Salad', orders: 142, revenue: 1276 },
    { item: 'Pasta Carbonara', orders: 128, revenue: 2304 },
    { item: 'Fresh Juice', orders: 198, revenue: 988 },
    { item: 'Chocolate Cake', orders: 95, revenue: 664 }
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2">Reports & Analytics</h1>
          <p className="text-muted">View detailed business reports and insights</p>
        </div>
        <div className="d-flex gap-2">
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
          >
            <option value="sales">Sales Report</option>
            <option value="inventory">Inventory Report</option>
            <option value="staff">Staff Performance</option>
          </select>
          <button className="btn btn-gradient d-flex align-items-center gap-2">
            <Download size={18} /> Export PDF
          </button>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #f3f4f6'
          }}>
            <p style={{ margin: '0 0 8px', color: '#6b7280', fontSize: '14px' }}>Customer Count</p>
            <h3 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>1,245</h3>
            <p style={{ margin: '4px 0 0', color: '#10b981', fontSize: '13px', fontWeight: '600' }}>+15.2%</p>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Weekly Sales Overview</h3>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="day" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
                <Legend />
                <Bar dataKey="sales" fill="#667eea" radius={[8, 8, 0, 0]} />
                <Bar dataKey="orders" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-lg-4">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6', height: '100%' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Top Selling Items</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {topItems.map((item, idx) => (
                <div key={idx} style={{ paddingBottom: '16px', borderBottom: '1px solid #f3f4f6' }}>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>{item.item}</h5>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: '#667eea' }}>${item.revenue}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>{item.orders} orders</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;