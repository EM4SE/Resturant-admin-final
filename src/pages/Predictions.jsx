import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, DollarSign, ShoppingCart, AlertCircle, RefreshCw } from 'lucide-react';

// API Configuration
const API_BASE_URL = 'http://127.0.0.1:8000';
const ML_API_URL = 'http://localhost:8001';

// Token Manager (same as your Ingredients component)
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

const Predictions = () => {
  // State Management
  const [items, setItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [ingredientUsages, setIngredientUsages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mlLoading, setMlLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');
  const [predictions, setPredictions] = useState(null);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  // Form State
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedItem, setSelectedItem] = useState('');
  const [mealType, setMealType] = useState('');
  const [weatherCondition, setWeatherCondition] = useState('');

  // Calculated values
  const [ingredientCost, setIngredientCost] = useState(0.00);
  const [marketPrice, setMarketPrice] = useState(0.00);
  const [ingredientCount, setIngredientCount] = useState(0);

  // Fetch Items
  const fetchItems = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items`);
      const data = await response.json();
      if (response.ok) {
        setItems(data.items || []);
        return data.items || [];
      } else {
        setError('Failed to fetch items');
        return [];
      }
    } catch (err) {
      setError('Error fetching items: ' + err.message);
      return [];
    }
  };

  // Fetch Ingredients
  const fetchIngredients = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients`);
      const data = await response.json();
      if (response.ok) {
        setIngredients(data.ingredients || []);
        return data.ingredients || [];
      }
    } catch (err) {
      console.error('Error fetching ingredients:', err);
      return [];
    }
  };

  // Fetch Ingredient Usages
  const fetchIngredientUsages = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages`);
      const data = await response.json();
      if (response.ok) {
        setIngredientUsages(data.ingredient_usages || []);
        return data.ingredient_usages || [];
      }
    } catch (err) {
      console.error('Error fetching ingredient usages:', err);
      return [];
    }
  };

  // Check ML API Status
  const checkMLAPIStatus = async () => {
    try {
      const response = await fetch(`${ML_API_URL}/`);
      if (response.ok) {
        setApiStatus('online');
        return true;
      } else {
        setApiStatus('offline');
        return false;
      }
    } catch (error) {
      setApiStatus('offline');
      return false;
    }
  };

  // Generate predictions
  const generatePredictions = async (item, date, mealType, weatherCondition, ingredientCost, marketPrice, ingredientCount) => {
    try {
      const dateObj = new Date(date);
      const dayOfWeek = dateObj.getDay();
      const month = dateObj.getMonth() + 1;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;

      const requestData = {
        data: {
          restaurant_type: 'Casual Dining',
          menu_item_name: item.name,
          meal_type: mealType,
          weather_condition: weatherCondition,
          typical_ingredient_cost: parseFloat(ingredientCost.toFixed(2)),
          observed_market_price: parseFloat(marketPrice),
          num_ingredients: ingredientCount,
          day_of_week: dayOfWeek,
          month: month,
          is_weekend: isWeekend
        }
      };

      const response = await fetch(`${ML_API_URL}/predict/all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.predictions;

    } catch (err) {
      console.error('Prediction error:', err);
      return null;
    }
  };

  // Auto-generate predictions on initial load
  const autoGeneratePredictions = async () => {
    if (items.length === 0 || !initialLoadComplete) return;

    // Set default values for auto-prediction
    const defaultItem = items[0]; // Use first available item
    const defaultMealType = 'Lunch';
    const defaultWeather = 'Sunny';

    if (!defaultItem) return;

    // Calculate ingredient cost and count for default item
    const usages = ingredientUsages.filter(u => u.item_id === defaultItem.id);
    const count = usages.length;
    
    let totalCost = 0;
    usages.forEach(usage => {
      const ingredient = ingredients.find(ing => ing.id === usage.ingredient_id);
      if (ingredient) {
        totalCost += parseFloat(usage.quantity_per_item) * 1; // Adjust multiplier as needed
      }
    });

    // Set form values
    setSelectedItem(defaultItem.id.toString());
    setMealType(defaultMealType);
    setWeatherCondition(defaultWeather);
    setIngredientCost(totalCost || 0.00);
    setMarketPrice(parseFloat(defaultItem.price_takeaway) || 0.00);
    setIngredientCount(count);

    // Generate predictions
    setMlLoading(true);
    const predictions = await generatePredictions(
      defaultItem,
      selectedDate,
      defaultMealType,
      defaultWeather,
      totalCost,
      parseFloat(defaultItem.price_takeaway) || 0.00,
      count
    );
    
    if (predictions) {
      setPredictions(predictions);
    }
    setMlLoading(false);
  };

  // Initialize data and auto-generate predictions
  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);
      const [itemsData, ingredientsData, usagesData] = await Promise.all([
        fetchItems(),
        fetchIngredients(),
        fetchIngredientUsages()
      ]);
      
      setInitialLoadComplete(true);
      setLoading(false);
    };

    initializeData();
    checkMLAPIStatus();
    const interval = setInterval(checkMLAPIStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Auto-generate predictions when data is loaded
  useEffect(() => {
    if (initialLoadComplete && items.length > 0 && apiStatus === 'online') {
      autoGeneratePredictions();
    }
  }, [initialLoadComplete, items, apiStatus]);

  // Calculate values when item is selected
  useEffect(() => {
    if (selectedItem) {
      const item = items.find(i => i.id === parseInt(selectedItem));
      if (item) {
        // Set market price from takeaway price
        setMarketPrice(parseFloat(item.price_takeaway) || 0.00);

        // Calculate ingredient cost and count
        const usages = ingredientUsages.filter(u => u.item_id === parseInt(selectedItem));
        setIngredientCount(usages.length);

        let totalCost = 0;
        usages.forEach(usage => {
          const ingredient = ingredients.find(ing => ing.id === usage.ingredient_id);
          if (ingredient) {
            totalCost += parseFloat(usage.quantity_per_item) * 1; // Adjust multiplier as needed
          }
        });
        setIngredientCost(totalCost || 0.00);
      }
    } else {
      // Reset values when no item selected
      setMarketPrice(0.00);
      setIngredientCost(0.00);
      setIngredientCount(0);
    }
  }, [selectedItem, items, ingredients, ingredientUsages]);

  // Handle form submission
  const handlePredict = async () => {
    if (!selectedItem || !mealType || !weatherCondition) {
      setError('Please fill in all required fields');
      return;
    }

    setMlLoading(true);
    setError('');

    try {
      const item = items.find(i => i.id === parseInt(selectedItem));
      const predictions = await generatePredictions(
        item,
        selectedDate,
        mealType,
        weatherCondition,
        ingredientCost,
        marketPrice,
        ingredientCount
      );

      if (predictions) {
        setPredictions(predictions);
      } else {
        setError('Failed to generate predictions. Please try again.');
      }

    } catch (err) {
      setError(`Failed to get predictions. Make sure the ML API is running at ${ML_API_URL}. Error: ${err.message}`);
    } finally {
      setMlLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
    setSelectedItem('');
    setMealType('');
    setWeatherCondition('');
    setPredictions(null);
    setError('');
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '24px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ margin: '0 0 8px', fontSize: '32px', fontWeight: '700', color: '#6366f1' }}>
              <TrendingUp size={32} style={{ verticalAlign: 'middle', marginRight: '12px' }} />
              Restaurant Sales Predictor
            </h1>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              background: apiStatus === 'online' ? '#10b981' : '#ef4444',
              color: 'white',
              borderRadius: '50px',
              fontWeight: '500',
              fontSize: '14px',
              marginBottom: '8px'
            }}>
              <span style={{ 
                width: '8px', 
                height: '8px', 
                borderRadius: '50%', 
                background: 'white',
                animation: 'pulse 2s infinite'
              }} />
              <span>{apiStatus === 'checking' ? 'Checking API...' : apiStatus === 'online' ? 'API Online' : 'API Offline'}</span>
            </div>
            {/* <div style={{ fontSize: '12px', color: '#64748b' }}>
              API Endpoint: <code>{ML_API_URL}</code>
            </div> */}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '24px' }}>
        {/* Input Form */}
        <div>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            marginBottom: '24px'
          }}>
            <h3 style={{
              margin: '0 0 20px',
              fontSize: '18px',
              fontWeight: '600',
              color: 'white',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              padding: '16px',
              borderRadius: '12px',
              marginLeft: '-24px',
              marginRight: '-24px',
              marginTop: '-24px'
            }}>
              📝 Input Parameters
            </h3>

            {error && (
              <div style={{
                marginBottom: '16px',
                padding: '12px',
                background: '#fee2e2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#dc2626'
              }}>
                <AlertCircle size={18} />
                <span style={{ fontSize: '14px' }}>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); handlePredict(); }}>
              {/* Date Selection */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  <Calendar size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  Select Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px'
                  }}
                  required
                />
              </div>

              {/* Restaurant Type (Fixed) */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  Restaurant Type
                </label>
                <input
                  type="text"
                  value="Casual Dining"
                  disabled
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px',
                    background: '#f8fafc',
                    color: '#64748b'
                  }}
                />
              </div>

              {/* Menu Item */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  Menu Item
                </label>
                <select
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px'
                  }}
                  required
                >
                  <option value="">Select item...</option>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>

              {/* Meal Type */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  Meal Type
                </label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px'
                  }}
                  required
                >
                  <option value="">Select meal...</option>
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </div>

              {/* Weather Condition */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  Weather Condition
                </label>
                <select
                  value={weatherCondition}
                  onChange={(e) => setWeatherCondition(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px'
                  }}
                  required
                >
                  <option value="">Select weather...</option>
                  <option value="Sunny">☀️ Sunny</option>
                  <option value="Rainy">🌧️ Rainy</option>
                  <option value="Cloudy">☁️ Cloudy</option>
                </select>
              </div>

              {/* Auto-calculated fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                    Ingredient Cost ($)
                  </label>
                  <input
                    type="number"
                    value={Number(ingredientCost).toFixed(2)}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '14px',
                      background: '#f8fafc'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                    Market Price ($)
                  </label>
                  <input
                    type="number"
                    value={Number(marketPrice).toFixed(2)}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '14px',
                      background: '#f8fafc'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>
                  Ingredients Count
                </label>
                <input
                  type="number"
                  value={ingredientCount}
                  readOnly
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    fontSize: '14px',
                    background: '#f8fafc'
                  }}
                />
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button
                  type="submit"
                  disabled={mlLoading}
                  style={{
                    padding: '14px',
                    background: mlLoading ? '#9ca3af' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: mlLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  {mlLoading ? (
                    <>
                      <RefreshCw size={18} style={{ animation: 'spin 1s linear infinite' }} />
                      Generating...
                    </>
                  ) : (
                    <>
                      <TrendingUp size={18} />
                      Generate Predictions
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    padding: '12px',
                    background: '#e5e7eb',
                    color: '#374151',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  <RefreshCw size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  Reset Form
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Results Panel */}
        <div>
          {mlLoading && (
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '40px',
              textAlign: 'center',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
            }}>
              <RefreshCw size={48} color="#6366f1" style={{ animation: 'spin 1s linear infinite', marginBottom: '16px' }} />
              <p style={{ color: '#64748b', margin: 0 }}>Generating predictions...</p>
              <p style={{ color: '#94a3b8', margin: '8px 0 0', fontSize: '14px' }}>
                Using AI to analyze sales patterns and market trends
              </p>
            </div>
          )}

          {!mlLoading && !predictions && apiStatus === 'online' && (
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '40px',
              textAlign: 'center',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: 'rgba(99, 102, 241, 0.1)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                color: '#6366f1',
                fontSize: '40px'
              }}>
                📊
              </div>
              <h3 style={{ margin: '0 0 12px', fontSize: '24px', fontWeight: '700' }}>Loading Predictions</h3>
              <p style={{ color: '#64748b', margin: '0 0 24px' }}>
                Generating initial predictions based on your menu items...
              </p>
              <RefreshCw size={24} color="#6366f1" style={{ animation: 'spin 1s linear infinite' }} />
            </div>
          )}

          {!mlLoading && !predictions && apiStatus !== 'online' && (
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '40px',
              textAlign: 'center',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: 'rgba(239, 68, 68, 0.1)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                color: '#ef4444',
                fontSize: '40px'
              }}>
                ⚠️
              </div>
              <h3 style={{ margin: '0 0 12px', fontSize: '24px', fontWeight: '700' }}>API Offline</h3>
              <p style={{ color: '#64748b', margin: '0 0 24px' }}>
                Please ensure the ML API is running at {ML_API_URL}
              </p>
            </div>
          )}

          {predictions && (
            <>
              {/* Primary Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 8px 30px rgba(102, 126, 234, 0.3)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px'
                  }}>
                    <ShoppingCart size={24} />
                  </div>
                  <p style={{ margin: '0 0 4px', opacity: 0.9, fontSize: '14px' }}>Quantity Sold</p>
                  <h3 style={{ margin: 0, fontSize: '32px', fontWeight: '700' }}>
                    {Math.round(predictions.quantity_sold)}
                  </h3>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  color: 'white',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 8px 30px rgba(240, 147, 251, 0.3)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px'
                  }}>
                    <DollarSign size={24} />
                  </div>
                  <p style={{ margin: '0 0 4px', opacity: 0.9, fontSize: '14px' }}>Selling Price</p>
                  <h3 style={{ margin: 0, fontSize: '32px', fontWeight: '700' }}>
                    ${predictions.actual_selling_price.toFixed(2)}
                  </h3>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  color: 'white',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 8px 30px rgba(79, 172, 254, 0.3)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px'
                  }}>
                    <TrendingUp size={24} />
                  </div>
                  <p style={{ margin: '0 0 4px', opacity: 0.9, fontSize: '14px' }}>Predicted Profit</p>
                  <h3 style={{ margin: 0, fontSize: '32px', fontWeight: '700' }}>
                    ${predictions.profit.toFixed(2)}
                  </h3>
                </div>
              </div>

              {/* Financial Analysis */}
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                marginBottom: '20px'
              }}>
                <h3 style={{
                  margin: '0 0 20px',
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  padding: '16px',
                  borderRadius: '12px',
                  marginLeft: '-24px',
                  marginRight: '-24px',
                  marginTop: '-24px'
                }}>
                  💰 Financial Analysis
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '16px',
                    borderLeft: '4px solid #10b981'
                  }}>
                    <div style={{ color: '#64748b', fontSize: '14px', marginBottom: '8px', fontWeight: '500' }}>
                      Calculated Profit
                    </div>
                    <div style={{ color: '#1e293b', fontSize: '28px', fontWeight: '700' }}>
                      ${predictions.calculated_profit !== undefined ? predictions.calculated_profit.toFixed(2) : 'N/A'}
                    </div>
                  </div>

                  <div style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '16px',
                    borderLeft: '4px solid #3b82f6'
                  }}>
                    <div style={{ color: '#64748b', fontSize: '14px', marginBottom: '8px', fontWeight: '500' }}>
                      Profit Margin
                    </div>
                    <div style={{ color: '#1e293b', fontSize: '28px', fontWeight: '700' }}>
                      {predictions.calculated_profit_margin !== undefined ? predictions.calculated_profit_margin.toFixed(1) : 'N/A'}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Marketing & Events */}
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                marginBottom: '20px'
              }}>
                <h3 style={{
                  margin: '0 0 20px',
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  padding: '16px',
                  borderRadius: '12px',
                  marginLeft: '-24px',
                  marginRight: '-24px',
                  marginTop: '-24px'
                }}>
                  🎯 Marketing & Events
                </h3>

                <div style={{ marginBottom: '24px' }}>
                  <h6 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '600', color: '#1e293b' }}>
                    Promotion Likelihood
                  </h6>
                  {predictions.has_promotion && (
                    <>
                      <span style={{
                        padding: '6px 16px',
                        background: predictions.has_promotion.prediction ? '#dcfce7' : '#e5e7eb',
                        color: predictions.has_promotion.prediction ? '#166534' : '#374151',
                        borderRadius: '50px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'inline-block',
                        marginBottom: '12px'
                      }}>
                        {predictions.has_promotion.prediction ? '✅ Recommended' : '❌ Not Recommended'}
                      </span>
                      <div style={{
                        height: '30px',
                        background: '#f8fafc',
                        borderRadius: '50px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${(predictions.has_promotion.probability * 100).toFixed(1)}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #10b981, #3b82f6)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontWeight: '600',
                          fontSize: '14px',
                          transition: 'width 1s ease'
                        }}>
                          {(predictions.has_promotion.probability * 100).toFixed(1)}%
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <h6 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '600', color: '#1e293b' }}>
                    Special Event Likelihood
                  </h6>
                  {predictions.special_event && (
                    <>
                      <span style={{
                        padding: '6px 16px',
                        background: predictions.special_event.prediction ? '#fef3c7' : '#e5e7eb',
                        color: predictions.special_event.prediction ? '#92400e' : '#374151',
                        borderRadius: '50px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'inline-block',
                        marginBottom: '12px'
                      }}>
                        {predictions.special_event.prediction ? '🎉 Likely' : '📅 Unlikely'}
                      </span>
                      <div style={{
                        height: '30px',
                        background: '#f8fafc',
                        borderRadius: '50px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${(predictions.special_event.probability * 100).toFixed(1)}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #10b981, #3b82f6)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontWeight: '600',
                          fontSize: '14px',
                          transition: 'width 1s ease'
                        }}>
                          {(predictions.special_event.probability * 100).toFixed(1)}%
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Weather Impact */}
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
              }}>
                <h3 style={{
                  margin: '0 0 20px',
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  padding: '16px',
                  borderRadius: '12px',
                  marginLeft: '-24px',
                  marginRight: '-24px',
                  marginTop: '-24px'
                }}>
                  ☁️ Weather Impact Analysis
                </h3>

                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '16px',
                  borderLeft: '4px solid #f59e0b'
                }}>
                  <div style={{ color: '#64748b', fontSize: '14px', marginBottom: '8px', fontWeight: '500' }}>
                    Weather-Adjusted Sales Forecast
                  </div>
                  <div style={{ color: '#1e293b', fontSize: '28px', fontWeight: '700' }}>
                    {predictions.quantity_sold_weather_impact !== undefined 
                      ? Math.round(predictions.quantity_sold_weather_impact) + ' units'
                      : 'N/A'}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default Predictions;