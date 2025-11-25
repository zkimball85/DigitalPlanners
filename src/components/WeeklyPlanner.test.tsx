import { describe, it, expect, vi } from 'vitest';
vi.mock('../hooks/usePlanner', () => ({
  usePlanner: vi.fn(),
}));
import { render, screen } from '@testing-library/react';
import WeeklyPlanner from './WeeklyPlanner';
import { usePlanner } from '../hooks/usePlanner';

describe('WeeklyPlanner', () => {
  const mockTasks = {
    Monday: [{ id: '1', title: 'Monday task', time: '9:00 AM' }],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
    Saturday: [],
    Sunday: [],
  };

  const mockAddTask = vi.fn();
  const mockUpdateTask = vi.fn();
  const mockDeleteTask = vi.fn();

  it('should render loading state when not loaded', () => {
    vi.mocked(usePlanner).mockReturnValue({
      tasks: mockTasks,
      isLoaded: false,
      addTask: mockAddTask,
      updateTask: mockUpdateTask,
      deleteTask: mockDeleteTask,
    } as any);

    render(<WeeklyPlanner />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should render all seven days', () => {
    vi.mocked(usePlanner).mockReturnValue({
      tasks: mockTasks,
      isLoaded: true,
      addTask: mockAddTask,
      updateTask: mockUpdateTask,
      deleteTask: mockDeleteTask,
    } as any);

    render(<WeeklyPlanner />);

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    days.forEach(day => {
      expect(screen.getByText(day)).toBeInTheDocument();
    });
  });

  it('should display tasks for each day', () => {
    vi.mocked(usePlanner).mockReturnValue({
      tasks: mockTasks,
      isLoaded: true,
      addTask: mockAddTask,
      updateTask: mockUpdateTask,
      deleteTask: mockDeleteTask,
    } as any);

    render(<WeeklyPlanner />);

    expect(screen.getByText('Monday task')).toBeInTheDocument();
  });
});
