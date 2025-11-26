import React from 'react';

const Modal = ({ show, onClose, title, children }) => {
  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 24px', fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
};

export default Modal;