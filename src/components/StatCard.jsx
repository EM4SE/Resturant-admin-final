import React from 'react';

const StatCard = ({ label, value, change, icon: Icon, color, bg }) => {
  return (
    <div 
      className="card-hover"
      style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #f3f4f6'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '10px',
          background: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Icon size={24} color={color} />
        </div>
        <span style={{
          fontSize: '13px',
          fontWeight: '600',
          color: color,
          background: bg,
          padding: '4px 10px',
          borderRadius: '20px'
        }}>
          {change}
        </span>
      </div>
      <h3 style={{ margin: '0 0 4px', fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{value}</h3>
      <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>{label}</p>
    </div>
  );
};

export default StatCard;