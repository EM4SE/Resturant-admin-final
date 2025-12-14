import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, X, Image as ImageIcon, ChevronDown, ChevronRight, Utensils, Scale, Calculator, Lightbulb, Search, Filter, Download, RefreshCw } from 'lucide-react';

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

// Modal Component
const Modal = ({ show, onClose, title, children, wide = false }) => {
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
        maxWidth: wide ? '900px' : '500px',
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

const MenuItems = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [kitchens, setKitchens] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [ingredientUsages, setIngredientUsages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [expandedItems, setExpandedItems] = useState(new Set());
  const [showPriceSuggestions, setShowPriceSuggestions] = useState(false);

  // Optimization states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedKitchen, setSelectedKitchen] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [dataLoaded, setDataLoaded] = useState(false);

  const [currentItem, setCurrentItem] = useState({
    name: '',
    description: '',
    category_id: '',
    kitchen_id: '',
    price_dine_in: '',
    price_takeaway: '',
    price_delivery: '',
    status: 'active',
    image_url: '',
    image_file: null,
    ingredient_usages: []
  });

  // Memoized data fetchers
  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items`);
      const data = await response.json();
      if (response.ok) {
        setItems(data.items || []);
      } else {
        setError(data.message || 'Failed to fetch items');
      }
    } catch (err) {
      setError('Error fetching items: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/categories`);
      const data = await response.json();
      if (response.ok) {
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  }, []);

  const fetchKitchens = useCallback(async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/kitchens`);
      const data = await response.json();
      if (response.ok) {
        setKitchens(data.kitchens || []);
      }
    } catch (err) {
      console.error('Error fetching kitchens:', err);
    }
  }, []);

  const fetchIngredients = useCallback(async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredients`);
      const data = await response.json();
      if (response.ok) {
        setIngredients(data.ingredients || []);
      }
    } catch (err) {
      console.error('Error fetching ingredients:', err);
    }
  }, []);

  const fetchIngredientUsages = useCallback(async () => {
    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages`);
      const data = await response.json();
      if (response.ok) {
        setIngredientUsages(data.ingredient_usages || []);
      }
    } catch (err) {
      console.error('Error fetching ingredient usages:', err);
    }
  }, []);

  // Load all data in parallel
  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([
        fetchItems(),
        fetchCategories(),
        fetchKitchens(),
        fetchIngredients(),
        fetchIngredientUsages()
      ]);
      setDataLoaded(true);
    } catch (err) {
      setError('Failed to load data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchItems, fetchCategories, fetchKitchens, fetchIngredients, fetchIngredientUsages]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Memoized filtered items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || item.category.id.toString() === selectedCategory;
      const matchesKitchen = !selectedKitchen || item.kitchen.id.toString() === selectedKitchen;
      const matchesStatus = !selectedStatus || item.status === selectedStatus;

      return matchesSearch && matchesCategory && matchesKitchen && matchesStatus;
    });
  }, [items, searchTerm, selectedCategory, selectedKitchen, selectedStatus]);

  const toggleItemExpansion = useCallback((itemId) => {
    setExpandedItems(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(itemId)) {
        newExpanded.delete(itemId);
      } else {
        newExpanded.add(itemId);
      }
      return newExpanded;
    });
  }, []);

  const getIngredientUsagesForItem = useCallback((itemId) => {
    return ingredientUsages.filter(usage => usage.item.id === itemId);
  }, [ingredientUsages]);

  const calculateItemCost = useCallback((itemId) => {
    const usages = getIngredientUsagesForItem(itemId);
    return usages.reduce((total, usage) => {
      const baseCostPerUnit = 2.5;
      return total + (usage.quantity_per_item * baseCostPerUnit);
    }, 0);
  }, [getIngredientUsagesForItem]);

  const calculateCurrentItemCost = useCallback((ingredientUsages) => {
    return ingredientUsages.reduce((total, usage) => {
      const baseCostPerUnit = 2.5;
      return total + (usage.quantity * baseCostPerUnit);
    }, 0);
  }, []);

  const suggestPrices = useCallback((cost) => {
    const basePrice = cost * 3;
    const premiumPrice = cost * 4;
    const budgetPrice = cost * 2.2;

    return {
      dine_in: premiumPrice,
      takeaway: basePrice,
      delivery: basePrice * 1.1,
      cost: cost,
      markup_3x: basePrice,
      markup_4x: premiumPrice
    };
  }, []);

  const getStockStatus = useCallback((ingredient) => {
    if (ingredient.quantity <= ingredient.minimum_stock_level) {
      return { bg: '#fee2e2', text: '#991b1b', label: 'Low Stock' };
    }
    return { bg: '#dcfce7', text: '#166534', label: 'In Stock' };
  }, []);

  const handleAddItem = useCallback(() => {
    setEditMode(false);
    setImagePreview('');
    setShowPriceSuggestions(false);
    setCurrentItem({
      name: '',
      description: '',
      category_id: categories[0]?.id || '',
      kitchen_id: kitchens[0]?.id || '',
      price_dine_in: '',
      price_takeaway: '',
      price_delivery: '',
      status: 'active',
      image_url: '',
      image_file: null,
      ingredient_usages: []
    });
    setShowModal(true);
  }, [categories, kitchens]);

  const handleEditItem = useCallback((item) => {
    setEditMode(true);
    setImagePreview(item.image_url || '');
    setShowPriceSuggestions(false);

    const existingUsages = getIngredientUsagesForItem(item.id).map(usage => ({
      ingredient_id: usage.ingredient.id,
      ingredient_name: usage.ingredient.name,
      quantity: usage.quantity_per_item,
      unit: usage.ingredient.unit
    }));

    setCurrentItem({
      id: item.id,
      name: item.name,
      description: item.description,
      category_id: item.category.id,
      kitchen_id: item.kitchen.id,
      price_dine_in: item.price_dine_in,
      price_takeaway: item.price_takeaway,
      price_delivery: item.price_delivery,
      status: item.status,
      image_url: item.image_url || '',
      image_file: null,
      ingredient_usages: existingUsages
    });
    setShowModal(true);
  }, [getIngredientUsagesForItem]);

  const handleAddIngredientUsage = useCallback(() => {
    setCurrentItem(prev => ({
      ...prev,
      ingredient_usages: [
        ...prev.ingredient_usages,
        { ingredient_id: '', ingredient_name: '', quantity: '', unit: '' }
      ]
    }));
  }, []);

  const handleRemoveIngredientUsage = useCallback((index) => {
    setCurrentItem(prev => ({
      ...prev,
      ingredient_usages: prev.ingredient_usages.filter((_, i) => i !== index)
    }));
  }, []);

  const handleIngredientUsageChange = useCallback((index, field, value) => {
    setCurrentItem(prev => {
      const newUsages = [...prev.ingredient_usages];

      if (field === 'ingredient_id') {
        const selectedIngredient = ingredients.find(ing => ing.id === parseInt(value));
        newUsages[index] = {
          ...newUsages[index],
          ingredient_id: value,
          ingredient_name: selectedIngredient ? selectedIngredient.name : '',
          unit: selectedIngredient ? selectedIngredient.unit : ''
        };
      } else {
        newUsages[index] = {
          ...newUsages[index],
          [field]: value
        };
      }

      return {
        ...prev,
        ingredient_usages: newUsages
      };
    });
  }, [ingredients]);

  const calculateAndSuggestPrices = useCallback(() => {
    const cost = calculateCurrentItemCost(currentItem.ingredient_usages);
    const suggestedPrices = suggestPrices(cost);
    setShowPriceSuggestions(true);

    setCurrentItem(prev => ({
      ...prev,
      price_dine_in: prev.price_dine_in || suggestedPrices.dine_in.toFixed(2),
      price_takeaway: prev.price_takeaway || suggestedPrices.takeaway.toFixed(2),
      price_delivery: prev.price_delivery || suggestedPrices.delivery.toFixed(2)
    }));

    return suggestedPrices;
  }, [currentItem.ingredient_usages, calculateCurrentItemCost, suggestPrices]);

  const applySuggestedPrice = useCallback((type, price) => {
    setCurrentItem(prev => ({
      ...prev,
      [type]: price.toFixed(2)
    }));
  }, []);

  const handleRemoveImage = useCallback(() => {
    setImagePreview('');
    setCurrentItem(prev => ({
      ...prev,
      image_url: '',
      image_file: null
    }));
  }, []);

  const handleImageSelect = useCallback(async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, WebP, or GIF)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);

    setCurrentItem(prev => ({
      ...prev,
      image_file: file
    }));
    setError('');
  }, []);

  const uploadImage = useCallback(async (file) => {
    if (!file) return null;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = TokenManager.getToken();
      const response = await fetch(`${API_BASE_URL}/api/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        return data.image_url;
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to upload image');
        return null;
      }
    } catch (err) {
      setError('Error uploading image: ' + err.message);
      return null;
    } finally {
      setUploadingImage(false);
    }
  }, []);

  const handleSaveItem = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      let imagePath = currentItem.image_url;

      if (currentItem.image_file) {
        imagePath = await uploadImage(currentItem.image_file);
        if (!imagePath) {
          setLoading(false);
          return;
        }
      }

      const url = editMode
        ? `${API_BASE_URL}/api/items/${currentItem.id}`
        : `${API_BASE_URL}/api/items`;

      const method = editMode ? 'PUT' : 'POST';

      const itemResponse = await TokenManager.authenticatedFetch(url, {
        method: method,
        body: JSON.stringify({
          name: currentItem.name,
          description: currentItem.description,
          category_id: parseInt(currentItem.category_id),
          kitchen_id: parseInt(currentItem.kitchen_id),
          price_dine_in: parseFloat(currentItem.price_dine_in),
          price_takeaway: parseFloat(currentItem.price_takeaway),
          price_delivery: parseFloat(currentItem.price_delivery),
          status: currentItem.status,
          image_url: imagePath
        })
      });

      const itemData = await itemResponse.json();

      if (itemResponse.ok) {
        const itemId = editMode ? currentItem.id : itemData.item.id;

        if (currentItem.ingredient_usages.length > 0) {
          if (editMode) {
            const existingUsages = getIngredientUsagesForItem(itemId);
            for (const usage of existingUsages) {
              await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages/${usage.id}`, {
                method: 'DELETE'
              });
            }
          }

          for (const usage of currentItem.ingredient_usages) {
            if (usage.ingredient_id && usage.quantity) {
              await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/ingredient-usages`, {
                method: 'POST',
                body: JSON.stringify({
                  item_id: itemId,
                  ingredient_id: parseInt(usage.ingredient_id),
                  quantity_per_item: parseFloat(usage.quantity)
                })
              });
            }
          }
        }

        setShowModal(false);
        setImagePreview('');
        fetchItems();
        fetchIngredientUsages();
        setError('');
      } else {
        setError(itemData.message || 'Failed to save item');
      }
    } catch (err) {
      setError('Error saving item: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [currentItem, editMode, uploadImage, getIngredientUsagesForItem, fetchItems, fetchIngredientUsages]);

  const handleDeleteItem = useCallback(async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;

    try {
      const response = await TokenManager.authenticatedFetch(`${API_BASE_URL}/api/items/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchItems();
        fetchIngredientUsages();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete item');
      }
    } catch (err) {
      alert('Error deleting item: ' + err.message);
    }
  }, [fetchItems, fetchIngredientUsages]);

  const getStatusColor = useCallback((status) => {
    return status === 'active'
      ? { bg: '#dcfce7', text: '#166534' }
      : { bg: '#fee2e2', text: '#991b1b' };
  }, []);

  const clearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedCategory('');
    setSelectedKitchen('');
    setSelectedStatus('');
  }, []);

  const currentCost = useMemo(() =>
    calculateCurrentItemCost(currentItem.ingredient_usages),
    [currentItem.ingredient_usages, calculateCurrentItemCost]
  );

  const suggestedPrices = useMemo(() =>
    suggestPrices(currentCost),
    [currentCost, suggestPrices]
  );

  const stats = useMemo(() => {
    const totalItems = items.length;
    const activeItems = items.filter(item => item.status === 'active').length;
    const itemsWithIngredients = items.filter(item =>
      getIngredientUsagesForItem(item.id).length > 0
    ).length;

    return { totalItems, activeItems, itemsWithIngredients };
  }, [items, getIngredientUsagesForItem]);

  if (loading && !dataLoaded) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '400px',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <RefreshCw size={32} className="animate-spin" color="#3b82f6" />
        <div style={{ color: '#6b7280', fontSize: '16px' }}>Loading menu data...</div>
      </div>
    );
  }

  return (
    <div>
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
          <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700' }}>Menu Items</h1>
          <p style={{ margin: 0, color: '#6b7280' }}>Manage your restaurant menu, pricing, and ingredient usage</p>
        </div>
        <button
          onClick={handleAddItem}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minHeight: '44px'
          }}
        >
          <Plus size={18} /> Add Menu Item
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
            {stats.totalItems}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>Total Items</div>
        </div>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#059669' }}>
            {stats.activeItems}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>Active Items</div>
        </div>
        <div style={{
          background: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#3b82f6' }}>
            {stats.itemsWithIngredients}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>With Ingredients</div>
        </div>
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

      {/* Filters Section */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <Filter size={18} color="#6b7280" />
          <span style={{ fontWeight: '600', color: '#374151' }}>Filters</span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          alignItems: 'end'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Search Items
            </label>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9ca3af'
              }} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or description..."
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Kitchen
            </label>
            <select
              value={selectedKitchen}
              onChange={(e) => setSelectedKitchen(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">All Kitchens</option>
              {kitchens.map(kitchen => (
                <option key={kitchen.id} value={kitchen.id}>{kitchen.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={clearFilters}
              style={{
                padding: '10px 16px',
                background: '#e5e7eb',
                color: '#374151',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <X size={16} /> Clear
            </button>
            <button
              onClick={loadAllData}
              style={{
                padding: '10px 16px',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#6b7280', fontSize: '14px' }}>
          Showing {filteredItems.length} of {items.length} items
        </div>
        {filteredItems.length > 0 && (
          <button
            style={{
              padding: '8px 12px',
              background: '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Download size={14} /> Export
          </button>
        )}
      </div>

      {/* Items Table */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 16px', display: 'block' }} />
            Loading items...
          </div>
        ) : filteredItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#6b7280' }}>
            <Utensils size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>No items found</div>
            <div style={{ fontSize: '14px' }}>
              {items.length === 0 ? 'No menu items available.' : 'No items match your filters.'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', background: '#f8fafc' }}>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '40px' }}></th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '80px' }}>Image</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', minWidth: '200px' }}>Item Details</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '120px' }}>Category</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '120px' }}>Kitchen</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '100px' }}>Pricing</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '140px' }}>Ingredients</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: '600', color: '#374151', width: '100px' }}>Status</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontWeight: '600', color: '#374151', width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const statusColor = getStatusColor(item.status);
                  const itemUsages = getIngredientUsagesForItem(item.id);
                  const isExpanded = expandedItems.has(item.id);
                  const estimatedCost = calculateItemCost(item.id);
                  const profitMargin = item.price_dine_in > 0 ? ((item.price_dine_in - estimatedCost) / item.price_dine_in * 100).toFixed(1) : 0;

                  return (
                    <React.Fragment key={item.id}>
                      <tr style={{ borderBottom: '1px solid #e5e7eb', background: isExpanded ? '#f8fafc' : 'white' }}>
                        <td style={{ padding: '16px' }}>
                          <button
                            onClick={() => toggleItemExpansion(item.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '4px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: '4px',
                              color: '#6b7280'
                            }}
                          >
                            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>
                        <td style={{ padding: '16px' }}>
                          {item.image_url ? (
                            <img
                              src={`http://localhost:8000${item.image_url}`}
                              alt={item.name}
                              style={{
                                width: '60px',
                                height: '60px',
                                borderRadius: '8px',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <div style={{
                              width: '60px',
                              height: '60px',
                              borderRadius: '8px',
                              background: '#e5e7eb',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              <ImageIcon size={24} color="#9ca3af" />
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                            {item.name}
                          </div>
                          {item.description && (
                            <div style={{
                              fontSize: '13px',
                              color: '#6b7280',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}>
                              {item.description}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '16px', color: '#6b7280', fontWeight: '500' }}>
                          {item.category.name}
                        </td>
                        <td style={{ padding: '16px', color: '#6b7280', fontWeight: '500' }}>
                          {item.kitchen.name}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ fontWeight: '600', color: '#1f2937' }}>
                            ${(item.price_dine_in / 100).toFixed(2)}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>
                            Takeaway: ${(item.price_takeaway / 100).toFixed(2)}
                          </div>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Utensils size={16} />
                            <span style={{ fontSize: '14px' }}>
                              {itemUsages.length} ingredient{itemUsages.length !== 1 ? 's' : ''}
                            </span>
                            {itemUsages.length > 0 && (
                              <span style={{
                                padding: '2px 6px',
                                background: '#dbeafe',
                                color: '#1e40af',
                                borderRadius: '4px',
                                fontSize: '11px',
                                fontWeight: '600'
                              }}>
                                ${estimatedCost.toFixed(2)} cost
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span style={{
                            padding: '6px 12px',
                            background: statusColor.bg,
                            color: statusColor.text,
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            textTransform: 'capitalize'
                          }}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ padding: '16px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button
                              onClick={() => handleEditItem(item)}
                              style={{
                                padding: '8px',
                                background: '#dbeafe',
                                color: '#1e40af',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                              title="Edit item"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              style={{
                                padding: '8px',
                                background: '#fee2e2',
                                color: '#991b1b',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                              title="Delete item"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && itemUsages.length > 0 && (
                        <tr>
                          <td colSpan="9" style={{ padding: '0', background: '#f8fafc' }}>
                            <div style={{ padding: '20px 20px 20px 80px', borderBottom: '1px solid #e5e7eb' }}>
                              <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#374151' }}>
                                  Ingredient Composition & Cost Analysis
                                </h4>
                                <div style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#6b7280' }}>
                                  <span>Estimated Cost: <strong>${estimatedCost.toFixed(2)}</strong></span>
                                  <span>Dine-In Price: <strong>${(item.price_dine_in / 100).toFixed(2)}</strong></span>
                                  <span>Profit Margin: <strong style={{
                                    color: profitMargin >= 30 ? '#059669' : profitMargin >= 20 ? '#d97706' : '#dc2626'
                                  }}>
                                    {profitMargin}%
                                  </strong></span>
                                </div>
                              </div>

                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                                gap: '12px'
                              }}>
                                {itemUsages.map((usage) => {
                                  const stockStatus = getStockStatus(usage.ingredient);
                                  return (
                                    <div key={usage.id} style={{
                                      padding: '16px',
                                      background: 'white',
                                      border: '1px solid #e5e7eb',
                                      borderRadius: '8px',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center'
                                    }}>
                                      <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937', marginBottom: '4px' }}>
                                          {usage.ingredient.name}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#6b7280' }}>
                                          <Scale size={12} />
                                          {usage.quantity_per_item} {usage.ingredient.unit} per item
                                        </div>
                                      </div>
                                      <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                                          Stock: {usage.ingredient.quantity} {usage.ingredient.unit}
                                        </div>
                                        <span style={{
                                          padding: '4px 8px',
                                          background: stockStatus.bg,
                                          color: stockStatus.text,
                                          borderRadius: '4px',
                                          fontSize: '12px',
                                          fontWeight: '600'
                                        }}>
                                          {stockStatus.label}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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
        title={editMode ? 'Edit Menu Item' : 'Add New Menu Item'}
        wide={true}
      >
        <div style={{ display: 'grid', gap: '24px' }}>
          {/* Basic Information Section */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '20px',
            paddingBottom: '20px',
            borderBottom: '1px solid #e5e7eb'
          }}>
            {/* Left Column */}
            <div>
              <h4 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
                Basic Information
              </h4>

              <div style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Item Name *
                  </label>
                  <input
                    type="text"
                    value={currentItem.name}
                    onChange={(e) => setCurrentItem({ ...currentItem, name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '48px'
                    }}
                    placeholder="e.g., Grilled Chicken"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Description
                  </label>
                  <textarea
                    value={currentItem.description}
                    onChange={(e) => setCurrentItem({ ...currentItem, description: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '100px',
                      resize: 'vertical'
                    }}
                    placeholder="Brief description of the item..."
                  />
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div>
              <h4 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
                Category & Kitchen
              </h4>

              <div style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Category *
                  </label>
                  <select
                    value={currentItem.category_id}
                    onChange={(e) => setCurrentItem({ ...currentItem, category_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '48px'
                    }}
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Kitchen *
                  </label>
                  <select
                    value={currentItem.kitchen_id}
                    onChange={(e) => setCurrentItem({ ...currentItem, kitchen_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '48px'
                    }}
                  >
                    <option value="">Select Kitchen</option>
                    {kitchens.map(kitchen => (
                      <option key={kitchen.id} value={kitchen.id}>{kitchen.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                    Status
                  </label>
                  <select
                    value={currentItem.status}
                    onChange={(e) => setCurrentItem({ ...currentItem, status: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '48px'
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Ingredient Usage Section */}
          <div style={{ paddingBottom: '20px', borderBottom: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#374151' }}>
                Ingredient Usage
              </h4>
              <button
                type="button"
                onClick={handleAddIngredientUsage}
                style={{
                  padding: '10px 16px',
                  background: '#10b981',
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
                <Plus size={16} /> Add Ingredient
              </button>
            </div>

            {currentItem.ingredient_usages.length === 0 ? (
              <div style={{
                padding: '40px 20px',
                textAlign: 'center',
                background: '#f9fafb',
                border: '2px dashed #d1d5db',
                borderRadius: '8px',
                color: '#6b7280'
              }}>
                <Utensils size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>No ingredients added</div>
                <div style={{ fontSize: '14px' }}>
                  Add ingredients to calculate cost and get price suggestions
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {currentItem.ingredient_usages.map((usage, index) => (
                  <div key={index} style={{
                    padding: '16px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    background: '#fafafa'
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                          Ingredient
                        </label>
                        <select
                          value={usage.ingredient_id}
                          onChange={(e) => handleIngredientUsageChange(index, 'ingredient_id', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            fontSize: '14px',
                            minHeight: '44px'
                          }}
                        >
                          <option value="">Select Ingredient</option>
                          {ingredients.map(ingredient => (
                            <option key={ingredient.id} value={ingredient.id}>
                              {ingredient.name} ({ingredient.quantity} {ingredient.unit} in stock)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                          Quantity
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={usage.quantity}
                          onChange={(e) => handleIngredientUsageChange(index, 'quantity', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            fontSize: '14px',
                            minHeight: '44px'
                          }}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                          Unit
                        </label>
                        <input
                          type="text"
                          value={usage.unit}
                          readOnly
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            fontSize: '14px',
                            minHeight: '44px',
                            background: '#f3f4f6',
                            color: '#6b7280'
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredientUsage(index)}
                        style={{
                          padding: '10px',
                          background: '#fee2e2',
                          color: '#dc2626',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          minHeight: '44px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {currentItem.ingredient_usages.length > 0 && (
              <div style={{ marginTop: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={calculateAndSuggestPrices}
                  style={{
                    padding: '12px 20px',
                    background: '#3b82f6',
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
                  <Calculator size={16} /> Calculate Cost & Suggest Prices
                </button>

                <div style={{
                  flex: 1,
                  padding: '12px 16px',
                  background: '#f0f9ff',
                  borderRadius: '8px',
                  border: '1px solid #bae6fd',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <Scale size={16} color="#0369a1" />
                  <div style={{ fontSize: '14px', color: '#0369a1', fontWeight: '600' }}>
                    Estimated Cost: ${currentCost.toFixed(2)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Price Suggestions Section */}
          {showPriceSuggestions && currentItem.ingredient_usages.length > 0 && (
            <div style={{
              padding: '20px',
              background: '#fffbeb',
              border: '1px solid #fcd34d',
              borderRadius: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <Lightbulb size={18} color="#d97706" />
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#92400e' }}>
                  Smart Price Suggestions
                </h4>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
                <div style={{ textAlign: 'center', padding: '16px', background: 'white', borderRadius: '8px', border: '2px solid #e5e7eb' }}>
                  <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>Standard (3x Markup)</div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#059669', marginBottom: '12px' }}>
                    ${suggestedPrices.markup_3x.toFixed(2)}
                  </div>
                  <button
                    type="button"
                    onClick={() => applySuggestedPrice('price_dine_in', suggestedPrices.markup_3x)}
                    style={{
                      padding: '8px 16px',
                      background: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      width: '100%'
                    }}
                  >
                    Apply This Price
                  </button>
                </div>

                <div style={{ textAlign: 'center', padding: '16px', background: 'white', borderRadius: '8px', border: '2px solid #e5e7eb' }}>
                  <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>Premium (4x Markup)</div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#dc2626', marginBottom: '12px' }}>
                    ${suggestedPrices.markup_4x.toFixed(2)}
                  </div>
                  <button
                    type="button"
                    onClick={() => applySuggestedPrice('price_dine_in', suggestedPrices.markup_4x)}
                    style={{
                      padding: '8px 16px',
                      background: '#dc2626',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      width: '100%'
                    }}
                  >
                    Apply This Price
                  </button>
                </div>

                <div style={{ textAlign: 'center', padding: '16px', background: 'white', borderRadius: '8px', border: '2px solid #e5e7eb' }}>
                  <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>Balanced Pricing</div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#d97706', marginBottom: '12px' }}>
                    ${suggestedPrices.dine_in.toFixed(2)}
                  </div>
                  <button
                    type="button"
                    onClick={() => applySuggestedPrice('price_dine_in', suggestedPrices.dine_in)}
                    style={{
                      padding: '8px 16px',
                      background: '#d97706',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      width: '100%'
                    }}
                  >
                    Apply This Price
                  </button>
                </div>
              </div>

              <div style={{ fontSize: '13px', color: '#92400e', lineHeight: '1.5' }}>
                <strong>Note:</strong> Suggested prices based on ${currentCost.toFixed(2)} ingredient cost.
                Takeaway prices are set to standard markup, delivery includes 10% service fee.
              </div>
            </div>
          )}

          {/* Pricing Section */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '20px',
            paddingBottom: '20px',
            borderBottom: '1px solid #e5e7eb'
          }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Dine-In Price ($) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={currentItem.price_dine_in}
                onChange={(e) => setCurrentItem({ ...currentItem, price_dine_in: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  minHeight: '48px'
                }}
                placeholder="0.00"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Takeaway Price ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={currentItem.price_takeaway}
                onChange={(e) => setCurrentItem({ ...currentItem, price_takeaway: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  minHeight: '48px'
                }}
                placeholder="0.00"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Delivery Price ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={currentItem.price_delivery}
                onChange={(e) => setCurrentItem({ ...currentItem, price_delivery: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  minHeight: '48px'
                }}
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Image Section */}
          <div>
            <h4 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: '600', color: '#374151' }}>
              Item Image
            </h4>
            <div style={{ marginBottom: '12px' }}>
              {imagePreview && (
                <div style={{ marginBottom: '12px', position: 'relative' }}>
                  <img 
                    src={`http://localhost:8000${imagePreview}`} 
                    alt="Preview"
                    style={{
                      width: '100%',
                      maxHeight: '200px',
                      borderRadius: '8px',
                      objectFit: 'cover',
                      border: '2px solid #e5e7eb'
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: '#dc2626',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px'
                    }}
                  >
                    ×
                  </button>
                </div>
              )}
              <input
                type="file"
                id="imageInput"
                accept="image/*"
                onChange={handleImageSelect}
                disabled={uploadingImage}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                onClick={() => document.getElementById('imageInput').click()}
                disabled={uploadingImage}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '2px dashed #d1d5db',
                  borderRadius: '6px',
                  background: '#fafafa',
                  cursor: uploadingImage ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: uploadingImage ? '#9ca3af' : '#6b7280',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <ImageIcon size={18} />
                {uploadingImage ? 'Uploading...' : 'Click to select image'}
              </button>
            </div>
            <p style={{ fontSize: '12px', color: '#9ca3af', margin: '8px 0 0' }}>
              Supported formats: JPEG, PNG, WebP, GIF • Max size: 5MB
            </p>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
            <button
              onClick={handleSaveItem}
              disabled={loading || uploadingImage}
              style={{
                flex: 1,
                padding: '16px 24px',
                background: (loading || uploadingImage) ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: (loading || uploadingImage) ? 'not-allowed' : 'pointer',
                minHeight: '56px'
              }}
            >
              {loading ? 'Saving...' : uploadingImage ? 'Uploading Image...' : (editMode ? 'Update' : 'Add') + ' Menu Item'}
            </button>
            <button
              onClick={() => setShowModal(false)}
              disabled={loading || uploadingImage}
              style={{
                flex: 1,
                padding: '16px 24px',
                background: '#e5e7eb',
                color: '#374151',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: (loading || uploadingImage) ? 'not-allowed' : 'pointer',
                minHeight: '56px'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MenuItems;