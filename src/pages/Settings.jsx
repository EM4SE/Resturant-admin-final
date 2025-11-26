import React, { useState } from 'react';
import { Save } from 'lucide-react';

const Settings = () => {
  const [settings, setSettings] = useState({
    restaurantName: 'Cafe the Vibe',
    address: '123 Main Street, City, State 12345',
    phone: '+1 234-567-8900',
    email: 'info@restromax.com',
    taxRate: '10',
    serviceCharge: '5',
    currency: 'USD',
    invoicePrefix: 'INV',
    openTime: '09:00',
    closeTime: '22:00'
  });

  const handleSave = () => {
    alert('Settings saved successfully!');
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2">Settings</h1>
          <p className="text-muted">Configure restaurant settings and preferences</p>
        </div>
        <button onClick={handleSave} className="btn btn-gradient d-flex align-items-center gap-2">
          <Save size={18} /> Save Changes
        </button>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
            <h3 style={{ margin: '0 0 24px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Restaurant Information</h3>
            
            <div className="mb-3">
              <label className="form-label">Restaurant Name</label>
              <input
                type="text"
                className="form-control"
                value={settings.restaurantName}
                onChange={(e) => setSettings({ ...settings, restaurantName: e.target.value })}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Address</label>
              <textarea
                className="form-control"
                rows="3"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Phone</label>
              <input
                type="tel"
                className="form-control"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6', marginBottom: '24px' }}>
            <h3 style={{ margin: '0 0 24px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Business Settings</h3>
            
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Tax Rate (%)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.taxRate}
                  onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Service Charge (%)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.serviceCharge}
                  onChange={(e) => setSettings({ ...settings, serviceCharge: e.target.value })}
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Currency</label>
                <select
                  className="form-select"
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="LKR">LKR (Rs)</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Invoice Prefix</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.invoicePrefix}
                  onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #f3f4f6' }}>
            <h3 style={{ margin: '0 0 24px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Business Hours</h3>
            
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Opening Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={settings.openTime}
                  onChange={(e) => setSettings({ ...settings, openTime: e.target.value })}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Closing Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={settings.closeTime}
                  onChange={(e) => setSettings({ ...settings, closeTime: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;