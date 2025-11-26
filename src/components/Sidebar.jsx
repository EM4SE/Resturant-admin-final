import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, Users, Coffee, Package, ShoppingCart, 
  Utensils, DollarSign, FileText, Settings, LogOut, Menu, X, ChevronDown
} from 'lucide-react';

const Sidebar = ({ userRole, onLogout, collapsed, setCollapsed }) => {
  const [expandedMenu, setExpandedMenu] = React.useState(null);

  const menuItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard', roles: ['admin', 'manager'] },
    { path: '/tables', icon: Coffee, label: 'Table Management', roles: ['admin', 'manager', 'waiter'] },
    { 
      label: 'Menu Items', 
      icon: Utensils, 
      roles: ['admin', 'manager'],
      submenu: [
        { path: '/menu/items', label: 'Items' },
        { path: '/menu/categories', label: 'Categories' },
        { path: '/menu/ingredients', label: 'Ingredients' }
      ]
    },
    { 
      label: 'Inventory', 
      icon: Package, 
      roles: ['admin', 'manager'],
      submenu: [
        { path: '/inventory', label: 'Inventory' },
        { path: '/inv/suppliers', label: 'Suppliers' },
        { path: '/inv/stockentries', label: 'Stock' },
        { path: '/inv/usage', label: 'Ingredient Usage' }
      ]
    },
    { 
      label: 'Kitchen', 
      icon: Utensils, 
      roles: ['admin', 'chef'],
      submenu: [
        { path: '/kitchensdisplay', label: 'Kitchen Display' },
        { path: '/kitchens', label: 'Kitchens' },
        { path: '/kitchenmonitor', label: 'Kitchen Monitoring' }
      ]
    },
    { path: '/orders', icon: ShoppingCart, label: 'Orders', roles: ['admin', 'manager', 'waiter', 'chef'] },
    { path: '/possystem', icon: ShoppingCart, label: 'Pos System', roles: ['admin', 'manager', 'waiter', 'chef'] },
    { path: '/customers', icon: Users, label: 'Customers', roles: ['admin', 'manager'] },
    { path: '/billing', icon: DollarSign, label: 'Billing', roles: ['admin', 'manager', 'cashier'] },
    { path: '/employees', icon: Users, label: 'Employees', roles: ['admin', 'manager'] },
    { path: '/reports', icon: FileText, label: 'Reports', roles: ['admin', 'manager'] },
    { path: '/predictions', icon: FileText, label: 'Predictions', roles: ['admin', 'manager'] },
    { path: '/settings', icon: Settings, label: 'Settings', roles: ['admin'] }
  ];

  const filteredMenu = menuItems.filter(item => item.roles.includes(userRole));

  const toggleSubmenu = (label) => {
    setExpandedMenu(expandedMenu === label ? null : label);
  };

  // Enhanced logout handler with token cleanup
  const handleLogout = async () => {
    try {
      const API_BASE_URL = 'http://127.0.0.1:8000';
      const token = sessionStorage.getItem('auth_token');
      
      // Call backend logout endpoint if token exists
      if (token) {
        const response = await fetch(`${API_BASE_URL}/api/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          console.log('✅ Logout successful');
        } else {
          console.warn('Logout response not ok, but clearing tokens anyway');
        }
      }
    } catch (err) {
      console.error('Logout error:', err.message);
    } finally {
      // Always clear tokens from sessionStorage regardless of API response
      sessionStorage.removeItem('auth_token');
      sessionStorage.removeItem('user_data');
      
      console.log('🔒 Tokens cleared from sessionStorage');
      
      // Call the parent's onLogout callback
      if (onLogout) {
        onLogout();
      }
    }
  };

  return (
    <div 
      className="sidebar"
      style={{
        width: collapsed ? '80px' : '260px',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        boxShadow: '4px 0 20px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1000,
        transition: 'width 0.3s ease'
      }}
    >
      <div style={{
        padding: '24px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between'
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Utensils size={32} color="#667eea" />
            <span style={{ color: 'white', fontSize: '18px', fontWeight: '700' }}>RestroMax</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        >
          {collapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
        {filteredMenu.map((item) => (
          <div key={item.label || item.path}>
            {item.submenu ? (
              <div>
                <button
                  onClick={() => !collapsed && toggleSubmenu(item.label)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: collapsed ? '16px' : '14px 24px',
                    textDecoration: 'none',
                    fontSize: '15px',
                    fontWeight: '500',
                    justifyContent: collapsed ? 'center' : 'space-between',
                    position: 'relative',
                    background: 'transparent',
                    border: 'none',
                    color: 'lightgrey',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  title={collapsed ? item.label : ''}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <item.icon size={20} />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                  {!collapsed && (
                    <ChevronDown 
                      size={18} 
                      style={{
                        transform: expandedMenu === item.label ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                      }}
                    />
                  )}
                </button>

                {!collapsed && expandedMenu === item.label && (
                  <div>
                    {item.submenu.map((subitem) => (
                      <NavLink
                        key={subitem.path}
                        to={subitem.path}
                        className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '14px 24px',
                          textDecoration: 'none',
                          fontSize: '15px',
                          fontWeight: '500',
                          justifyContent: 'flex-start',
                          position: 'relative',
                          color: 'lightgrey',
                          transition: 'background 0.2s',
                          marginLeft: '12px'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        title={subitem.label}
                      >
                        {subitem.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                to={item.path}
                className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: collapsed ? '16px' : '14px 24px',
                  textDecoration: 'none',
                  fontSize: '15px',
                  fontWeight: '500',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  position: 'relative',
                  color: 'lightgrey',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                title={collapsed ? item.label : ''}
              >
                <item.icon size={20} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={handleLogout}
        style={{
          padding: collapsed ? '16px' : '14px 24px',
          background: 'transparent',
          border: 'none',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          color: '#ef4444',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '15px',
          fontWeight: '500',
          justifyContent: collapsed ? 'center' : 'flex-start',
          transition: 'background 0.2s'
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        title={collapsed ? 'Logout' : ''}
      >
        <LogOut size={20} />
        {!collapsed && <span>Logout</span>}
      </button>
    </div>
  );
};

export default Sidebar;