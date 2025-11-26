import React, { useState } from 'react';
import { Utensils, AlertCircle } from 'lucide-react';

// API Configuration
const API_BASE_URL = 'http://127.0.0.1:8000';
const API_ENDPOINTS = {
  login: `${API_BASE_URL}/api/login`,
  register: `${API_BASE_URL}/api/register`,
  logout: `${API_BASE_URL}/api/logout`,
};

// Token Management Utility - Enhanced to match Kitchens.jsx pattern
export const TokenManager = {
  setToken: (token) => {
    sessionStorage.setItem('auth_token', token);
  },
  
  getToken: () => {
    return sessionStorage.getItem('auth_token');
  },
  
  removeToken: () => {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('user_data');
  },
  
  setUserData: (user) => {
    sessionStorage.setItem('user_data', JSON.stringify(user));
  },
  
  getUserData: () => {
    const data = sessionStorage.getItem('user_data');
    return data ? JSON.parse(data) : null;
  },
  
  // Get Auth Headers with Bearer token
  getAuthHeaders: () => {
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${TokenManager.getToken()}`
    };
  },
  
  // Authenticated Fetch - matches Kitchens.jsx pattern
  authenticatedFetch: async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...TokenManager.getAuthHeaders(),
        ...options.headers,
      },
    });
    
    // Handle 401 Unauthorized - token expired or invalid
    if (response.status === 401) {
      TokenManager.removeToken();
      window.location.href = '/login';
    }
    
    return response;
  },
  
  // Check if token exists and is valid
  isAuthenticated: () => {
    return !!TokenManager.getToken();
  }
};

const Login = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(API_ENDPOINTS.login, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Store the bearer token and user data in sessionStorage
      sessionStorage.setItem('auth_token', data.token);
      sessionStorage.setItem('user_data', JSON.stringify(data.user));
      
      console.log('✅ Login successful');
      console.log('User:', data.user);
      console.log('Token stored:', data.token.substring(0, 20) + '...');
      
      // Pass user data to parent component
      if (onLogin) {
        onLogin(data.user);
      }
      
    } catch (err) {
      setError(err.message || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: '#ffffff',
      flexWrap: 'wrap'
    }}>
      {/* Left Side - Branding */}
      <div style={{
        flex: '1',
        minWidth: '400px',
        background: '#1e293b',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Subtle Pattern Background */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.05,
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'white',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}>
            <Utensils size={40} color="#1e293b" strokeWidth={2} />
          </div>
          
          <h1 style={{
            color: 'white',
            fontSize: '36px',
            fontWeight: '700',
            margin: '0 0 16px',
            letterSpacing: '-0.5px'
          }}>
            RestroMax
          </h1>
          
          <p style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: '16px',
            margin: '0 0 48px',
            lineHeight: '1.6',
            maxWidth: '400px'
          }}>
            Professional restaurant management system for modern businesses
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '20px',
            marginTop: '60px'
          }}>
            <div style={{
              background: 'rgba(255,255,255,0.05)',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{
                fontSize: '32px',
                fontWeight: '700',
                color: 'white',
                marginBottom: '8px'
              }}>500+</div>
              <div style={{
                fontSize: '14px',
                color: 'rgba(255,255,255,0.6)'
              }}>Orders Daily</div>
            </div>
            
            <div style={{
              background: 'rgba(255,255,255,0.05)',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{
                fontSize: '32px',
                fontWeight: '700',
                color: 'white',
                marginBottom: '8px'
              }}>24/7</div>
              <div style={{
                fontSize: '14px',
                color: 'rgba(255,255,255,0.6)'
              }}>Support</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div style={{
        flex: '1',
        minWidth: '400px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px'
      }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{
              margin: '0 0 8px',
              fontSize: '28px',
              fontWeight: '700',
              color: '#1e293b',
              letterSpacing: '-0.5px'
            }}>
              Sign In
            </h2>
            <p style={{
              margin: 0,
              color: '#64748b',
              fontSize: '15px'
            }}>
              Enter your credentials to access your account
            </p>
          </div>

          <div>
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

            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: '14px',
                fontWeight: '600',
                color: '#334155'
              }}>
                Email Address
              </label>
              <input
                type="email"
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '15px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  color: '#1e293b',
                  backgroundColor: '#ffffff',
                  outline: 'none',
                  transition: 'all 0.2s'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#1e293b';
                  e.target.style.boxShadow = '0 0 0 3px rgba(30, 41, 59, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e2e8f0';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>

            <div style={{ marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#334155'
                }}>
                  Password
                </label>
                <a href="#" style={{
                  fontSize: '13px',
                  color: '#64748b',
                  textDecoration: 'none'
                }}
                onClick={(e) => e.preventDefault()}
                onMouseEnter={(e) => e.target.style.color = '#1e293b'}
                onMouseLeave={(e) => e.target.style.color = '#64748b'}>
                  Forgot password?
                </a>
              </div>
              <input
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '15px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  color: '#1e293b',
                  backgroundColor: '#ffffff',
                  outline: 'none',
                  transition: 'all 0.2s'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#1e293b';
                  e.target.style.boxShadow = '0 0 0 3px rgba(30, 41, 59, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e2e8f0';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="Enter your password"
                required
                disabled={loading}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSubmit(e);
                  }
                }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#64748b'
              }}>
                <input
                  type="checkbox"
                  style={{
                    width: '16px',
                    height: '16px',
                    cursor: 'pointer',
                    accentColor: '#1e293b'
                  }}
                  disabled={loading}
                />
                Remember me for 30 days
              </label>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px',
                background: loading ? '#94a3b8' : '#1e293b',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                opacity: loading ? 0.7 : 1
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.target.style.background = '#0f172a';
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 4px 12px rgba(30, 41, 59, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.target.style.background = '#1e293b';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }
              }}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;