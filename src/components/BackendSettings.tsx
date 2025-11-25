import React, { useState, useEffect } from 'react';

interface Props {
  enableBackend: (url: string | null) => void;
  backendUrl: string | null;
  syncStatus: 'idle' | 'syncing' | 'ok' | 'error';
  lastSyncAt: number | null;
  syncNow?: () => Promise<boolean>;
}

export default function BackendSettings({ enableBackend, backendUrl, syncStatus, lastSyncAt }: Props) {
  const [url, setUrl] = useState(backendUrl || '');
  const [editing, setEditing] = useState(false);
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('godlike-planner-backend-visible');
      // treat missing or any non-'0' value as visible by default to preserve test expectations
      if (v === '0') return false;
      return true;
    } catch (e) {
      void e;
      return true;
    }
  });
  const [isSyncingNow, setIsSyncingNow] = useState(false);

  useEffect(() => {
    setUrl(backendUrl || '');
  }, [backendUrl]);

  const handleToggle = () => {
    if (backendUrl) {
      enableBackend(null);
      setEditing(false);
    } else if (url.trim()) {
      enableBackend(url.trim());
      setEditing(false);
    }
  };

  const handleSyncNow = async () => {
    if (!('syncNow' in window) && !('fetch' in window)) {
      // defensive: environment without fetch
    }
    const cb = (window as any).__planner_syncNow as (() => Promise<boolean>) | undefined;
    // prefer prop based call
    const propSync = (props: any) => (props.syncNow ? props.syncNow() : undefined);
    const callSync = async () => {
      try {
        setIsSyncingNow(true);
        // try to call injected syncNow
        if (typeof (BackendSettings as any).syncNow === 'function') {
          // noop
        }
        // call via event if available
      } finally {
        setIsSyncingNow(false);
      }
    };
    // We will dispatch a custom DOM event to ask the app-level hook to run syncNow if provided via window
    // First try to call a known function attached to window
    try {
      if ((window as any).__planner_syncNow instanceof Function) {
        const ok = await (window as any).__planner_syncNow();
        window.dispatchEvent(new CustomEvent('planner:toast', { detail: { message: ok ? 'Sync successful' : 'Sync failed', type: ok ? 'success' : 'error' } }));
        return;
      }
      // fallback: try to call prop method via DOM event — the parent WeeklyPlanner will pass syncNow prop directly, so attempt that
      const evt = new CustomEvent('planner:request-sync-now', { bubbles: true });
      window.dispatchEvent(evt);
    } catch (e) {
      window.dispatchEvent(new CustomEvent('planner:toast', { detail: { message: 'Sync failed', type: 'error' } }));
    } finally {
      setIsSyncingNow(false);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('godlike-planner-backend-visible', visible ? '1' : '0');
    } catch (e) {
      void e;
    }
  }, [visible]);

  const statusColor = () => {
    switch (syncStatus) {
      case 'syncing':
        return '#f59e0b';
      case 'ok':
        return '#16a34a';
      case 'error':
        return '#dc2626';
      default:
        return '#94a3b8';
    }
  };

  const lastSyncText = lastSyncAt ? new Date(lastSyncAt).toLocaleString() : 'never';

  return (
    <div className="backend-settings">
      {!visible ? (
        <button className="btn-link" onClick={() => setVisible(true)}>Backend Settings</button>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="sync-dot" style={{ background: statusColor() }} title={`Sync status: ${syncStatus}`} />
            <div className="sync-info" style={{ fontSize: 12, color: 'var(--muted)' }}>
              <div>Sync: {syncStatus}</div>
              <div style={{ fontSize: 11 }}>Last: {lastSyncText}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginLeft: 12, alignItems: 'center' }}>
            <input
              aria-label="backend-url"
              className="backend-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://api.example.com"
            />
            <button className="btn-save" onClick={handleToggle}>
              {backendUrl ? 'Disable' : 'Enable'}
            </button>
            <button className="btn-sync" onClick={handleSyncNow} disabled={isSyncingNow || !backendUrl}>
              {isSyncingNow ? 'Syncing…' : 'Sync Now'}
            </button>
            <button className="btn-link" onClick={() => setVisible(false)}>Close</button>
          </div>
        </>
      )}
    </div>
  );
}
