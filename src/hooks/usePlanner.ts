import { useState, useEffect, useRef } from 'react';

export type Category = 'work' | 'personal' | 'urgent';

export interface Task {
  id: string;
  title: string;
  time: string;
  category?: Category;
  recurrence?: 'none' | 'daily' | 'weekly';
  recurrenceId?: string | null;
}

export interface DayTasks {
  [day: string]: Task[];
}

const STORAGE_KEY = 'godlike-planner-tasks';

const defaultTasks: DayTasks = {
  Monday: [{ id: '1', title: 'Plan weekly goals', time: '09:00', category: 'work' }],
  Tuesday: [{ id: '2', title: 'Team sync', time: '11:00', category: 'work' }],
  Wednesday: [],
  Thursday: [],
  Friday: [],
  Saturday: [],
  Sunday: [],
};

export function usePlanner() {
  const [tasks, setTasks] = useState<DayTasks>(defaultTasks);
  const [isLoaded, setIsLoaded] = useState(false);
  const [backendUrl, setBackendUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem('godlike-planner-backend') || null;
    } catch (e) {
      void e;
      return null;
    }
  });

  const syncTimer = useRef<number | null>(null);
  const undoStack = useRef<DayTasks[]>([]);
  const redoStack = useRef<DayTasks[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'ok' | 'error'>('idle');
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);

  const pushHistory = (snapshot: DayTasks) => {
    try {
      undoStack.current.push(JSON.parse(JSON.stringify(snapshot)));
      if (undoStack.current.length > 50) undoStack.current.shift();
      redoStack.current = [];
      setCanUndo(undoStack.current.length > 0);
      setCanRedo(false);
    } catch (e) {
      void e;
    }
  };

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setTasks(JSON.parse(stored));
      }
    } catch (e) {
      void e;
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage whenever tasks change
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      void e;
    }
    // schedule backend sync (debounced)
    if (backendUrl) {
      if (syncTimer.current) {
        window.clearTimeout(syncTimer.current as any);
      }
      // @ts-ignore setTimeout returns number in browser
      syncTimer.current = window.setTimeout(() => {
        void (async () => {
          try {
            setSyncStatus('syncing');
            const res = await fetch(`${backendUrl}/tasks`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(tasks),
            });
            if (!res.ok) throw new Error('sync failed');
            setSyncStatus('ok');
            setLastSyncAt(Date.now());
          } catch (err) {
            setSyncStatus('error');
            void err;
          }
        })();
      }, 800);
    }
  }, [tasks, isLoaded, backendUrl]);

  const addTask = (
    day: string,
    title: string,
    time: string,
    category: Category = 'personal',
    recurrence: 'none' | 'daily' | 'weekly' = 'none'
  ) => {
    pushHistory(tasks);
    const id = `${Date.now()}-${Math.random()}`;
    const recurrenceId = recurrence !== 'none' ? id : null;
    setTasks((prev) => ({
      ...prev,
      [day]: [...(prev[day] || []), { id, title, time, category, recurrence, recurrenceId }],
    }));
  };

  // Ensure recurring tasks have instances for the current week (idempotent)
  useEffect(() => {
    if (!isLoaded) return;
    try {
      const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const masters: Array<{ day: string; task: Task }> = [];
      weekDays.forEach((d) => {
        (tasks[d] || []).forEach((t) => {
          if (t.recurrence && t.recurrence !== 'none' && (!t.recurrenceId || t.recurrenceId === null)) {
            masters.push({ day: d, task: t });
          }
        });
      });
      if (masters.length === 0) return;
      const updated = JSON.parse(JSON.stringify(tasks)) as DayTasks;
      let changed = false;
      masters.forEach(({ day: masterDay, task: master }) => {
        // mark master with recurrenceId
        const masterId = master.id;
        const recurrence = master.recurrence || 'none';
        if (!updated[masterDay]) updated[masterDay] = [];
        const masterIdx = updated[masterDay].findIndex((t: Task) => t.id === masterId);
        if (masterIdx !== -1 && !updated[masterDay][masterIdx].recurrenceId) {
          updated[masterDay][masterIdx].recurrenceId = masterId;
          changed = true;
        }
        if (recurrence === 'daily') {
          weekDays.forEach((d) => {
            const exists = (updated[d] || []).some((t: Task) => t.recurrenceId === masterId);
            if (!exists) {
              const newId = `${masterId}-${d}`;
              if (!updated[d]) updated[d] = [];
              updated[d].push({ id: newId, title: master.title, time: master.time, category: master.category, recurrence: 'daily', recurrenceId: masterId });
              changed = true;
            }
          });
        } else if (recurrence === 'weekly') {
          // ensure the same weekday has an instance (if missing)
          const targetDay = masterDay;
          const exists = (updated[targetDay] || []).some((t: Task) => t.recurrenceId === masterId);
          if (!exists) {
            const newId = `${masterId}-${targetDay}`;
            if (!updated[targetDay]) updated[targetDay] = [];
            updated[targetDay].push({ id: newId, title: master.title, time: master.time, category: master.category, recurrence: 'weekly', recurrenceId: masterId });
            changed = true;
          }
        }
      });
      if (changed) {
        setTasks(updated);
      }
    } catch (e) {
      void e;
    }
  }, [isLoaded]);

  const syncNow = async () => {
    if (!backendUrl) return false;
    try {
      setSyncStatus('syncing');
      const res = await fetch(`${backendUrl}/tasks`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tasks),
      });
      if (!res.ok) throw new Error('sync failed');
      setSyncStatus('ok');
      setLastSyncAt(Date.now());
      return true;
    } catch (err) {
      setSyncStatus('error');
      return false;
    }
  };

  const updateTask = (day: string, id: string, title: string, time: string, category?: Category, recurrence?: 'none' | 'daily' | 'weekly') => {
    pushHistory(tasks);
    setTasks((prev) => ({
      ...prev,
      [day]: (prev[day] || []).map((t) => {
        if (t.id !== id) return t;
        const newRecurrence = recurrence ?? t.recurrence ?? 'none';
        const recurrenceId = newRecurrence !== 'none' ? (t.recurrenceId || id) : null;
        return { ...t, title, time, category: category ?? t.category, recurrence: newRecurrence, recurrenceId };
      }),
    }));
  };

  const moveTask = (fromDay: string, toDay: string, id: string, toIndex?: number) => {
    pushHistory(tasks);
    setTasks((prev) => {
      const source = (prev[fromDay] || []).slice();
      const target = (prev[toDay] || []).slice();
      const idx = source.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const [task] = source.splice(idx, 1);
      if (typeof toIndex === 'number' && toIndex >= 0 && toIndex <= target.length) {
        target.splice(toIndex, 0, task);
      } else {
        target.push(task);
      }
      return {
        ...prev,
        [fromDay]: source,
        [toDay]: target,
      };
    });
  };

  const deleteTask = (day: string, id: string) => {
    pushHistory(tasks);
    setTasks((prev) => ({
      ...prev,
      [day]: (prev[day] || []).filter((t) => t.id !== id),
    }));
  };

  const enableBackend = (url: string | null) => {
    setBackendUrl(url);
    try {
      if (url) localStorage.setItem('godlike-planner-backend', url);
      else localStorage.removeItem('godlike-planner-backend');
    } catch (e) {
      void e;
    }
  };

  const undo = () => {
    if (undoStack.current.length === 0) return;
    try {
      const prev = undoStack.current.pop()!;
      redoStack.current.push(JSON.parse(JSON.stringify(tasks)));
      setTasks(prev);
      setCanUndo(undoStack.current.length > 0);
      setCanRedo(true);
    } catch (e) {
      void e;
    }
  };

  const redo = () => {
    if (redoStack.current.length === 0) return;
    try {
      const next = redoStack.current.pop()!;
      undoStack.current.push(JSON.parse(JSON.stringify(tasks)));
      setTasks(next);
      setCanUndo(true);
      setCanRedo(redoStack.current.length > 0);
    } catch (e) {
      void e;
    }
  };

  return {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
    isLoaded,
    enableBackend,
    backendUrl,
    syncNow,
    undo,
    redo,
    canUndo,
    canRedo,
    syncStatus,
    lastSyncAt,
  };
}
