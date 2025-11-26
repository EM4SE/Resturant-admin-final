import React, { useState, useEffect } from 'react';
import { 
  Plus, Minus, Trash2, ShoppingCart, Users, CreditCard, 
  Printer, Save, X, Search, Clock, CheckCircle, 
  AlertCircle, Utensils, Package, Truck, Home,
  ChevronLeft, ChevronRight, DollarSign, User
} from 'lucide-react';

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
      TokenManager.removeToken();
      window.location.href = '/login';
    }
    return response;
  }
};

// CSS Styles as JavaScript objects
const styles = {
  container: {
    display: 'grid',
    gridTemplateColumns: '1fr 400px',
    height: '100vh',
    backgroundColor: '#f8fafc'
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'white',
    borderRight: '1px solid #e5e7eb'
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'white'
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: 'white'
  },
  sectionHeader: {
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb'
  },
  content: {
    flex: 1,
    padding: '16px 20px',
    overflowY: 'auto'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: '12px',
    alignContent: 'flex-start'
  },
  button: {
    padding: '10px 12px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px'
  },
  buttonPrimary: {
    backgroundColor: '#4f46e5',
    color: 'white'
  },
  buttonSuccess: {
    backgroundColor: '#10b981',
    color: 'white'
  },
  buttonDanger: {
    backgroundColor: '#fee2e2',
    color: '#dc2626'
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '14px'
  },
  card: {
    padding: '16px 12px',
    backgroundColor: 'white',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    cursor: 'pointer',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  cartItem: {
    padding: '16px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e5e7eb',
    borderRadius: '8px'
  },
  quantityButton: {
    width: '28px',
    height: '28px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px',
    fontWeight: '600'
  },
  alertError: {
    padding: '12px 16px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px'
  },
  alertSuccess: {
    padding: '12px 16px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px'
  }
};

const POSSystem = () => {
  // State management
  const [tables, setTables] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stewards, setStewards] = useState([]);
  const [currentOrder, setCurrentOrder] = useState({
    table_id: null,
    steward_id: null,
    order_type: 'dine-in',
    customer_name: '',
    status: 'pending',
    reserved_seat: 1,
    discount_amount: 0, // Store in cents
    tax_amount: 0, // Store in cents
    service_charge: 0, // Store in cents
    payment_status: 'unpaid',
    payment_method: null,
    notes: '',
    items: []
  });
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Helper function to convert cents to dollars for display
  const formatPrice = (cents) => {
    return (cents / 100).toFixed(2);
  };

  // Helper function to convert dollars to cents for storage
  const dollarsToCents = (dollars) => {
    return Math.round(parseFloat(dollars) * 100);
  };

  // Fetch initial data
  useEffect(() => {
    fetchTables();
    fetchItems();
    fetchCategories();
    fetchStewards();
    fetchActiveOrders();
  }, []);

  const fetchTables = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/tables`);
      const data = await response.json();
      if (response.ok) {
        setTables(data.tables || []);
      }
    } catch (err) {
      console.error('Error fetching tables:', err);
    }
  };

  const fetchItems = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items?status=active`);
      const data = await response.json();
      if (response.ok) {
        setItems(data.items || []);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/categories`);
      const data = await response.json();
      if (response.ok) {
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchStewards = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/users?role=steward`);
      const data = await response.json();
      if (response.ok) {
        setStewards(data.users || []);
      }
    } catch (err) {
      console.error('Error fetching stewards:', err);
      setStewards([]);
    }
  };

  const fetchActiveOrders = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/orders/active/list`);
      const data = await response.json();
      if (response.ok) {
        setActiveOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Error fetching active orders:', err);
    }
  };

  // Filter items based on category and search
  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category.id === parseInt(selectedCategory);
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Cart operations
  const addToCart = (item) => {
    setCurrentOrder(prev => {
      const existingItem = prev.items.find(cartItem => cartItem.item_id === item.id);
      
      // Determine the correct price based on order type (stored in cents)
      let itemPrice;
      if (prev.order_type === 'dine-in') {
        itemPrice = item.price_dine_in || item.price;
      } else if (prev.order_type === 'takeaway') {
        itemPrice = item.price_takeaway || item.price;
      } else if (prev.order_type === 'delivery') {
        itemPrice = item.price_delivery || item.price;
      } else {
        itemPrice = item.price || item.price_dine_in;
      }
      
      if (existingItem) {
        return {
          ...prev,
          items: prev.items.map(cartItem =>
            cartItem.item_id === item.id
              ? { ...cartItem, quantity: cartItem.quantity + 1 }
              : cartItem
          )
        };
      } else {
        return {
          ...prev,
          items: [
            ...prev.items,
            {
              item_id: item.id,
              name: item.name,
              price: itemPrice, // Already in cents from backend
              quantity: 1,
              notes: ''
            }
          ]
        };
      }
    });
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(itemId);
      return;
    }

    setCurrentOrder(prev => ({
      ...prev,
      items: prev.items.map(item =>
        item.item_id === itemId
          ? { ...item, quantity: newQuantity }
          : item
      )
    }));
  };

  const removeFromCart = (itemId) => {
    setCurrentOrder(prev => ({
      ...prev,
      items: prev.items.filter(item => item.item_id !== itemId)
    }));
  };

  const updateItemNotes = (itemId, notes) => {
    setCurrentOrder(prev => ({
      ...prev,
      items: prev.items.map(item =>
        item.item_id === itemId
          ? { ...item, notes }
          : item
      )
    }));
  };

  // Calculations (all in cents)
  const subtotal = currentOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discount = currentOrder.discount_amount || 0;
  const tax = currentOrder.tax_amount || 0;
  const serviceCharge = currentOrder.service_charge || 0;
  const total = subtotal - discount + tax + serviceCharge;

  // Order operations
  const clearOrder = () => {
    setCurrentOrder({
      table_id: null,
      steward_id: null,
      order_type: 'dine-in',
      customer_name: '',
      status: 'pending',
      reserved_seat: 1,
      discount_amount: 0,
      tax_amount: 0,
      service_charge: 0,
      payment_status: 'unpaid',
      payment_method: null,
      notes: '',
      items: []
    });
    setError('');
    setSuccess('');
  };

  const submitOrder = async () => {
    if (currentOrder.items.length === 0) {
      setError('Please add items to the order');
      return;
    }

    if (currentOrder.order_type === 'dine-in' && !currentOrder.table_id) {
      setError('Please select a table for dine-in orders');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Prepare order data - send amounts in cents as integers
      const orderData = {
        table_id: currentOrder.table_id || null,
        steward_id: currentOrder.steward_id || null,
        order_type: currentOrder.order_type,
        customer_name: currentOrder.customer_name || '',
        status: 'pending',
        reserved_seat: currentOrder.reserved_seat || 1,
        discount_amount: Math.round(currentOrder.discount_amount), // Ensure integer
        tax_amount: Math.round(currentOrder.tax_amount), // Ensure integer
        service_charge: Math.round(currentOrder.service_charge), // Ensure integer
        payment_status: 'pending',
        payment_method: currentOrder.payment_method || null,
        notes: currentOrder.notes || '',
        items: currentOrder.items.map(item => ({
          item_id: item.item_id,
          quantity: item.quantity,
          price: Math.round(item.price), // Ensure integer, price in cents
          notes: item.notes || ''
        }))
      };

      console.log('Sending order data:', orderData); // Debug log

      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        body: JSON.stringify(orderData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Order created successfully!');
        clearOrder();
        fetchActiveOrders();
        fetchTables();
      } else {
        setError(data.message || 'Failed to create order');
        console.error('Order creation failed:', data);
      }
    } catch (err) {
      setError('Error creating order: ' + err.message);
      console.error('Order creation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getOrderTypeIcon = (type) => {
    switch (type) {
      case 'dine-in': return <Utensils size={16} />;
      case 'takeaway': return <Package size={16} />;
      case 'delivery': return <Truck size={16} />;
      default: return <Home size={16} />;
    }
  };

  const getStatusColor = (status) => {
    const baseStyle = {
      padding: '2px 6px',
      fontSize: '11px',
      fontWeight: '600',
      borderRadius: '4px'
    };

    switch (status) {
      case 'pending': return { ...baseStyle, backgroundColor: '#fef3c7', color: '#92400e' };
      case 'confirmed': return { ...baseStyle, backgroundColor: '#dbeafe', color: '#1e40af' };
      case 'preparing': return { ...baseStyle, backgroundColor: '#ffedd5', color: '#9a3412' };
      case 'ready': return { ...baseStyle, backgroundColor: '#dcfce7', color: '#166534' };
      case 'served': return { ...baseStyle, backgroundColor: '#f3e8ff', color: '#7e22ce' };
      case 'completed': return { ...baseStyle, backgroundColor: '#f3f4f6', color: '#374151' };
      case 'cancelled': return { ...baseStyle, backgroundColor: '#fee2e2', color: '#dc2626' };
      default: return { ...baseStyle, backgroundColor: '#f3f4f6', color: '#374151' };
    }
  };

  return (
    <div style={styles.container}>
      {/* Left Panel - Menu Items */}
      <div style={styles.leftPanel}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <ShoppingCart size={24} color="#4f46e5" />
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
              POS System
            </h1>
          </div>

          {/* Order Type Selection */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Order Type
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['dine-in', 'takeaway', 'delivery'].map(type => (
                <button
                  key={type}
                  onClick={() => setCurrentOrder(prev => ({ 
                    ...prev, 
                    order_type: type, 
                    table_id: type === 'dine-in' ? prev.table_id : null,
                    items: [] // Clear items when changing order type due to price differences
                  }))}
                  style={{
                    ...styles.button,
                    ...(currentOrder.order_type === type ? styles.buttonPrimary : {})
                  }}
                >
                  {getOrderTypeIcon(type)}
                  {type.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Table Selection (for dine-in) */}
          {currentOrder.order_type === 'dine-in' && (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Select Table
              </label>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))', 
                gap: '8px',
                maxHeight: '120px',
                overflowY: 'auto'
              }}>
                {tables.filter(table => table.status === 'available').map(table => (
                  <button
                    key={table.id}
                    onClick={() => setCurrentOrder(prev => ({ ...prev, table_id: table.id }))}
                    style={{
                      padding: '12px 8px',
                      backgroundColor: currentOrder.table_id === table.id ? '#4f46e5' : '#f3f4f6',
                      color: currentOrder.table_id === table.id ? 'white' : '#374151',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    {table.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Steward Selection */}
          {stewards.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Steward
              </label>
              <select
                value={currentOrder.steward_id || ''}
                onChange={(e) => setCurrentOrder(prev => ({ ...prev, steward_id: e.target.value ? parseInt(e.target.value) : null }))}
                style={styles.input}
              >
                <option value="">Select Steward</option>
                {stewards.map(steward => (
                  <option key={steward.id} value={steward.id}>
                    {steward.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Customer Name */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Customer Name
            </label>
            <input
              type="text"
              value={currentOrder.customer_name}
              onChange={(e) => setCurrentOrder(prev => ({ ...prev, customer_name: e.target.value }))}
              placeholder="Enter customer name"
              style={styles.input}
            />
          </div>

          {/* Reserved Seats (for dine-in) */}
          {currentOrder.order_type === 'dine-in' && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Number of Guests
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={currentOrder.reserved_seat}
                onChange={(e) => setCurrentOrder(prev => ({ ...prev, reserved_seat: parseInt(e.target.value) || 1 }))}
                style={styles.input}
              />
            </div>
          )}
        </div>

        {/* Search and Categories */}
        <div style={styles.sectionHeader}>
          <div style={{ position: 'relative', marginBottom: '12px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              type="text"
              placeholder="Search menu items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                ...styles.input,
                paddingLeft: '36px'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
            <button
              onClick={() => setSelectedCategory('all')}
              style={{
                padding: '8px 16px',
                backgroundColor: selectedCategory === 'all' ? '#4f46e5' : '#f3f4f6',
                color: selectedCategory === 'all' ? 'white' : '#374151',
                border: 'none',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              All Items
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id.toString())}
                style={{
                  padding: '8px 16px',
                  backgroundColor: selectedCategory === category.id.toString() ? '#4f46e5' : '#f3f4f6',
                  color: selectedCategory === category.id.toString() ? 'white' : '#374151',
                  border: 'none',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items Grid */}
        <div style={styles.content}>
          <div style={styles.grid}>
            {filteredItems.map(item => {
              // Determine price based on order type
              let displayPrice;
              if (currentOrder.order_type === 'dine-in') {
                displayPrice = item.price_dine_in || item.price;
              } else if (currentOrder.order_type === 'takeaway') {
                displayPrice = item.price_takeaway || item.price;
              } else if (currentOrder.order_type === 'delivery') {
                displayPrice = item.price_delivery || item.price;
              } else {
                displayPrice = item.price || item.price_dine_in;
              }

              return (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  style={styles.card}
                >
                  {item.image_url && (
                    <img 
                      src={`${API_BASE_URL}${item.image_url}`}
                      alt={item.name}
                      style={{
                        width: '100%',
                        height: '80px',
                        objectFit: 'cover',
                        borderRadius: '8px'
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ 
                      fontSize: '14px', 
                      fontWeight: '600', 
                      color: '#1f2937',
                      marginBottom: '4px',
                      lineHeight: '1.2'
                    }}>
                      {item.name}
                    </div>
                    <div style={{ 
                      fontSize: '12px', 
                      color: '#6b7280',
                      marginBottom: '8px',
                      lineHeight: '1.2',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {item.description}
                    </div>
                    <div style={{ 
                      fontSize: '16px', 
                      fontWeight: '700', 
                      color: '#059669'
                    }}>
                      ${formatPrice(displayPrice)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Panel - Order Cart */}
      <div style={styles.rightPanel}>
        {/* Cart Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#1f2937' }}>
              Current Order
            </h2>
            <button
              onClick={clearOrder}
              style={{
                ...styles.button,
                ...styles.buttonDanger
              }}
            >
              <Trash2 size={14} />
              Clear
            </button>
          </div>

          {/* Order Summary */}
          <div style={{ 
            padding: '16px', 
            backgroundColor: '#f8fafc', 
            borderRadius: '8px',
            border: '1px solid #e5e7eb'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280' }}>Items:</span>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                {currentOrder.items.length}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280' }}>Subtotal:</span>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                ${formatPrice(subtotal)}
              </span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Discount:</span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#dc2626' }}>
                  -${formatPrice(discount)}
                </span>
              </div>
            )}
            {tax > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Tax:</span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                  ${formatPrice(tax)}
                </span>
              </div>
            )}
            {serviceCharge > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Service Charge:</span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                  ${formatPrice(serviceCharge)}
                </span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', paddingTop: '8px', borderTop: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>Total:</span>
              <span style={{ fontSize: '18px', fontWeight: '700', color: '#059669' }}>
                ${formatPrice(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div style={{ ...styles.content, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {currentOrder.items.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px 20px', 
              color: '#9ca3af'
            }}>
              <ShoppingCart size={48} style={{ marginBottom: '12px', opacity: 0.5 }} />
              <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                No items added
              </div>
              <div style={{ fontSize: '14px' }}>
                Select items from the menu to start an order
              </div>
            </div>
          ) : (
            currentOrder.items.map(item => (
              <div
                key={item.item_id}
                style={styles.cartItem}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '15px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#059669' }}>
                      ${formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.item_id)}
                    style={{
                      padding: '6px',
                      backgroundColor: '#fee2e2',
                      color: '#dc2626',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <button
                    onClick={() => updateQuantity(item.item_id, item.quantity - 1)}
                    style={styles.quantityButton}
                  >
                    -
                  </button>
                  <span style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', minWidth: '30px', textAlign: 'center' }}>
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.item_id, item.quantity + 1)}
                    style={styles.quantityButton}
                  >
                    +
                  </button>
                  <div style={{ marginLeft: 'auto', fontSize: '14px', color: '#6b7280' }}>
                    ${formatPrice(item.price)} each
                  </div>
                </div>

                <textarea
                  placeholder="Add notes for this item..."
                  value={item.notes}
                  onChange={(e) => updateItemNotes(item.item_id, e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '4px',
                    fontSize: '13px',
                    resize: 'vertical',
                    minHeight: '40px'
                  }}
                />
              </div>
            ))
          )}
        </div>

        {/* Order Notes and Actions */}
        <div style={styles.header}>
          {/* Additional Charges */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600' }}>
                Discount ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formatPrice(currentOrder.discount_amount)}
                onChange={(e) => setCurrentOrder(prev => ({ 
                  ...prev, 
                  discount_amount: dollarsToCents(e.target.value || 0)
                }))}
                style={styles.input}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600' }}>
                Tax ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formatPrice(currentOrder.tax_amount)}
                onChange={(e) => setCurrentOrder(prev => ({ 
                  ...prev, 
                  tax_amount: dollarsToCents(e.target.value || 0)
                }))}
                style={styles.input}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600' }}>
              Service Charge ($)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formatPrice(currentOrder.service_charge)}
              onChange={(e) => setCurrentOrder(prev => ({ 
                ...prev, 
                service_charge: dollarsToCents(e.target.value || 0)
              }))}
              style={styles.input}
            />
          </div>

          {/* Order Notes */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Order Notes
            </label>
            <textarea
              value={currentOrder.notes}
              onChange={(e) => setCurrentOrder(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Special instructions for the order..."
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                resize: 'vertical',
                minHeight: '60px'
              }}
            />
          </div>

          {/* Error and Success Messages */}
          {error && (
            <div style={styles.alertError}>
              <AlertCircle size={16} color="#dc2626" />
              <span style={{ fontSize: '14px', color: '#dc2626' }}>{error}</span>
            </div>
          )}

          {success && (
            <div style={styles.alertSuccess}>
              <CheckCircle size={16} color="#16a34a" />
              <span style={{ fontSize: '14px', color: '#16a34a' }}>{success}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={submitOrder}
              disabled={loading || currentOrder.items.length === 0}
              style={{
                flex: 1,
                padding: '14px 20px',
                backgroundColor: (loading || currentOrder.items.length === 0) ? '#9ca3af' : '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: (loading || currentOrder.items.length === 0) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {loading ? (
                <>
                  <Clock size={18} />
                  Processing...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Submit Order (${formatPrice(total)})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default POSSystem;