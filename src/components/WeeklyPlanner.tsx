import React from 'react';
import DayColumn from './DayColumn';
import BackendSettings from './BackendSettings';
import { usePlanner } from '../hooks/usePlanner';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function formatWeekRange(date = new Date()) {
  // Week start = Monday, end = Sunday
  const d = new Date(date);
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  // calculate difference to Monday (1)
  const diffToMonday = ((day + 6) % 7); // number of days since Monday
  const monday = new Date(d);
  monday.setDate(d.getDate() - diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const mondayStr = monday.toLocaleDateString(undefined, opts);
  const sundayStr = sunday.toLocaleDateString(undefined, opts);
  return `${mondayStr} - ${sundayStr}`;
}

export default function WeeklyPlanner() {
  const { tasks, addTask, updateTask, deleteTask, moveTask, isLoaded, enableBackend, backendUrl, syncStatus, lastSyncAt, syncNow, undo, redo, canUndo, canRedo } = usePlanner();

  // Category filter state
  const [selected, setSelected] = React.useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem('godlike-planner-filters');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      void e;
    }
    return { work: true, personal: true, urgent: true } as Record<string, boolean>;
  });

  React.useEffect(() => {
    // attach syncNow to window so BackendSettings can call it; also respond to request-sync-now events
    try {
      (window as any).__planner_syncNow = syncNow;
      const handler = async () => {
        if (!syncNow) return;
        const ok = await syncNow();
        window.dispatchEvent(new CustomEvent('planner:toast', { detail: { message: ok ? 'Sync successful' : 'Sync failed', type: ok ? 'success' : 'error' } }));
      };
      window.addEventListener('planner:request-sync-now', handler as EventListener);
      return () => {
        try {
          delete (window as any).__planner_syncNow;
        } catch (e) {
          void e;
        }
        window.removeEventListener('planner:request-sync-now', handler as EventListener);
      };
    } catch (e) {
      void e;
    }
  }, [syncNow]);
  const toggleCategory = (cat: string) => {
    setSelected((s) => {
      const updated = { ...s, [cat]: !s[cat] };
      try {
        localStorage.setItem('godlike-planner-filters', JSON.stringify(updated));
      } catch (e) {
        void e;
      }
      return updated;
    });
  };

  // Search query state
  const [query, setQuery] = React.useState('');

  if (!isLoaded) {
    return <section className="planner">Loading...</section>;
  }

  const weekRange = formatWeekRange(new Date());

  return (
    <section className="planner" aria-label="Weekly planner">
      <header className="planner-week-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <h2 className="week-range">{weekRange}</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn-cancel" onClick={undo} disabled={!canUndo} title="Undo">↶</button>
              <button className="btn-save" onClick={redo} disabled={!canRedo} title="Redo">↷</button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="search"
              placeholder="Search tasks..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid rgba(11,37,69,0.06)' }}
            />
            <div className="legend">
              <div className="legend-item">
                <input id="filter-work" type="checkbox" checked={selected.work} onChange={() => toggleCategory('work')} />
                <label htmlFor="filter-work"><span className="badge badge-work" /> Work</label>
              </div>
              <div className="legend-item">
                <input id="filter-personal" type="checkbox" checked={selected.personal} onChange={() => toggleCategory('personal')} />
                <label htmlFor="filter-personal"><span className="badge badge-personal" /> Personal</label>
              </div>
              <div className="legend-item">
                <input id="filter-urgent" type="checkbox" checked={selected.urgent} onChange={() => toggleCategory('urgent')} />
                <label htmlFor="filter-urgent"><span className="badge badge-urgent" /> Urgent</label>
              </div>
            </div>

            {/* Settings: backend URL input and toggle */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 8 }}>
                <BackendSettings enableBackend={enableBackend} backendUrl={backendUrl} syncStatus={syncStatus} lastSyncAt={lastSyncAt} />
            </div>
          </div>
        </div>
      </header>
      <div className="days-grid">
        {days.map((d) => (
          <DayColumn
            key={d}
            day={d}
            tasks={(tasks[d] || []).filter((t) => selected[(t.category || 'personal') as string])}
            onAddTask={addTask}
            onUpdateTask={updateTask}
            onDeleteTask={deleteTask}
            onMoveTask={moveTask}
          />
        ))}
      </div>
    </section>
  );
}

// expose a simple bridge so the settings panel can request an immediate sync by dispatching
// a DOM event; this keeps components decoupled in tests and runtime.
// (We set the window hook inside the component so it can access the hook's syncNow.)
 (function exposeSyncBridge() {
  // no-op; actual wiring happens in component instance via side-effect below
})();
