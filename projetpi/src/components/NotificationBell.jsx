import React, { useState } from 'react';
import { Bell, AlertTriangle, Clock, CheckCircle, MessageSquare, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function NotificationBell({ notifications, onRefresh, email, userId }) {
  const unread = notifications.filter(n => !n.lu);
  const [open, setOpen] = useState(false);

  const handleMarkRead = async (id) => {
    try {
      await fetch(`${API_URL}/mark_notification_read.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(`${API_URL}/mark_notification_read.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true, utilisateur_id: userId })
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const typeIcon = (type) => {
    switch (type) {
      case 'deadline_depassee': return <AlertTriangle size={16} style={{ color: '#ef4444' }} />;
      case 'deadline_approche': return <Clock size={16} style={{ color: '#f59e0b' }} />;
      case 'statut_change': return <CheckCircle size={16} style={{ color: '#3b82f6' }} />;
      case 'progression_change': return <Clock size={16} style={{ color: '#10b981' }} />;
      case 'commentaire': return <MessageSquare size={16} style={{ color: '#8b5cf6' }} />;
      default: return <Bell size={16} style={{ color: '#64748b' }} />;
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div className="notification-bell" onClick={() => setOpen(!open)}>
        <Bell size={22} style={{ color: 'var(--text-muted)' }} />
        {unread.length > 0 && <span className="notification-badge">{unread.length}</span>}
      </div>
      {open && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }} onClick={() => setOpen(false)} />
          <div className="notifications-panel" style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, zIndex: 1000 }}>
            <div className="notifications-header">
              <h4>Notifications</h4>
              {unread.length > 0 && (
                <button className="btn btn-secondary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem' }} onClick={handleMarkAllRead}>
                  Tout marquer lu
                </button>
              )}
              <button className="btn btn-close" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            <div className="notifications-list">
              {notifications.length === 0 ? (
                <p className="text-muted" style={{ padding: '1rem', textAlign: 'center' }}>Aucune notification</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className={`notification-item ${n.lu ? '' : 'unread'}`} onClick={() => !n.lu && handleMarkRead(n.id)}>
                    <div className="notification-icon">{typeIcon(n.type)}</div>
                    <div className="notification-content">
                      <p>{n.message}</p>
                      <small className="text-muted">{new Date(n.date_creation).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}