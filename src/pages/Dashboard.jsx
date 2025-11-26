import React from 'react';
import { DollarSign, ShoppingCart, Coffee, AlertCircle } from 'lucide-react';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard';

const Dashboard = () => {
  const stats = [
    { label: 'Total Sales Today', value: '$3,450', change: '+12%', icon: DollarSign, color: '#10b981', bg: '#d1fae5' },
    { label: 'Orders Today', value: '47', change: '+8%', icon: ShoppingCart, color: '#3b82f6', bg: '#dbeafe' },
    { label: 'Tables Occupied', value: '18/25', change: '72%', icon: Coffee, color: '#f59e0b', bg: '#fef3c7' },
    { label: 'Low Stock Items', value: '5', change: 'Alert', icon: AlertCircle, color: '#ef4444', bg: '#fee2e2' }
  ];

  const salesData = [
    { month: 'Jan', sales: 45000, orders: 320 },
    { month: 'Feb', sales: 52000, orders: 380 },
    { month: 'Mar', sales: 48000, orders: 340 },
    { month: 'Apr', sales: 61000, orders: 420 },
    { month: 'May', sales: 55000, orders: 390 },
    { month: 'Jun', sales: 67000, orders: 450 }
  ];

  const categoryData = [
    { name: 'Main Course', value: 45, color: '#3b82f6' },
    { name: 'Beverages', value: 25, color: '#10b981' },
    { name: 'Desserts', value: 15, color: '#f59e0b' },
    { name: 'Starters', value: 15, color: '#ef4444' }
  ];

  const recentOrders = [
    { id: '#ORD-001', table: 'T-05', items: '3 items', amount: '$45.50', status: 'Preparing' },
    { id: '#ORD-002', table: 'T-12', items: '2 items', amount: '$32.00', status: 'Served' },
    { id: '#ORD-003', table: 'T-08', items: '5 items', amount: '$78.25', status: 'Completed' }
  ];

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ margin: '0 0 8px', fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>Dashboard</h1>
        <p style={{ margin: 0, color: '#6b7280', fontSize: '15px' }}>Welcome back! Here's what's happening today.</p>
      </div>

      <div className="row g-4 mb-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="col-md-6 col-lg-3">
            <StatCard {...stat} />
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Sales Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
                <Legend />
                <Line type="monotone" dataKey="sales" stroke="#667eea" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-lg-6">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Category Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
        <h3 style={{ margin: '0 0 20px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Recent Orders</h3>
        <div className="table-responsive">
          <table className="table-custom">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Table</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: '500', color: '#1f2937' }}>{order.id}</td>
                  <td style={{ color: '#6b7280' }}>{order.table}</td>
                  <td style={{ color: '#6b7280' }}>{order.items}</td>
                  <td style={{ fontWeight: '600', color: '#1f2937' }}>{order.amount}</td>
                  <td>
                    <span className={`status-badge ${
                      order.status === 'Completed' ? 'status-available' : 
                      order.status === 'Served' ? 'status-reserved' : 'status-cleaning'
                    }`}>
                      {order.status}
                    </span>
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

export default Dashboard;