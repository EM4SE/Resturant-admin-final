import React, { useState, useEffect, useRef } from 'react';
import { Weight, Scale, Download, AlertCircle, Wifi, WifiOff, Plus } from 'lucide-react';

const Inventory = () => {
  const [kitchenData, setKitchenData] = useState({});
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [firebaseError, setFirebaseError] = useState(null);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    icon: '📦',
    capacity: 1,
    unit: 'kg',
    lowThreshold: 0.2
  });
  const firebaseRef = useRef(null);

  // Default item configurations
  const itemConfigs = {
    rice: { name: 'Rice', icon: '🍚', capacity: 5, unit: 'kg', lowThreshold: 1 },
    flour: { name: 'Wheat Flour', icon: '🌾', capacity: 2, unit: 'kg', lowThreshold: 0.5 },
    sugar: { name: 'Sugar', icon: '🍬', capacity: 2, unit: 'kg', lowThreshold: 0.5 },
    salt: { name: 'Salt', icon: '🧂', capacity: 1, unit: 'kg', lowThreshold: 0.2 },
    oil: { name: 'Cooking Oil', icon: '🛢️', capacity: 2, unit: 'L', lowThreshold: 0.5 },
    lentils: { name: 'Lentils', icon: '🫘', capacity: 2, unit: 'kg', lowThreshold: 0.5 }
  };

  // Initialize Firebase
  const initializeFirebase = () => {
    try {
      const firebaseConfig = {
        databaseURL: "https://iot-2nd-default-rtdb.asia-southeast1.firebasedatabase.app"
      };

      if (typeof firebase !== 'undefined') {
        if (!firebase.apps.length) {
          firebase.initializeApp(firebaseConfig);
        }
        firebaseRef.current = firebase;
        return true;
      }
      return false;
    } catch (error) {
      setFirebaseError(`Firebase init error: ${error.message}`);
      return false;
    }
  };

  // Load kitchen data from Firebase
  const loadKitchenData = () => {
    if (!firebaseRef.current) return false;

    try {
      const database = firebaseRef.current.database();
      const kitchenRef = database.ref('kitchen');

      const unsubscribe = kitchenRef.on('value', 
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            setKitchenData(data);
            setLoading(false);
            setConnectionStatus('connected');
          } else {
            setKitchenData({});
            setLoading(false);
            setConnectionStatus('connected-no-data');
          }
        },
        (error) => {
          setFirebaseError(`Database error: ${error.message}`);
          setLoading(false);
          setConnectionStatus('error');
        }
      );

      return unsubscribe;
    } catch (error) {
      setFirebaseError(`Listener error: ${error.message}`);
      setLoading(false);
      setConnectionStatus('error');
      return null;
    }
  };

  // Load Firebase scripts
  const loadFirebaseScripts = () => {
    return new Promise((resolve, reject) => {
      if (typeof firebase !== 'undefined') {
        resolve(true);
        return;
      }

      const script1 = document.createElement('script');
      script1.src = 'https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js';
      script1.async = true;

      script1.onload = () => {
        const script2 = document.createElement('script');
        script2.src = 'https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js';
        script2.async = true;
        
        script2.onload = () => resolve(true);
        script2.onerror = () => reject(new Error('Failed to load Firebase Database'));
        document.head.appendChild(script2);
      };

      script1.onerror = () => reject(new Error('Failed to load Firebase App'));
      document.head.appendChild(script1);
    });
  };

  useEffect(() => {
    let unsubscribe = null;
    let isMounted = true;

    const setupFirebase = async () => {
      try {
        setConnectionStatus('checking');
        await loadFirebaseScripts();
        
        if (!isMounted) return;

        if (initializeFirebase()) {
          setConnectionStatus('connecting');
          unsubscribe = loadKitchenData();
        } else {
          setConnectionStatus('error');
          setFirebaseError('Failed to initialize Firebase');
        }
      } catch (error) {
        if (isMounted) {
          setConnectionStatus('error');
          setFirebaseError(error.message);
          setLoading(false);
        }
      }
    };

    const timeoutId = setTimeout(() => {
      if (loading && isMounted) {
        setConnectionStatus('error');
        setFirebaseError('Connection timeout');
        setLoading(false);
      }
    }, 10000);

    setupFirebase();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      if (unsubscribe && firebaseRef.current && firebaseRef.current.database) {
        try {
          firebaseRef.current.database().ref('kitchen').off('value', unsubscribe);
        } catch (error) {}
      }
    };
  }, []);

  // Add new item to Firebase
  const addNewItem = () => {
    if (!newItem.name.trim()) {
      alert('Please enter item name');
      return;
    }

    if (connectionStatus !== 'connected' || !firebaseRef.current) {
      // Simulate adding item
      const itemKey = newItem.name.toLowerCase().replace(/\s+/g, '_');
      const simulatedData = {
        ...kitchenData,
        [itemKey]: {
          currentWeight: 0,
          lastRefill: new Date().toLocaleDateString(),
          lastCalibration: Date.now(),
          calibrating: false
        }
      };
      setKitchenData(simulatedData);
      
      // Add to itemConfigs
      itemConfigs[itemKey] = {
        name: newItem.name,
        icon: newItem.icon,
        capacity: newItem.capacity,
        unit: newItem.unit,
        lowThreshold: newItem.lowThreshold
      };
      
      alert('Item added successfully! (Simulated)');
    } else {
      // Real Firebase operation
      const database = firebaseRef.current.database();
      const itemKey = newItem.name.toLowerCase().replace(/\s+/g, '_');
      
      database.ref(`kitchen/${itemKey}`).set({
        currentWeight: 0,
        lastRefill: new Date().toLocaleDateString(),
        lastCalibration: Date.now(),
        calibrating: false
      });

      // Add to itemConfigs
      itemConfigs[itemKey] = {
        name: newItem.name,
        icon: newItem.icon,
        capacity: newItem.capacity,
        unit: newItem.unit,
        lowThreshold: newItem.lowThreshold
      };

      alert('Item added successfully to Firebase!');
    }

    setShowAddItemModal(false);
    setNewItem({
      name: '',
      icon: '📦',
      capacity: 1,
      unit: 'kg',
      lowThreshold: 0.2
    });
  };

  // Remove item from Firebase
  const removeItem = (itemKey) => {
    if (!confirm(`Are you sure you want to remove ${itemConfigs[itemKey]?.name}?`)) {
      return;
    }

    if (connectionStatus !== 'connected' || !firebaseRef.current) {
      // Simulate removal
      const updatedData = { ...kitchenData };
      delete updatedData[itemKey];
      setKitchenData(updatedData);
      delete itemConfigs[itemKey];
      alert('Item removed successfully! (Simulated)');
    } else {
      // Real Firebase operation
      const database = firebaseRef.current.database();
      database.ref(`kitchen/${itemKey}`).remove()
        .then(() => {
          delete itemConfigs[itemKey];
          alert('Item removed successfully from Firebase!');
        })
        .catch(error => {
          alert('Error removing item: ' + error.message);
        });
    }
  };

  // Simulate data for testing
  const simulateData = () => {
    const simulatedData = {
      rice: { currentWeight: 2.5, lastRefill: new Date().toLocaleDateString(), lastCalibration: Date.now() - 86400000, calibrating: false },
      flour: { currentWeight: 0.8, lastRefill: new Date(Date.now() - 86400000 * 2).toLocaleDateString(), lastCalibration: Date.now() - 172800000, calibrating: false },
      sugar: { currentWeight: 1.2, lastRefill: new Date().toLocaleDateString(), lastCalibration: Date.now() - 259200000, calibrating: false },
      salt: { currentWeight: 0.3, lastRefill: new Date(Date.now() - 86400000 * 5).toLocaleDateString(), lastCalibration: Date.now() - 345600000, calibrating: false },
      oil: { currentWeight: 1.1, lastRefill: new Date(Date.now() - 86400000 * 3).toLocaleDateString(), lastCalibration: Date.now() - 432000000, calibrating: false },
      lentils: { currentWeight: 0.4, lastRefill: new Date(Date.now() - 86400000 * 7).toLocaleDateString(), lastCalibration: Date.now() - 518400000, calibrating: false }
    };
    
    setKitchenData(simulatedData);
    setLoading(false);
    setConnectionStatus('simulated');
    setFirebaseError(null);
  };

  // Utility functions
  const getStockStatus = (currentWeight, capacity, lowThreshold) => {
    const percentage = (currentWeight / capacity) * 100;
    if (currentWeight <= lowThreshold) return 'critical';
    if (percentage <= 30) return 'low';
    if (percentage <= 60) return 'medium';
    return 'good';
  };

  const getStatusColor = (status) => {
    const colors = {
      critical: '#ef4444',
      low: '#f59e0b',
      medium: '#3b82f6',
      good: '#10b981'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusBgColor = (status) => {
    const colors = {
      critical: '#fee2e2',
      low: '#fef3c7',
      medium: '#dbeafe',
      good: '#d1fae5'
    };
    return colors[status] || '#f3f4f6';
  };

  const getConnectionStatusText = () => {
    const statusMap = {
      checking: { text: 'Checking Firebase...', color: '#6b7280', icon: <Wifi size={16} /> },
      connecting: { text: 'Connecting to Firebase...', color: '#3b82f6', icon: <Wifi size={16} /> },
      connected: { text: 'Connected to Firebase', color: '#10b981', icon: <Wifi size={16} /> },
      'connected-no-data': { text: 'Connected (No Data)', color: '#f59e0b', icon: <Wifi size={16} /> },
      error: { text: 'Connection Error', color: '#ef4444', icon: <WifiOff size={16} /> },
      simulated: { text: 'Using Simulated Data', color: '#8b5cf6', icon: <AlertCircle size={16} /> }
    };
    
    return statusMap[connectionStatus] || statusMap.error;
  };

  const calibrateSensor = (itemKey) => {
    if (connectionStatus !== 'connected' || !firebaseRef.current) {
      const updatedData = { ...kitchenData };
      if (updatedData[itemKey]) {
        updatedData[itemKey] = { ...updatedData[itemKey], calibrating: true };
        setKitchenData(updatedData);
        
        setTimeout(() => {
          const finalData = { ...kitchenData };
          if (finalData[itemKey]) {
            finalData[itemKey] = { ...finalData[itemKey], calibrating: false, lastCalibration: Date.now() };
            setKitchenData(finalData);
          }
        }, 2000);
      }
      return;
    }
    
    const database = firebaseRef.current.database();
    database.ref(`kitchen/${itemKey}/calibrating`).set(true);
    
    setTimeout(() => {
      database.ref(`kitchen/${itemKey}`).update({
        calibrating: false,
        lastCalibration: Date.now()
      });
    }, 3000);
  };

  const calibrateAllSensors = () => {
    if (connectionStatus !== 'connected' || !firebaseRef.current) {
      const updatedData = { ...kitchenData };
      Object.keys(itemConfigs).forEach(key => {
        if (updatedData[key]) {
          updatedData[key] = { ...updatedData[key], calibrating: true };
        }
      });
      setKitchenData(updatedData);
      
      setTimeout(() => {
        const finalData = { ...kitchenData };
        Object.keys(itemConfigs).forEach(key => {
          if (finalData[key]) {
            finalData[key] = { ...finalData[key], calibrating: false, lastCalibration: Date.now() };
          }
        });
        setKitchenData(finalData);
        alert('All sensors calibrated successfully! (Simulated)');
      }, 3000);
      return;
    }
    
    const database = firebaseRef.current.database();
    Object.keys(itemConfigs).forEach(key => {
      database.ref(`kitchen/${key}/calibrating`).set(true);
    });

    setTimeout(() => {
      Object.keys(itemConfigs).forEach(key => {
        database.ref(`kitchen/${key}`).update({
          calibrating: false,
          lastCalibration: Date.now()
        });
      });
      alert('All sensors calibrated successfully!');
    }, 3000);
  };

  const exportInventoryData = () => {
    const data = Object.keys(itemConfigs).map(key => {
      const config = itemConfigs[key];
      const sensorData = kitchenData[key] || { currentWeight: 0 };
      return {
        Item: config.name,
        CurrentWeight: `${sensorData.currentWeight} ${config.unit}`,
        Capacity: `${config.capacity} ${config.unit}`,
        Status: getStockStatus(sensorData.currentWeight || 0, config.capacity, config.lowThreshold),
        LastRefill: sensorData.lastRefill || 'N/A'
      };
    });

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kitchen-inventory-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Available icons for new items
  const availableIcons = ['📦', '🍚', '🌾', '🍬', '🧂', '🛢️', '🫘', '🥛', '☕', '🍵', '🥤', '🍎', '🍌', '🥕', '🥔', '🍅'];

  if (loading) {
    const statusInfo = getConnectionStatusText();
    return (
      <div className="d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div style={{
          width: '60px',
          height: '60px',
          border: '4px solid #f3f4f6',
          borderTop: `4px solid ${statusInfo.color}`,
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <p style={{ marginTop: '20px', color: statusInfo.color }} className="d-flex align-items-center gap-2">
          {statusInfo.icon}
          {statusInfo.text}
        </p>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  const hasData = Object.keys(kitchenData).length > 0;
  const statusInfo = getConnectionStatusText();

  if (!hasData && connectionStatus === 'connected-no-data') {
    return (
      <div className="alert alert-warning m-4">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h4>No Kitchen Data Found</h4>
            <p>Firebase is connected but no data found at path: <code>/kitchen</code></p>
            <p>Please ensure your IoT devices are sending data to Firebase.</p>
          </div>
          <button onClick={simulateData} className="btn btn-primary">
            Use Simulated Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Add Item Modal */}
      {showAddItemModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Item</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowAddItemModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Item Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newItem.name}
                    onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                    placeholder="Enter item name"
                  />
                </div>
                
                <div className="mb-3">
                  <label className="form-label">Icon</label>
                  <div className="d-flex flex-wrap gap-2">
                    {availableIcons.map(icon => (
                      <button
                        key={icon}
                        type="button"
                        className={`btn ${newItem.icon === icon ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setNewItem({...newItem, icon})}
                        style={{ fontSize: '20px', width: '50px', height: '50px' }}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Capacity</label>
                      <input
                        type="number"
                        className="form-control"
                        value={newItem.capacity}
                        onChange={(e) => setNewItem({...newItem, capacity: parseFloat(e.target.value) || 0})}
                        min="0.1"
                        step="0.1"
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Unit</label>
                      <select
                        className="form-select"
                        value={newItem.unit}
                        onChange={(e) => setNewItem({...newItem, unit: e.target.value})}
                      >
                        <option value="kg">kg</option>
                        <option value="L">L</option>
                        <option value="g">g</option>
                        <option value="ml">ml</option>
                        <option value="pieces">pieces</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Low Stock Threshold</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newItem.lowThreshold}
                    onChange={(e) => setNewItem({...newItem, lowThreshold: parseFloat(e.target.value) || 0})}
                    min="0.1"
                    step="0.1"
                  />
                  <div className="form-text">Alert when item reaches this level</div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowAddItemModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={addNewItem}
                >
                  Add Item
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2" style={{ fontSize: '32px', fontWeight: '700' }}>Kitchen Inventory Management</h1>
          <p className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
            Real-time weight monitoring with smart sensors
            <span style={{ color: statusInfo.color }} className="d-flex align-items-center gap-1">
              {statusInfo.icon}
              {statusInfo.text}
            </span>
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button 
            onClick={() => setShowAddItemModal(true)}
            className="btn btn-success d-flex align-items-center gap-2"
            style={{
              padding: '16px 24px',
              fontSize: '15px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600'
            }}
          >
            <Plus size={20} /> Add Item
          </button>
          {connectionStatus !== 'connected' && (
            <button 
              onClick={simulateData}
              className="btn btn-outline-warning d-flex align-items-center gap-2"
              style={{
                padding: '16px 24px',
                fontSize: '15px',
                minHeight: '56px',
                borderRadius: '12px',
                fontWeight: '600'
              }}
            >
              <AlertCircle size={20} /> Simulate Data
            </button>
          )}
          <button 
            onClick={calibrateAllSensors}
            className="btn btn-outline-primary d-flex align-items-center gap-2"
            style={{
              padding: '16px 24px',
              fontSize: '15px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600'
            }}
          >
            <Scale size={20} /> Calibrate All
          </button>
          <button 
            onClick={exportInventoryData}
            className="btn d-flex align-items-center gap-2"
            style={{
              padding: '16px 24px',
              fontSize: '15px',
              minHeight: '56px',
              borderRadius: '12px',
              fontWeight: '600',
              background: '#3b82f6',
              border: 'none',
              color: 'white'
            }}
          >
            <Download size={20} /> Export
          </button>
        </div>
      </div>

      {/* Smart Weight Sensors Overview */}
      <div className="row g-4 mb-4">
        {Object.keys(itemConfigs).map((key) => {
          const config = itemConfigs[key];
          const data = kitchenData[key];
          
          if (!data) return null;
          
          const currentWeight = typeof data.currentWeight === 'number' ? data.currentWeight : parseFloat(data.currentWeight) || 0;
          const percentage = (currentWeight / config.capacity) * 100;
          const status = getStockStatus(currentWeight, config.capacity, config.lowThreshold);
          const statusColor = getStatusColor(status);
          const statusBgColor = getStatusBgColor(status);

          return (
            <div key={key} className="col-md-6 col-lg-4">
              <div 
                style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  border: `3px solid ${statusColor}`,
                  transition: 'all 0.3s',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {data.calibrating && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '4px',
                    background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)',
                    animation: 'shimmer 1.5s infinite'
                  }} />
                )}

                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div style={{ fontSize: '40px', lineHeight: 1 }}>
                    {config.icon}
                  </div>
                  <div className="d-flex gap-1">
                    <span style={{
                      background: statusBgColor,
                      color: statusColor,
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {status}
                    </span>
                    <button
                      onClick={() => removeItem(key)}
                      className="btn btn-sm btn-outline-danger"
                      style={{ padding: '2px 6px', fontSize: '12px' }}
                      title="Remove Item"
                    >
                      ×
                    </button>
                  </div>
                </div>

                <h3 style={{ 
                  margin: '0 0 4px', 
                  fontSize: '20px', 
                  fontWeight: '700', 
                  color: '#1f2937' 
                }}>
                  {config.name}
                </h3>
                <p style={{ 
                  margin: '0 0 16px', 
                  color: '#6b7280', 
                  fontSize: '13px' 
                }}>
                  Capacity: {config.capacity} {config.unit}
                </p>

                <div style={{
                  background: '#f3f4f6',
                  borderRadius: '12px',
                  height: '12px',
                  marginBottom: '12px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    background: `linear-gradient(90deg, ${statusColor}, ${statusColor}dd)`,
                    height: '100%',
                    width: `${Math.min(percentage, 100)}%`,
                    transition: 'width 0.5s ease',
                    borderRadius: '12px'
                  }} />
                </div>

                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <div style={{ 
                      fontSize: '28px', 
                      fontWeight: '700', 
                      color: statusColor,
                      lineHeight: 1
                    }}>
                      {currentWeight.toFixed(2)}
                    </div>
                    <div style={{ 
                      fontSize: '13px', 
                      color: '#6b7280',
                      fontWeight: '500'
                    }}>
                      {config.unit} remaining
                    </div>
                  </div>
                  <div className="text-end">
                    <div style={{ 
                      fontSize: '20px', 
                      fontWeight: '700', 
                      color: '#6b7280' 
                    }}>
                      {percentage.toFixed(0)}%
                    </div>
                    <div style={{ 
                      fontSize: '12px', 
                      color: '#9ca3af' 
                    }}>
                      filled
                    </div>
                  </div>
                </div>

                <div style={{
                  background: '#f9fafb',
                  padding: '12px',
                  borderRadius: '10px',
                  marginBottom: '12px'
                }}>
                  <div className="d-flex justify-content-between mb-1">
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>Last Refill:</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#1f2937' }}>
                      {data.lastRefill || 'N/A'}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>Last Calibration:</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#1f2937' }}>
                      {data.lastCalibration ? new Date(data.lastCalibration).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => calibrateSensor(key)}
                  disabled={data.calibrating}
                  className="btn w-100"
                  style={{ 
                    background: data.calibrating ? '#e5e7eb' : '#dbeafe',
                    color: data.calibrating ? '#9ca3af' : '#1e40af',
                    border: 'none',
                    padding: '12px',
                    minHeight: '48px',
                    borderRadius: '10px',
                    fontWeight: '600',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: data.calibrating ? 'not-allowed' : 'pointer'
                  }}
                >
                  <Weight size={16} /> 
                  {data.calibrating ? 'Calibrating...' : 'Calibrate Sensor'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
};

export default Inventory;