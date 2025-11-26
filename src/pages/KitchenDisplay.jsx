import React, { useState, useEffect, useCallback } from 'react';
import { Clock, CheckCircle, AlertCircle, Utensils, RefreshCw, ChefHat } from 'lucide-react';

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

const KitchenDisplay = () => {
  const [selectedKitchen, setSelectedKitchen] = useState(null);
  const [kitchens, setKitchens] = useState([]);
  const [ordersData, setOrdersData] = useState({}); // Combined orders and items data
  const [itemsCache, setItemsCache] = useState({}); // Cache for item details
  const [loading, setLoading] = useState(false);
  const [kitchensLoading, setKitchensLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch kitchens on component mount
  useEffect(() => {
    fetchKitchens();
  }, []);

  // Fetch order items when kitchen changes
  useEffect(() => {
    if (selectedKitchen) {
      fetchAllData();
      // Set up auto-refresh every 30 seconds
      const interval = setInterval(fetchAllData, 30000);
      return () => clearInterval(interval);
    }
  }, [selectedKitchen]);

  // Fetch Kitchens
  const fetchKitchens = async () => {
    setKitchensLoading(true);
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/kitchens`);
      const data = await response.json();
      
      if (response.ok) {
        setKitchens(data.kitchens || []);
        if (data.kitchens && data.kitchens.length > 0) {
          setSelectedKitchen(data.kitchens[0]);
        }
      } else {
        setError(data.message || 'Failed to fetch kitchens');
      }
    } catch (err) {
      setError('Error fetching kitchens: ' + err.message);
    } finally {
      setKitchensLoading(false);
    }
  };

  // Optimized: Fetch all data in parallel
  const fetchAllData = useCallback(async () => {
    if (!selectedKitchen) return;

    setLoading(true);
    setError('');
    try {
      // Fetch order items and orders in parallel
      const [orderItemsResponse, allItemsResponse] = await Promise.all([
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/order-items`),
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items`) // Get all items at once
      ]);

      if (!orderItemsResponse.ok || !allItemsResponse.ok) {
        throw new Error('Failed to fetch data');
      }

      const orderItemsData = await orderItemsResponse.json();
      const allItemsData = await allItemsResponse.json();

      // Build items cache from all items
      const newItemsCache = {};
      if (allItemsData.items) {
        allItemsData.items.forEach(item => {
          newItemsCache[item.id] = item;
        });
        setItemsCache(newItemsCache);
      }

      // Filter order items for selected kitchen and active status
      const filteredItems = (orderItemsData.order_items || []).filter(item => 
        item.kitchen_id === selectedKitchen?.id && 
        !['served', 'cancelled', 'ready'].includes(item.status)
      );

      // Get unique order IDs
      const uniqueOrderIds = [...new Set(filteredItems.map(item => item.order_id))];

      // Fetch all order details in parallel
      const orderPromises = uniqueOrderIds.map(orderId =>
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/orders/${orderId}`)
          .then(response => response.ok ? response.json() : null)
          .catch(() => null)
      );

      const orderResults = await Promise.all(orderPromises);

      // Build orders data
      const newOrdersData = {};
      orderResults.forEach((result, index) => {
        if (result && result.order) {
          const orderId = uniqueOrderIds[index];
          newOrdersData[orderId] = {
            orderInfo: result.order,
            items: filteredItems.filter(item => item.order_id === orderId)
          };
        }
      });

      setOrdersData(newOrdersData);

    } catch (err) {
      setError('Error fetching data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedKitchen]);

  // Update Order Item Status
  const handleStartPreparing = async (orderItem) => {
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(
        `${API_BASE_URL}/api/orders/${orderItem.order_id}/items/${orderItem.id}/status`,
        {
          method: 'POST',
          body: JSON.stringify({
            status: 'preparing'
          })
        }
      );

      if (response.ok) {
        // Optimistic update - remove from local state immediately
        setOrdersData(prev => {
          const newData = { ...prev };
          if (newData[orderItem.order_id]) {
            newData[orderItem.order_id].items = newData[orderItem.order_id].items
              .filter(item => item.id !== orderItem.id);
            
            // Remove order if no items left
            if (newData[orderItem.order_id].items.length === 0) {
              delete newData[orderItem.order_id];
            }
          }
          return newData;
        });
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to start preparing');
        // Refresh data on error
        fetchAllData();
      }
    } catch (err) {
      setError('Error updating status: ' + err.message);
      fetchAllData();
    }
  };

  // Mark as Ready
  const handleMarkDone = async (orderItem) => {
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(
        `${API_BASE_URL}/api/orders/${orderItem.order_id}/items/${orderItem.id}/status`,
        {
          method: 'POST',
          body: JSON.stringify({
            status: 'ready'
          })
        }
      );

      if (response.ok) {
        // Optimistic update - remove from local state immediately
        setOrdersData(prev => {
          const newData = { ...prev };
          if (newData[orderItem.order_id]) {
            newData[orderItem.order_id].items = newData[orderItem.order_id].items
              .filter(item => item.id !== orderItem.id);
            
            // Remove order if no items left
            if (newData[orderItem.order_id].items.length === 0) {
              delete newData[orderItem.order_id];
            }
          }
          return newData;
        });

        // Reduce stock in background (don't wait for it)
        reduceStock(orderItem).catch(console.warn);
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to mark as ready');
        fetchAllData();
      }
    } catch (err) {
      setError('Error marking item as done: ' + err.message);
      fetchAllData();
    }
  };

  // Reduce Stock - Fire and forget
  const reduceStock = async (orderItem) => {
    try {
      await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/reduce-stock`, {
        method: 'POST',
        body: JSON.stringify({
          order_item_id: orderItem.id,
          item_id: orderItem.item_id,
          quantity: orderItem.quantity
        })
      });
    } catch (err) {
      console.warn('Stock reduction failed:', err);
    }
  };

  // Helper functions
  const getStatusColor = (status) => {
    switch (status) {
      case 'preparing': return '#f59e0b';
      case 'ready': return '#10b981';
      case 'pending': return '#6b7280';
      case 'served': return '#3b82f6';
      case 'cancelled': return '#ef4444';
      default: return '#e5e7eb';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'preparing': return 'Preparing';
      case 'ready': return 'Ready to Serve';
      case 'pending': return 'Queued';
      case 'served': return 'Served';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const getTimeElapsed = (createdAt) => {
    if (!createdAt) return 'Unknown';
    try {
      const created = new Date(createdAt);
      const now = new Date();
      const diffMs = now - created;
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 1) return 'Just now';
      if (diffMins === 1) return '1 min ago';
      return `${diffMins} mins ago`;
    } catch (e) {
      return 'Unknown';
    }
  };

  // Get item details from cache
  const getItemDetails = (orderItem) => {
    const item = itemsCache[orderItem.item_id];
    if (!item) {
      return {
        name: `Item #${orderItem.item_id}`,
        description: null,
        price: orderItem.price || null
      };
    }
    
    return {
      name: item.name,
      description: item.description,
      price: orderItem.price || item.price_dine_in || item.price_takeaway || item.price_delivery
    };
  };

  // Sort orders by creation time (oldest first)
  const sortedOrderKeys = Object.keys(ordersData).sort((a, b) => {
    const timeA = new Date(ordersData[a].orderInfo?.created_at || 0);
    const timeB = new Date(ordersData[b].orderInfo?.created_at || 0);
    return timeA - timeB;
  });

  // Loading state for kitchens
  if (kitchensLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading kitchens...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <AlertCircle size={24} className="me-3" />
          <div>
            <h5 className="alert-heading mb-2">Error</h5>
            <p className="mb-0">{error}</p>
            <button 
              onClick={fetchKitchens}
              className="btn btn-outline-danger btn-sm mt-2"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // No kitchens state
  if (kitchens.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="text-center">
          <ChefHat size={48} color="#6b7280" className="mb-3" />
          <h3>No Kitchens Found</h3>
          <p className="text-muted">Please set up kitchens in the system first.</p>
          <button onClick={fetchKitchens} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Header Section */}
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
            Kitchen Display System
          </h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Real-time order queue for kitchen staff</p>
        </div>
        
        <div className="d-flex align-items-center gap-3">
          {/* Status Indicators */}
          <div className="d-flex align-items-center gap-2">
            <div style={{ width: '12px', height: '12px', backgroundColor: '#6b7280', borderRadius: '50%' }}></div>
            <small>Queued</small>
          </div>
          <div className="d-flex align-items-center gap-2">
            <div style={{ width: '12px', height: '12px', backgroundColor: '#f59e0b', borderRadius: '50%' }}></div>
            <small>Preparing</small>
          </div>
          
          {/* Refresh Button */}
          <button 
            onClick={fetchAllData}
            disabled={loading}
            style={{
              padding: '8px 12px',
              background: '#e5e7eb',
              color: '#374151',
              border: 'none',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            title="Refresh orders"
          >
            <RefreshCw size={16} className={loading ? 'spinner-border spinner-border-sm' : ''} />
            <span>Refresh</span>
          </button>

          {/* Kitchen Selector */}
          <select
            value={selectedKitchen?.id || ''}
            onChange={(e) => {
              const kitchen = kitchens.find(k => k.id == e.target.value);
              setSelectedKitchen(kitchen);
            }}
            style={{
              padding: '8px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '14px',
              background: 'white'
            }}
          >
            {kitchens.map(kitchen => (
              <option key={kitchen.id} value={kitchen.id}>
                {kitchen.name} {kitchen.location ? `(${kitchen.location})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error Display */}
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

      {/* Main Content */}
      {!selectedKitchen ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          Please select a kitchen
        </div>
      ) : loading && sortedOrderKeys.length === 0 ? (
        <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading orders...</span>
          </div>
        </div>
      ) : sortedOrderKeys.length === 0 ? (
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '48px',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          border: '1px solid #f3f4f6'
        }}>
          <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
            All Caught Up!
          </h3>
          <p style={{ margin: 0, color: '#6b7280' }}>
            No pending orders in {selectedKitchen.name}
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {sortedOrderKeys.map(orderId => {
            const { orderInfo, items } = ordersData[orderId];
            return (
              <div key={orderId} className="col-12">
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '24px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  border: '1px solid #f3f4f6'
                }}>
                  {/* Order Header */}
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <div>
                      <h4 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#1f2937' }}>
                        Order #{orderId}
                      </h4>
                      <div style={{ margin: '4px 0 0', color: '#6b7280', fontSize: '14px' }}>
                        <span>Table: {orderInfo?.table?.name || 'Takeaway'}</span>
                        <span className="mx-2">•</span>
                        <span>Type: {orderInfo?.order_type || 'Dine-in'}</span>
                        {orderInfo?.customer_name && (
                          <>
                            <span className="mx-2">•</span>
                            <span>Customer: {orderInfo.customer_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2 text-muted">
                      <Clock size={16} />
                      <span style={{ fontSize: '14px' }}>{getTimeElapsed(orderInfo?.created_at)}</span>
                    </div>
                  </div>

                  {/* Order Notes */}
                  {orderInfo?.notes && (
                    <div style={{
                      background: '#fef3cd',
                      border: '1px solid #fde68a',
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '16px'
                    }}>
                      <div className="d-flex align-items-center gap-2">
                        <AlertCircle size={16} color="#d97706" />
                        <strong style={{ color: '#92400e', fontSize: '14px' }}>Order Notes:</strong>
                      </div>
                      <p style={{ margin: '4px 0 0', color: '#92400e', fontSize: '14px' }}>
                        {orderInfo.notes}
                      </p>
                    </div>
                  )}

                  {/* Order Items */}
                  <div className="row g-3">
                    {items.map((orderItem) => {
                      const itemDetails = getItemDetails(orderItem);
                      return (
                        <div key={orderItem.id} className="col-md-6 col-lg-4">
                          <div style={{
                            background: '#f8f9fa',
                            borderRadius: '8px',
                            padding: '16px',
                            border: `2px solid ${getStatusColor(orderItem.status)}`,
                            height: '100%'
                          }}>
                            <div className="d-flex justify-content-between align-items-start mb-2">
                              <div style={{ flex: 1 }}>
                                <h5 style={{ 
                                  margin: '0 0 4px', 
                                  fontSize: '16px', 
                                  fontWeight: '600', 
                                  color: '#1f2937',
                                  lineHeight: '1.3'
                                }}>
                                  {itemDetails.name}
                                </h5>
                                {itemDetails.description && (
                                  <p style={{ 
                                    margin: '0 0 4px', 
                                    color: '#6b7280', 
                                    fontSize: '12px',
                                    fontStyle: 'italic',
                                    lineHeight: '1.2'
                                  }}>
                                    {itemDetails.description}
                                  </p>
                                )}
                                <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
                                  Qty: {orderItem.quantity}
                                  {itemDetails.price && (
                                    <span> • ${(parseFloat(itemDetails.price) * orderItem.quantity).toFixed(2)}</span>
                                  )}
                                </p>
                              </div>
                              <span 
                                className="badge"
                                style={{
                                  padding: '4px 8px',
                                  backgroundColor: getStatusColor(orderItem.status) + '20',
                                  color: getStatusColor(orderItem.status),
                                  borderRadius: '6px',
                                  fontSize: '12px',
                                  fontWeight: '600'
                                }}
                              >
                                {getStatusText(orderItem.status)}
                              </span>
                            </div>

                            {/* Item Notes */}
                            {orderItem.notes && (
                              <div style={{
                                background: 'white',
                                borderRadius: '4px',
                                padding: '8px',
                                margin: '8px 0',
                                borderLeft: '3px solid #f59e0b'
                              }}>
                                <p style={{ margin: 0, color: '#92400e', fontSize: '12px', lineHeight: '1.3' }}>
                                  <strong>Note:</strong> {orderItem.notes}
                                </p>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="mt-3">
                              {orderItem.status === 'pending' && (
                                <button
                                  onClick={() => handleStartPreparing(orderItem)}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    background: '#f59e0b',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: '600',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                  }}
                                >
                                  <Utensils size={14} />
                                  Start Preparing
                                </button>
                              )}
                              
                              {orderItem.status === 'preparing' && (
                                <button
                                  onClick={() => handleMarkDone(orderItem)}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    background: '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: '600',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                  }}
                                >
                                  <CheckCircle size={14} />
                                  Mark as Ready
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenDisplay;