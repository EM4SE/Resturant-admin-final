import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Utensils, Scale, AlertTriangle } from 'lucide-react';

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

const IngredientUsage = () => {
  const [ingredientUsages, setIngredientUsages] = useState([]);
  const [items, setItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentUsage, setCurrentUsage] = useState({
    item_id: '',
    ingredient_id: '',
    quantity_per_item: ''
  });

  const fetchIngredientUsages = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages`);
      const data = await response.json();
      
      if (response.ok) {
        setIngredientUsages(data.ingredient_usages || []);
      } else {
        setError(data.message || 'Failed to fetch ingredient usages');
      }
    } catch (err) {
      setError('Error fetching ingredient usages: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchItems = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items`);
      const data = await response.json();
      if (response.ok) {
        setItems(data.items || []);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
    }
  };

  const fetchIngredients = async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients`);
      const data = await response.json();
      if (response.ok) {
        setIngredients(data.ingredients || []);
      }
    } catch (err) {
      console.error('Error fetching ingredients:', err);
    }
  };

  useEffect(() => {
    fetchIngredientUsages();
    fetchItems();
    fetchIngredients();
  }, []);

  // Check if a combination already exists
  const isDuplicateUsage = (itemId, ingredientId, excludeId = null) => {
    return ingredientUsages.some(usage => 
      usage.item.id === parseInt(itemId) && 
      usage.ingredient.id === parseInt(ingredientId) &&
      usage.id !== excludeId // Exclude current record when editing
    );
  };

  const getExistingUsage = (itemId, ingredientId) => {
    return ingredientUsages.find(usage => 
      usage.item.id === parseInt(itemId) && 
      usage.ingredient.id === parseInt(ingredientId)
    );
  };

  const handleAddUsage = () => {
    setEditMode(false);
    setCurrentUsage({
      item_id: '',
      ingredient_id: '',
      quantity_per_item: ''
    });
    setShowModal(true);
  };

  const handleEditUsage = (usage) => {
    setEditMode(true);
    setCurrentUsage({
      id: usage.id,
      item_id: usage.item.id,
      ingredient_id: usage.ingredient.id,
      quantity_per_item: usage.quantity_per_item
    });
    setShowModal(true);
  };

  const handleSaveUsage = async () => {
    setLoading(true);
    setError('');

    // Check for duplicate (only for new entries or when changing item/ingredient)
    if (!editMode || 
        (editMode && (
          currentUsage.item_id !== getExistingUsage(currentUsage.item_id, currentUsage.ingredient_id)?.item.id ||
          currentUsage.ingredient_id !== getExistingUsage(currentUsage.item_id, currentUsage.ingredient_id)?.ingredient.id
        ))
    ) {
      if (isDuplicateUsage(currentUsage.item_id, currentUsage.ingredient_id, editMode ? currentUsage.id : null)) {
        const existing = getExistingUsage(currentUsage.item_id, currentUsage.ingredient_id);
        setError(`This item already uses this ingredient. Please edit the existing entry instead.`);
        setLoading(false);
        return;
      }
    }

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/ingredient-usages/${currentUsage.id}`
        : `${API_BASE_URL}/api/ingredient-usages`;
      
      const method = editMode ? 'PUT' : 'POST';

      const response = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify({
          item_id: parseInt(currentUsage.item_id),
          ingredient_id: parseInt(currentUsage.ingredient_id),
          quantity_per_item: parseFloat(currentUsage.quantity_per_item)
        })
      });

      const data = await response.json();

      if (response.ok) {
        setShowModal(false);
        fetchIngredientUsages();
        setError('');
      } else {
        setError(data.message || 'Failed to save ingredient usage');
      }
    } catch (err) {
      setError('Error saving ingredient usage: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUsage = async (id) => {
    if (!window.confirm('Are you sure you want to delete this ingredient usage?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchIngredientUsages();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete ingredient usage');
      }
    } catch (err) {
      alert('Error deleting ingredient usage: ' + err.message);
    }
  };

  const getIngredientUnit = (ingredientId) => {
    const ingredient = ingredients.find(ing => ing.id === parseInt(ingredientId));
    return ingredient ? ingredient.unit : '';
  };

  const getAvailableIngredientsForItem = (itemId) => {
    if (!itemId) return ingredients;
    
    // Filter out ingredients that are already used by this item (except in edit mode for current ingredient)
    return ingredients.filter(ingredient => {
      const isUsed = ingredientUsages.some(usage => 
        usage.item.id === parseInt(itemId) && 
        usage.ingredient.id === ingredient.id &&
        (!editMode || usage.id !== currentUsage.id)
      );
      return !isUsed;
    });
  };

  const getAvailableItemsForIngredient = (ingredientId) => {
    if (!ingredientId) return items;
    
    // Filter out items that already use this ingredient (except in edit mode for current item)
    return items.filter(item => {
      const isUsed = ingredientUsages.some(usage => 
        usage.ingredient.id === parseInt(ingredientId) && 
        usage.item.id === item.id &&
        (!editMode || usage.id !== currentUsage.id)
      );
      return !isUsed;
    });
  };

  const handleItemChange = (itemId) => {
    setCurrentUsage({
      ...currentUsage,
      item_id: itemId,
      // If changing item, we might need to clear ingredient if it's no longer available
      ingredient_id: itemId ? currentUsage.ingredient_id : ''
    });
  };

  const handleIngredientChange = (ingredientId) => {
    setCurrentUsage({
      ...currentUsage,
      ingredient_id: ingredientId,
      // If changing ingredient, we might need to clear item if it's no longer available
      item_id: ingredientId ? currentUsage.item_id : ''
    });
  };

  // Check if current combination would be a duplicate
  const isCurrentCombinationDuplicate = () => {
    if (!currentUsage.item_id || !currentUsage.ingredient_id) return false;
    
    return isDuplicateUsage(currentUsage.item_id, currentUsage.ingredient_id, editMode ? currentUsage.id : null);
  };

  const stockStatus = (ingredient) => {
    return ingredient.quantity <= ingredient.minimum_stock_level 
      ? { bg: '#fee2e2', text: '#991b1b', label: 'Low Stock' }
      : { bg: '#dcfce7', text: '#166534', label: 'In Stock' };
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
          <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700' }}>Ingredient Usage</h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage how ingredients are used in menu items</p>
        </div>
        <button
          onClick={handleAddUsage}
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
          <Plus size={18} /> Add Usage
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

      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}>
        {loading && ingredientUsages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading ingredient usages...
          </div>
        ) : ingredientUsages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            No ingredient usages found. Add your first usage!
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Menu Item</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Ingredient</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Quantity per Item</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Current Stock</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ingredientUsages.map((usage) => {
                  const status = stockStatus(usage.ingredient);
                  
                  return (
                    <tr key={usage.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '16px', fontWeight: '600', color: '#1f2937' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Utensils size={16} color="#6b7280" />
                          {usage.item.name}
                        </div>
                      </td>
                      <td style={{ padding: '16px', color: '#1f2937' }}>
                        {usage.ingredient.name}
                      </td>
                      <td style={{ padding: '16px', color: '#6b7280' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Scale size={16} color="#6b7280" />
                          {usage.quantity_per_item} {usage.ingredient.unit}
                        </div>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: '600' }}>
                            {usage.ingredient.quantity} {usage.ingredient.unit}
                          </span>
                          <span style={{
                            padding: '2px 8px',
                            background: status.bg,
                            color: status.text,
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            {status.label}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleEditUsage(usage)}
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
                          onClick={() => handleDeleteUsage(usage.id)}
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        show={showModal}
        onClose={() => setShowModal(false)}
        title={editMode ? 'Edit Ingredient Usage' : 'Add New Ingredient Usage'}
      >
        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Menu Item *
            </label>
            <select
              value={currentUsage.item_id}
              onChange={(e) => handleItemChange(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">Select Menu Item</option>
              {getAvailableItemsForIngredient(currentUsage.ingredient_id).map(item => (
                <option key={item.id} value={item.id}>
                  {item.name} (${(item.price_dine_in / 100).toFixed(2)})
                </option>
              ))}
            </select>
            {currentUsage.item_id && getAvailableItemsForIngredient(currentUsage.ingredient_id).length === 0 && (
              <div style={{
                marginTop: '8px',
                padding: '8px 12px',
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px',
                color: '#92400e'
              }}>
                <AlertTriangle size={14} />
                No available items for selected ingredient
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Ingredient *
            </label>
            <select
              value={currentUsage.ingredient_id}
              onChange={(e) => handleIngredientChange(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">Select Ingredient</option>
              {getAvailableIngredientsForItem(currentUsage.item_id).map(ingredient => {
                const status = stockStatus(ingredient);
                return (
                  <option key={ingredient.id} value={ingredient.id}>
                    {ingredient.name} ({ingredient.quantity} {ingredient.unit}) - {status.label}
                  </option>
                );
              })}
            </select>
            {currentUsage.ingredient_id && getAvailableIngredientsForItem(currentUsage.item_id).length === 0 && (
              <div style={{
                marginTop: '8px',
                padding: '8px 12px',
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px',
                color: '#92400e'
              }}>
                <AlertTriangle size={14} />
                No available ingredients for selected item
              </div>
            )}
          </div>

          {isCurrentCombinationDuplicate() && (
            <div style={{
              padding: '12px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertTriangle size={16} color="#dc2626" />
              <div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#dc2626' }}>
                  Duplicate Entry Found
                </div>
                <div style={{ fontSize: '12px', color: '#dc2626' }}>
                  This item already uses this ingredient. Please edit the existing entry instead.
                </div>
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Quantity per Item *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="number"
                step="0.01"
                value={currentUsage.quantity_per_item}
                onChange={(e) => setCurrentUsage({ ...currentUsage, quantity_per_item: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
                placeholder="0.00"
              />
              {currentUsage.ingredient_id && (
                <span style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#6b7280',
                  fontSize: '14px'
                }}>
                  {getIngredientUnit(currentUsage.ingredient_id)}
                </span>
              )}
            </div>
          </div>

          {currentUsage.item_id && currentUsage.ingredient_id && currentUsage.quantity_per_item && !isCurrentCombinationDuplicate() && (
            <div style={{
              padding: '12px',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '6px'
            }}>
              <div style={{ fontSize: '14px', color: '#166534' }}>
                <strong>Usage Summary:</strong> Each {items.find(item => item.id === parseInt(currentUsage.item_id))?.name} 
                will use {currentUsage.quantity_per_item} {getIngredientUnit(currentUsage.ingredient_id)} of{' '}
                {ingredients.find(ing => ing.id === parseInt(currentUsage.ingredient_id))?.name}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button
            onClick={handleSaveUsage}
            disabled={loading || isCurrentCombinationDuplicate() || !currentUsage.item_id || !currentUsage.ingredient_id || !currentUsage.quantity_per_item}
            style={{
              flex: 1,
              padding: '12px',
              background: (loading || isCurrentCombinationDuplicate() || !currentUsage.item_id || !currentUsage.ingredient_id || !currentUsage.quantity_per_item) 
                ? '#9ca3af' 
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: (loading || isCurrentCombinationDuplicate() || !currentUsage.item_id || !currentUsage.ingredient_id || !currentUsage.quantity_per_item) 
                ? 'not-allowed' 
                : 'pointer'
            }}
          >
            {loading ? 'Saving...' : (editMode ? 'Update' : 'Add') + ' Usage'}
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

export default IngredientUsage;