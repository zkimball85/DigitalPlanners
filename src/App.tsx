import React, { useEffect, useRef, useState } from 'react';
import WeeklyPlanner from './components/WeeklyPlanner';
import Toast from './components/Toast';
import logoUrl from './assets/zeus-logo.svg';
import { exportToPNG, exportToPDF } from './utils/export';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const plannerRef = useRef<HTMLDivElement | null>(null);
  const [filename, setFilename] = useState('weekly-planner');
  const [isExporting, setIsExporting] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = localStorage.getItem('theme');
      return stored === 'dark' ? 'dark' : 'light';
    } catch (e) {
      void e;
      return 'light';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      void e;
    }
  }, [theme]);

  // Keyboard shortcuts: Esc -> cancel forms, Cmd/Ctrl+S -> export
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.dispatchEvent(new CustomEvent('planner:cancel'));
      }
      const isSave = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's';
      if (isSave) {
        e.preventDefault();
        if (e.shiftKey) {
          // export PDF
          void handleExportPDF();
        } else {
          void handleExportPNG();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleExportPNG, handleExportPDF]);

  const handleExportPNG = async () => {
    if (!plannerRef.current) return;
    setIsExporting(true);
    try {
      const blob = await exportToPNG(plannerRef.current);
      downloadBlob(blob, `${filename}.png`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!plannerRef.current) return;
    setIsExporting(true);
    try {
      const blob = await exportToPDF(plannerRef.current);
      downloadBlob(blob, `${filename}.pdf`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className={`app-root theme-${theme}`}>
      <header className="app-header">
        <div className="brand">
          <img src={logoUrl} alt="Zeus logo" className="logo-img" />
          <div>
            <div className="title">God Like Weekly Planner</div>
            <div className="tag">Focused · Elegant · Productive</div>
          </div>
        </div>
        <div className="export-controls">
          <button
            aria-label="Toggle theme"
            className={`theme-toggle ${theme === 'dark' ? 'on' : ''}`}
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            title="Toggle light / dark"
          >
            <span className="track">
              <span className="thumb" />
            </span>
          </button>
          <input
            aria-label="filename"
            className="export-filename"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            disabled={isExporting}
          />
          <button className="export-button" onClick={handleExportPNG} disabled={isExporting}>
            {isExporting ? (
              <>
                <svg className="spinner" width="16" height="16" viewBox="0 0 50 50" aria-hidden>
                  <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5" />
                </svg>
                <span style={{ marginLeft: 8 }}>Exporting...</span>
              </>
            ) : (
              <>
                Export PNG
                <span className="shortcut-hint">(⌘/Ctrl+S)</span>
              </>
            )}
          </button>
          <button className="export-button" onClick={handleExportPDF} disabled={isExporting}>
            {isExporting ? (
              <>
                <svg className="spinner" width="16" height="16" viewBox="0 0 50 50" aria-hidden>
                  <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5" />
                </svg>
                <span style={{ marginLeft: 8 }}>Exporting...</span>
              </>
            ) : (
              <>
                Export PDF
                <span className="shortcut-hint">(Shift+⌘/Ctrl+S)</span>
              </>
            )}
          </button>
        </div>
      </header>
      <main>
        <div ref={plannerRef}>
          <WeeklyPlanner />
        </div>
      </main>
      <Toast />
    </div>
  );
}
