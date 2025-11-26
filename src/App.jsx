import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TableManagement from './pages/TableManagement';
import MenuItems from './pages/MenuItems';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';
import KitchenDisplay from './pages/KitchenDisplay';
import Kitchens from './pages/Kitchens';
import Customers from './pages/Customers';
import Billing from './pages/Billing';
import Employees from './pages/Employees';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import './styles/custom.css';
import Categories from './pages/Categories';
import Ingredients from './pages/Ingredients';
import Suppliers from './pages/Suppliers';
import StockEntries from './pages/StockEntries';
import IngredientUsage from './pages/IngredientUsage';
import POSSystem from './pages/POSSystem';
import Predictions from './pages/Predictions';
import KitchenMonitoring from './pages/KitchenMonitoring';

// Token Manager - Import from Login if it's exported, or define here
const TokenManager = {
  getToken: () => sessionStorage.getItem('auth_token'),
  getAuthHeaders: () => ({
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${TokenManager.getToken()}`
  }),
  getUserData: () => {
    const data = sessionStorage.getItem('user_data');
    return data ? JSON.parse(data) : null;
  },
  removeToken: () => {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('user_data');
  },
  isAuthenticated: () => {
    return !!TokenManager.getToken();
  }
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check for existing token on app mount and page refresh
  useEffect(() => {
    const restoreSession = () => {
      try {
        const token = TokenManager.getToken();
        const userData = TokenManager.getUserData();

        if (token && userData) {
          console.log('✅ Session restored from storage');
          console.log('Token found:', token.substring(0, 20) + '...');
          console.log('User:', userData);
          setUser(userData);
          setIsLoggedIn(true);
        } else {
          console.log('❌ No valid session found');
          setIsLoggedIn(false);
          setUser(null);
        }
      } catch (err) {
        console.error('Error restoring session:', err);
        setIsLoggedIn(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const handleLogin = (credentials) => {
    console.log('🔓 User logged in:', credentials);
    setUser(credentials);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    console.log('🔐 User logged out');
    TokenManager.removeToken();
    setIsLoggedIn(false);
    setUser(null);
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#f8fafc',
        fontSize: '18px',
        color: '#64748b',
        fontWeight: '600'
      }}>
        Restoring session...
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar
          userRole={user?.role}
          onLogout={handleLogout}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
        />
        <div style={{
          marginLeft: sidebarCollapsed ? '80px' : '260px',
          flex: 1,
          padding: '32px',
          background: '#f9fafb',
          transition: 'margin-left 0.3s ease',
          minHeight: '100vh'
        }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tables" element={<TableManagement />} />
            <Route path="/menu/items" element={<MenuItems />} />
            <Route path="/menu/categories" element={<Categories />} />
            <Route path="/menu/ingredients" element={<Ingredients />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/inv/suppliers" element={<Suppliers />} />
            <Route path="/inv/stockentries" element={<StockEntries />} />
            <Route path="/inv/usage" element={<IngredientUsage />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/possystem" element={<POSSystem />} />
            <Route path="/kitchensdisplay" element={<KitchenDisplay />} />
            <Route path="/kitchens" element={<Kitchens />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/predictions" element={<Predictions />} />
            <Route path="/kitchenmonitor" element={<KitchenMonitoring />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;