import React, { useEffect, useState } from 'react';

export default function Toast() {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'success' | 'error' | 'info'>('info');

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || { message: '', type: 'info' };
      setMessage(detail.message || '');
      setType(detail.type || 'info');
      setVisible(true);
      window.setTimeout(() => setVisible(false), 3500);
    };
    window.addEventListener('planner:toast', handler as EventListener);
    return () => window.removeEventListener('planner:toast', handler as EventListener);
  }, []);

  if (!visible) return null;
  const bg = type === 'success' ? '#064e3b' : type === 'error' ? '#3f000f' : '#062c33';
  return (
    <div style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 9999 }}>
      <div style={{ background: bg, color: 'white', padding: '10px 14px', borderRadius: 8, boxShadow: '0 6px 18px rgba(2,6,23,0.2)' }} role="status">
        {message}
      </div>
    </div>
  );
}
