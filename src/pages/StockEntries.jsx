import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Package, DollarSign, Search } from 'lucide-react';

const API_BASE_URL = 'http://127.0.0.1:8000';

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

const Modal = ({ show, onClose, title, children }) => {
  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const StockEntries = () => {
  const [stockEntries, setStockEntries] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentEntry, setCurrentEntry] = useState({
    ingredient_id: '',
    supplier_id: '',
    quantity_added: '',
    messure_unit: '',
    cost_price: ''
  });

  // Fetch all data in parallel
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stockResponse, ingredientsResponse, suppliersResponse] = await Promise.all([
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/stock-entries`),
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients`),
        TokenManager.authenticatedFetch(`${API_BASE_URL}/api/suppliers`)
      ]);

      const stockData = await stockResponse.json();
      const ingredientsData = await ingredientsResponse.json();
      const suppliersData = await suppliersResponse.json();

      if (stockResponse.ok) {
        setStockEntries(stockData.stock_entries || []);
      } else {
        setError(stockData.message || 'Failed to fetch stock entries');
      }

      if (ingredientsResponse.ok) {
        setIngredients(ingredientsData.ingredients || []);
      }

      if (suppliersResponse.ok) {
        setSuppliers(suppliersData.suppliers || []);
      }

    } catch (err) {
      setError('Error fetching data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Filter stock entries based on search term
  const filteredStockEntries = useMemo(() => {
    if (!searchTerm) return stockEntries;
    
    const lowercasedSearch = searchTerm.toLowerCase();
    return stockEntries.filter(entry => 
      entry.ingredient.name.toLowerCase().includes(lowercasedSearch) ||
      entry.supplier.name.toLowerCase().includes(lowercasedSearch) ||
      entry.supplier.business_name.toLowerCase().includes(lowercasedSearch) ||
      entry.messure_unit.toLowerCase().includes(lowercasedSearch) ||
      entry.cost_price.toString().includes(searchTerm) ||
      entry.quantity_added.toString().includes(searchTerm)
    );
  }, [stockEntries, searchTerm]);

  const handleAddEntry = () => {
    setEditMode(false);
    setCurrentEntry({
      ingredient_id: '',
      supplier_id: '',
      quantity_added: '',
      messure_unit: '',
      cost_price: ''
    });
    setShowModal(true);
  };

  const handleEditEntry = (entry) => {
    setEditMode(true);
    setCurrentEntry({
      id: entry.id,
      ingredient_id: entry.ingredient.id,
      supplier_id: entry.supplier.id,
      quantity_added: entry.quantity_added,
      messure_unit: entry.messure_unit,
      cost_price: entry.cost_price
    });
    setShowModal(true);
  };

  const updateIngredientQuantity = async (ingredientId, quantityAdded, operation = 'add') => {
    try {
      const ingredientResponse = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients/${ingredientId}`);
      const ingredientData = await ingredientResponse.json();
      
      if (!ingredientResponse.ok) {
        throw new Error(ingredientData.message || 'Failed to fetch ingredient details');
      }

      const currentIngredient = ingredientData.ingredient;
      let newQuantity;

      if (operation === 'add') {
        newQuantity = parseFloat(currentIngredient.quantity) + parseFloat(quantityAdded);
      } else if (operation === 'subtract') {
        newQuantity = parseFloat(currentIngredient.quantity) - parseFloat(quantityAdded);
      } else if (operation === 'update') {
        newQuantity = parseFloat(currentIngredient.quantity);
      }

      const updateResponse = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients/${ingredientId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: currentIngredient.name,
          quantity: newQuantity,
          unit: currentIngredient.unit,
          min_stock_level: currentIngredient.min_stock_level,
          category: currentIngredient.category
        })
      });

      if (!updateResponse.ok) {
        const updateData = await updateResponse.json();
        throw new Error(updateData.message || 'Failed to update ingredient quantity');
      }

      return true;
    } catch (err) {
      console.error('Error updating ingredient quantity:', err);
      throw err;
    }
  };

  const handleSaveEntry = async () => {
    if (!currentEntry.ingredient_id || !currentEntry.supplier_id || 
        !currentEntry.quantity_added || !currentEntry.messure_unit || 
        !currentEntry.cost_price) {
      setError('Please fill in all required fields');
      return;
    }

    if (parseFloat(currentEntry.quantity_added) <= 0) {
      setError('Quantity must be greater than 0');
      return;
    }

    if (parseFloat(currentEntry.cost_price) <= 0) {
      setError('Cost price must be greater than 0');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/stock-entries/${currentEntry.id}`
        : `${API_BASE_URL}/api/stock-entries`;
      
      const method = editMode ? 'PUT' : 'POST';

      if (editMode) {
        const originalResponse = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/stock-entries/${currentEntry.id}`);
        const originalData = await originalResponse.json();
        
        if (originalResponse.ok) {
          const originalEntry = originalData.stock_entry;
          const quantityDifference = parseFloat(currentEntry.quantity_added) - parseFloat(originalEntry.quantity_added);
          
          if (quantityDifference !== 0) {
            await updateIngredientQuantity(
              currentEntry.ingredient_id, 
              Math.abs(quantityDifference), 
              quantityDifference > 0 ? 'add' : 'subtract'
            );
          }
        }
      }

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify({
          ingredient_id: parseInt(currentEntry.ingredient_id),
          supplier_id: parseInt(currentEntry.supplier_id),
          quantity_added: parseFloat(currentEntry.quantity_added),
          messure_unit: currentEntry.messure_unit,
          cost_price: parseFloat(currentEntry.cost_price)
        })
      });

      const data = await response.json();

      if (response.ok) {
        if (!editMode) {
          await updateIngredientQuantity(
            currentEntry.ingredient_id, 
            currentEntry.quantity_added, 
            'add'
          );
        }

        setShowModal(false);
        await fetchAllData();
        setError('');
      } else {
        setError(data.message || 'Failed to save stock entry');
      }
    } catch (err) {
      setError('Error saving stock entry: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!window.confirm('Are you sure you want to delete this stock entry? This will also reduce the ingredient quantity.')) return;

    try {
      const entryResponse = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/stock-entries/${id}`);
      const entryData = await entryResponse.json();
      
      if (!entryResponse.ok) {
        alert(entryData.message || 'Failed to fetch stock entry details');
        return;
      }

      const entry = entryData.stock_entry;

      await updateIngredientQuantity(
        entry.ingredient.id, 
        entry.quantity_added, 
        'subtract'
      );

      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/stock-entries/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await fetchAllData();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete stock entry');
      }
    } catch (err) {
      alert('Error deleting stock entry: ' + err.message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCurrentIngredientQuantity = () => {
    if (!currentEntry.ingredient_id) return null;
    const ingredient = ingredients.find(ing => ing.id === parseInt(currentEntry.ingredient_id));
    return ingredient ? `${ingredient.quantity} ${ingredient.unit}` : null;
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700' }}>Stock Entries</h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage ingredient purchases and stock additions</p>
        </div>
        <button
          onClick={handleAddEntry}
          style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Plus size={18} /> Add Stock Entry
        </button>
      </div>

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

      {/* Search Bar */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ 
            position: 'absolute', 
            left: '16px', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: '#9ca3af' 
          }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by ingredient, supplier, quantity, cost..."
            style={{
              width: '100%',
              padding: '12px 16px 12px 44px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '14px',
              minHeight: '48px'
            }}
          />
        </div>
      </div>

      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}>
        {loading && stockEntries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading stock entries...
          </div>
        ) : filteredStockEntries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            {searchTerm ? 'No stock entries found matching your search.' : 'No stock entries found. Add your first stock entry!'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Ingredient</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Supplier</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Quantity</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Unit Cost</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Total Cost</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStockEntries.map((entry) => (
                  <tr key={entry.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '16px', color: '#6b7280', fontSize: '14px' }}>
                      {formatDate(entry.created_at)}
                    </td>
                    <td style={{ padding: '16px', fontWeight: '600', color: '#1f2937' }}>
                      <div>{entry.ingredient.name}</div>
                      <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                        Current: {entry.ingredient.quantity} {entry.ingredient.unit}
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>
                      {entry.supplier.name}
                    </td>
                    <td style={{ padding: '16px', color: '#1f2937', fontWeight: '600' }}>
                      {entry.quantity_added} {entry.messure_unit}
                    </td>
                    <td style={{ padding: '16px', color: '#6b7280' }}>
                      ${parseFloat(entry.cost_price).toFixed(2)}
                    </td>
                    <td style={{ padding: '16px', fontWeight: '600', color: '#059669' }}>
                      ${(entry.quantity_added * entry.cost_price).toFixed(2)}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleEditEntry(entry)}
                        style={{
                          padding: '6px 12px',
                          background: '#dbeafe',
                          color: '#1e40af',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          marginRight: '8px'
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(entry.id)}
                        style={{
                          padding: '6px 12px',
                          background: '#fee2e2',
                          color: '#991b1b',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        show={showModal}
        onClose={() => setShowModal(false)}
        title={editMode ? 'Edit Stock Entry' : 'Add New Stock Entry'}
      >
        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Ingredient *
            </label>
            <select
              value={currentEntry.ingredient_id}
              onChange={(e) => setCurrentEntry({ ...currentEntry, ingredient_id: e.target.value })}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">Select Ingredient</option>
              {ingredients.map(ingredient => (
                <option key={ingredient.id} value={ingredient.id}>
                  {ingredient.name} ({ingredient.quantity} {ingredient.unit})
                </option>
              ))}
            </select>
            {getCurrentIngredientQuantity() && (
              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                Current stock: {getCurrentIngredientQuantity()}
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Supplier *
            </label>
            <select
              value={currentEntry.supplier_id}
              onChange={(e) => setCurrentEntry({ ...currentEntry, supplier_id: e.target.value })}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">Select Supplier</option>
              {suppliers.map(supplier => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name} - {supplier.business_name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Quantity Added *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={currentEntry.quantity_added}
                onChange={(e) => setCurrentEntry({ ...currentEntry, quantity_added: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="0.00"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Unit of Measure *
              </label>
              <input
                type="text"
                value={currentEntry.messure_unit}
                onChange={(e) => setCurrentEntry({ ...currentEntry, messure_unit: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="kg, liters, pcs"
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Cost Price (per unit) *
            </label>
            <div style={{ position: 'relative' }}>
              <DollarSign 
                size={16} 
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#6b7280'
                }} 
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={currentEntry.cost_price}
                onChange={(e) => setCurrentEntry({ ...currentEntry, cost_price: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 32px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="0.00"
              />
            </div>
          </div>

          {currentEntry.quantity_added && currentEntry.cost_price && (
            <div style={{
              padding: '12px',
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: '6px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: '#0369a1' }}>Total Cost:</span>
                <span style={{ fontWeight: '600', color: '#0369a1' }}>
                  ${(parseFloat(currentEntry.quantity_added || 0) * parseFloat(currentEntry.cost_price || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button
            onClick={handleSaveEntry}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Stock Entry'}
          </button>
          <button
            onClick={() => setShowModal(false)}
            style={{
              flex: 1,
              padding: '12px',
              background: '#e5e7eb',
              color: '#374151',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default StockEntries;