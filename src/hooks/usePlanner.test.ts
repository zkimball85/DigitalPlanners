import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePlanner } from './usePlanner';

// Mock localStorage
const mockLocalStorage = {
  data: {} as Record<string, string>,
  getItem(key: string) {
    return this.data[key] || null;
  },
  setItem(key: string, value: string) {
    this.data[key] = value;
  },
  removeItem(key: string) {
    delete this.data[key];
  },
  clear() {
    this.data = {};
  },
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

describe('usePlanner', () => {
  beforeEach(() => {
    mockLocalStorage.clear();
    vi.clearAllMocks();
  });

  it('should initialize with default tasks', () => {
    const { result } = renderHook(() => usePlanner());

    expect(result.current.tasks).toBeDefined();
    expect(result.current.isLoaded).toBe(true);
  });

  it('should add a new task', () => {
    const { result } = renderHook(() => usePlanner());

    act(() => {
      result.current.addTask('Monday', 'Write report', '10:00 AM');
    });

    expect(result.current.tasks.Monday).toContainEqual(
      expect.objectContaining({
        title: 'Write report',
        time: '10:00 AM',
      })
    );
  });

  it('should update an existing task', () => {
    const { result } = renderHook(() => usePlanner());

    let taskId = '';
    act(() => {
      result.current.addTask('Monday', 'Original task', '9:00 AM');
      taskId = result.current.tasks.Monday[0].id;
    });

    act(() => {
      result.current.updateTask('Monday', taskId, 'Updated task', '10:00 AM');
    });

    const updatedTask = result.current.tasks.Monday.find(t => t.id === taskId);
    expect(updatedTask?.title).toBe('Updated task');
    expect(updatedTask?.time).toBe('10:00 AM');
  });

  it('should delete a task', () => {
    const { result } = renderHook(() => usePlanner());

    let taskId = '';
    act(() => {
      result.current.addTask('Monday', 'Task to delete', '9:00 AM');
      taskId = result.current.tasks.Monday[0].id;
    });

    act(() => {
      result.current.deleteTask('Monday', taskId);
    });

    expect(result.current.tasks.Monday).not.toContainEqual(
      expect.objectContaining({ id: taskId })
    );
  });

  it('should persist tasks to localStorage', () => {
    const { result } = renderHook(() => usePlanner());

    act(() => {
      result.current.addTask('Tuesday', 'Persistent task', '2:00 PM');
    });

    const stored = localStorage.getItem('godlike-planner-tasks');
    expect(stored).toBeDefined();
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.Tuesday).toBeDefined();
    // There may be default tasks; ensure at least one matches our persistent task
    const found = (parsed.Tuesday || []).some((t: any) => t.title === 'Persistent task' && t.time === '2:00 PM');
    expect(found).toBe(true);
  });

  it('should restore tasks from localStorage on mount', () => {
    const taskData = {
      Monday: [{ id: '1', title: 'Restored task', time: '11:00 AM' }],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    };

    localStorage.setItem('godlike-planner-tasks', JSON.stringify(taskData));

    const { result } = renderHook(() => usePlanner());

    expect(result.current.tasks.Monday).toContainEqual(
      expect.objectContaining({
        title: 'Restored task',
        time: '11:00 AM',
      })
    );
  });
});
