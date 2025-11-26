import React, { useState, useEffect, useRef } from 'react';
import { Thermometer, Droplets, Flame, AlertTriangle, Wifi, WifiOff, Zap, Gauge, Home, Lock, Unlock, Eye, EyeOff } from 'lucide-react';

const KitchenMonitoring = () => {
  const [sensorData, setSensorData] = useState({});
  const [kitchenInventory, setKitchenInventory] = useState({});
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [firebaseError, setFirebaseError] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const firebaseRef = useRef(null);

  // Sensor configurations based on your Firebase structure
  const sensorConfigs = {
    temperature: { name: 'Temperature', icon: '🌡️', unit: '°C', normalRange: [18, 28], warningThreshold: 30, dangerThreshold: 35 },
    humidity: { name: 'Humidity', icon: '💧', unit: '%', normalRange: [30, 60], warningThreshold: 70, dangerThreshold: 80 },
    gasLevel: { name: 'Gas Level', icon: '🔥', unit: 'status', normalRange: ['Normal'], warningThreshold: 'Medium', dangerThreshold: 'High' },
    flameDetected: { name: 'Flame Detection', icon: '🚨', unit: 'status', normalRange: [false], warningThreshold: false, dangerThreshold: true },
    waterFlowRate: { name: 'Water Flow Rate', icon: '🌊', unit: 'L/min', normalRange: [0, 5], warningThreshold: 8, dangerThreshold: 12 },
    waterUsage: { name: 'Water Usage', icon: '💦', unit: 'L', normalRange: [0, 300], warningThreshold: 400, dangerThreshold: 500 },
    voltage: { name: 'Voltage', icon: '⚡', unit: 'V', normalRange: [220, 240], warningThreshold: 210, dangerThreshold: 200 },
    electricUsage: { name: 'Electric Usage', icon: '🔌', unit: 'kWh', normalRange: [0, 10], warningThreshold: 15, dangerThreshold: 20 },
    motionDetected: { name: 'Motion Detection', icon: '👤', unit: 'status', normalRange: [false], warningThreshold: false, dangerThreshold: true },
    doorLocked: { name: 'Door Lock', icon: '🚪', unit: 'status', normalRange: [true], warningThreshold: false, dangerThreshold: false },
    rainDetected: { name: 'Rain Detection', icon: '🌧️', unit: 'status', normalRange: [false], warningThreshold: false, dangerThreshold: true },
    gasDetected: { name: 'Gas Detection', icon: '⚠️', unit: 'status', normalRange: [false], warningThreshold: false, dangerThreshold: true }
  };

  // Kitchen inventory items from your data
  const inventoryConfigs = {
    rice: { name: 'Rice', icon: '🍚', capacity: 20, unit: 'kg', lowThreshold: 5 },
    flour: { name: 'Wheat Flour', icon: '🌾', capacity: 5, unit: 'kg', lowThreshold: 1 },
    sugar: { name: 'Sugar', icon: '🍬', capacity: 5, unit: 'kg', lowThreshold: 1 },
    salt: { name: 'Salt', icon: '🧂', capacity: 2, unit: 'kg', lowThreshold: 0.5 },
    oil: { name: 'Cooking Oil', icon: '🛢️', capacity: 5, unit: 'L', lowThreshold: 1 },
    lentils: { name: 'Lentils', icon: '🫘', capacity: 5, unit: 'kg', lowThreshold: 1 }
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

  // Load sensor and kitchen data from Firebase
  const loadFirebaseData = () => {
    if (!firebaseRef.current) return false;

    try {
      const database = firebaseRef.current.database();
      
      // Load sensor data
      const sensorsRef = database.ref('sensors');
      const kitchenRef = database.ref('kitchen');

      const sensorsUnsubscribe = sensorsRef.on('value', 
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            setSensorData(data);
            checkAlerts(data);
          }
        },
        (error) => {
          console.error('Sensor data error:', error);
        }
      );

      // Load kitchen inventory data
      const kitchenUnsubscribe = kitchenRef.on('value', 
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            setKitchenInventory(data);
          }
        },
        (error) => {
          console.error('Kitchen data error:', error);
        }
      );

      setLoading(false);
      setConnectionStatus('connected');

      return () => {
        sensorsRef.off('value', sensorsUnsubscribe);
        kitchenRef.off('value', kitchenUnsubscribe);
      };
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

  // Check for alert conditions
  const checkAlerts = (data) => {
    const newAlerts = [];
    const now = new Date().toLocaleTimeString();

    // Check temperature
    if (data.temperature > 30) {
      newAlerts.push({
        type: data.temperature > 35 ? 'danger' : 'warning',
        message: `Temperature ${data.temperature > 35 ? 'CRITICAL' : 'High'}: ${data.temperature}°C`,
        timestamp: now,
        sensor: 'temperature'
      });
    }

    // Check gas level
    if (data.gasLevel === 'High') {
      newAlerts.push({
        type: 'danger',
        message: 'HIGH GAS LEVEL DETECTED!',
        timestamp: now,
        sensor: 'gasLevel'
      });
    }

    // Check flame detection
    if (data.flameDetected) {
      newAlerts.push({
        type: 'danger',
        message: 'FIRE DETECTED!',
        timestamp: now,
        sensor: 'flameDetected'
      });
    }

    // Check water flow rate
    if (data.waterFlowRate > 8) {
      newAlerts.push({
        type: data.waterFlowRate > 12 ? 'danger' : 'warning',
        message: `High water flow: ${data.waterFlowRate.toFixed(1)} L/min`,
        timestamp: now,
        sensor: 'waterFlowRate'
      });
    }

    // Check voltage
    if (data.voltage < 210) {
      newAlerts.push({
        type: data.voltage < 200 ? 'danger' : 'warning',
        message: `Low voltage: ${data.voltage.toFixed(1)}V`,
        timestamp: now,
        sensor: 'voltage'
      });
    }

    // Check door lock
    if (!data.doorLocked) {
      newAlerts.push({
        type: 'warning',
        message: 'Main door is unlocked',
        timestamp: now,
        sensor: 'doorLocked'
      });
    }

    // Check motion
    if (data.motionDetected) {
      newAlerts.push({
        type: 'info',
        message: 'Motion detected in the house',
        timestamp: now,
        sensor: 'motionDetected'
      });
    }

    setAlerts(prev => {
      // Keep only the latest 10 alerts
      const combined = [...newAlerts, ...prev];
      return combined.slice(0, 10);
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
          unsubscribe = loadFirebaseData();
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
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Utility functions
  const getSensorStatus = (sensorKey, value) => {
    const config = sensorConfigs[sensorKey];
    if (!config || value === undefined || value === null) return 'unknown';
    
    // Handle boolean values
    if (typeof value === 'boolean') {
      if (sensorKey === 'doorLocked') {
        return value ? 'good' : 'warning';
      }
      return value ? 'danger' : 'good';
    }
    
    // Handle string values
    if (typeof value === 'string') {
      if (value === config.dangerThreshold) return 'danger';
      if (value === config.warningThreshold) return 'warning';
      return 'good';
    }
    
    // Handle numeric values
    const numValue = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(numValue)) return 'unknown';
    
    if (numValue >= config.dangerThreshold || numValue <= (config.dangerThreshold < config.normalRange[0] ? config.dangerThreshold : -Infinity)) {
      return 'danger';
    }
    if (numValue >= config.warningThreshold || numValue <= (config.warningThreshold < config.normalRange[0] ? config.warningThreshold : -Infinity)) {
      return 'warning';
    }
    if (numValue >= config.normalRange[0] && numValue <= config.normalRange[1]) {
      return 'good';
    }
    return 'warning';
  };

  const getStatusColor = (status) => {
    const colors = {
      danger: '#ef4444',
      warning: '#f59e0b',
      good: '#10b981',
      info: '#3b82f6',
      unknown: '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusBgColor = (status) => {
    const colors = {
      danger: '#fee2e2',
      warning: '#fef3c7',
      good: '#d1fae5',
      info: '#dbeafe',
      unknown: '#f3f4f6'
    };
    return colors[status] || '#f3f4f6';
  };

  const getConnectionStatusText = () => {
    const statusMap = {
      checking: { text: 'Checking Firebase...', color: '#6b7280', icon: <Wifi size={16} /> },
      connecting: { text: 'Connecting to Firebase...', color: '#3b82f6', icon: <Wifi size={16} /> },
      connected: { text: 'Connected to Firebase', color: '#10b981', icon: <Wifi size={16} /> },
      error: { text: 'Connection Error', color: '#ef4444', icon: <WifiOff size={16} /> }
    };
    
    return statusMap[connectionStatus] || statusMap.error;
  };

  const dismissAlert = (index) => {
    setAlerts(prev => prev.filter((_, i) => i !== index));
  };

  const formatValue = (sensorKey, value) => {
    if (value === undefined || value === null) return 'N/A';
    
    if (typeof value === 'boolean') {
      if (sensorKey === 'doorLocked') return value ? 'Locked' : 'Unlocked';
      if (sensorKey === 'flameDetected') return value ? 'Fire!' : 'Normal';
      if (sensorKey === 'motionDetected') return value ? 'Motion' : 'No Motion';
      if (sensorKey === 'rainDetected') return value ? 'Raining' : 'No Rain';
      if (sensorKey === 'gasDetected') return value ? 'Gas!' : 'Normal';
      return value ? 'Yes' : 'No';
    }
    
    if (typeof value === 'string') return value;
    
    const numValue = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(numValue)) return 'N/A';
    
    return sensorKey === 'temperature' || sensorKey === 'waterFlowRate' || 
           sensorKey === 'electricUsage' ? numValue.toFixed(1) : Math.round(numValue).toString();
  };

  const getInventoryStatus = (itemKey) => {
    const item = kitchenInventory[itemKey];
    const config = inventoryConfigs[itemKey];
    
    if (!item || !config) return 'unknown';
    
    const currentWeight = item.currentWeight || 0;
    const percentage = (currentWeight / config.capacity) * 100;
    
    if (currentWeight <= config.lowThreshold) return 'critical';
    if (percentage <= 30) return 'low';
    if (percentage <= 60) return 'medium';
    return 'good';
  };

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

  const statusInfo = getConnectionStatusText();

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-2" style={{ fontSize: '32px', fontWeight: '700' }}>Kitchen Monitoring</h1>
          <p className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
            Real-time sensor monitoring and safety alerts
            <span style={{ color: statusInfo.color }} className="d-flex align-items-center gap-1">
              {statusInfo.icon}
              {statusInfo.text}
            </span>
          </p>
        </div>
      </div>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="row mb-4">
          <div className="col-12">
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
            }}>
              <h5 className="d-flex align-items-center gap-2 mb-3">
                <AlertTriangle size={20} color="#ef4444" />
                Safety Alerts ({alerts.length})
              </h5>
              <div className="alerts-list">
                {alerts.map((alert, index) => (
                  <div 
                    key={index} 
                    className={`alert alert-${alert.type} alert-dismissible fade show mb-2`}
                    style={{ borderRadius: '10px' }}
                  >
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{alert.message}</strong>
                        <div className="text-muted small mt-1">{alert.timestamp}</div>
                      </div>
                      <button 
                        type="button" 
                        className="btn-close" 
                        onClick={() => dismissAlert(index)}
                      ></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sensor Status Cards */}
      <div className="row g-4 mb-4">
        {Object.keys(sensorConfigs).map((sensorKey) => {
          const config = sensorConfigs[sensorKey];
          const value = sensorData[sensorKey];
          const status = getSensorStatus(sensorKey, value);
          const statusColor = getStatusColor(status);
          const statusBgColor = getStatusBgColor(status);
          const formattedValue = formatValue(sensorKey, value);

          return (
            <div key={sensorKey} className="col-md-6 col-lg-4">
              <div 
                style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  border: `3px solid ${statusColor}`,
                  transition: 'all 0.3s',
                  height: '100%'
                }}
              >
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div style={{ fontSize: '40px', lineHeight: 1 }}>
                    {config.icon}
                  </div>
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
                </div>

                <h3 style={{ 
                  margin: '0 0 4px', 
                  fontSize: '18px', 
                  fontWeight: '700', 
                  color: '#1f2937' 
                }}>
                  {config.name}
                </h3>

                <div className="text-center my-3">
                  <div style={{ 
                    fontSize: '32px', 
                    fontWeight: '700', 
                    color: statusColor,
                    lineHeight: 1,
                    marginBottom: '8px'
                  }}>
                    {formattedValue}
                  </div>
                  <div style={{ 
                    fontSize: '14px', 
                    color: '#6b7280',
                    fontWeight: '500'
                  }}>
                    {config.unit}
                  </div>
                </div>

                {/* Status indicator for numeric values */}
                {typeof value === 'number' && config.normalRange && (
                  <div style={{
                    background: '#f3f4f6',
                    borderRadius: '8px',
                    height: '6px',
                    marginBottom: '8px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      background: statusColor,
                      height: '100%',
                      width: `${Math.min((value / (config.dangerThreshold || config.warningThreshold * 1.5)) * 100, 100)}%`,
                      transition: 'width 0.5s ease',
                      borderRadius: '8px'
                    }} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kitchen Inventory Overview */}
      <div className="row">
        <div className="col-12">
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
          }}>
            <h5 className="mb-3">Kitchen Inventory Status</h5>
            <div className="row g-3">
              {Object.keys(inventoryConfigs).map((itemKey) => {
                const config = inventoryConfigs[itemKey];
                const item = kitchenInventory[itemKey];
                const status = getInventoryStatus(itemKey);
                const statusColor = getStatusColor(status);
                
                if (!item) return null;

                const currentWeight = item.currentWeight || 0;
                const percentage = Math.min((currentWeight / config.capacity) * 100, 100);

                return (
                  <div key={itemKey} className="col-md-6 col-lg-4">
                    <div style={{
                      background: '#f8f9fa',
                      borderRadius: '12px',
                      padding: '16px',
                      border: `2px solid ${statusColor}33`
                    }}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <div style={{ fontSize: '24px' }}>
                          {config.icon}
                        </div>
                        <span style={{
                          color: statusColor,
                          fontSize: '12px',
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          {status}
                        </span>
                      </div>
                      <h6 style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: '600' }}>
                        {config.name}
                      </h6>
                      <div style={{
                        background: '#e5e7eb',
                        borderRadius: '8px',
                        height: '8px',
                        marginBottom: '8px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          background: statusColor,
                          height: '100%',
                          width: `${percentage}%`,
                          transition: 'width 0.5s ease',
                          borderRadius: '8px'
                        }} />
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <span style={{ fontSize: '12px', color: '#6b7280' }}>
                          {currentWeight.toFixed(1)} {config.unit}
                        </span>
                        <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KitchenMonitoring;