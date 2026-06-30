import React from 'react';
import { X, Key, Shield, HelpCircle, Server } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="glass-panel modal-content">
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', fontWeight: '800' }}>
            <Server size={20} className="text-primary" style={{ color: 'var(--color-primary)' }} />
            Full-Stack API Status
          </h2>
          <button className="task-action-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Pulse is running in **Full-Stack Mode**. 
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
              Gemini API Key Location
            </label>
            <input
              type="text"
              className="input-glass"
              value="Configured in server/.env (GEMINI_API_KEY)"
              disabled
              style={{ opacity: 0.8, cursor: 'not-allowed', fontStyle: 'italic' }}
            />
          </div>

          <div style={{ 
            display: 'flex', 
            gap: '12px', 
            background: 'rgba(0, 242, 254, 0.05)', 
            padding: '12px', 
            borderRadius: 'var(--border-radius-sm)',
            border: '1px solid rgba(0, 242, 254, 0.1)'
          }}>
            <Shield size={24} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              <strong>Secure backend environment:</strong> Your API key is loaded on the Node.js Express server. It is never exposed to the client browser, preventing unauthorized access or quota hijacking.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
            <HelpCircle size={14} />
            <span>To configure or change your API key:</span>
            <span style={{ color: 'var(--color-primary)' }}>Edit the `server/.env` file.</span>
          </div>

          <div className="modal-footer">
            <button className="btn-glass btn-primary" onClick={onClose} style={{ width: '100%', justifyContent: 'center' }}>
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
