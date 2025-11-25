import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import WeeklyPlanner from './WeeklyPlanner';

describe('Backend sync integration', () => {
  beforeEach(() => {
    // reset any persisted visibility
    try {
      localStorage.removeItem('godlike-planner-backend');
      localStorage.removeItem('godlike-planner-backend-visible');
    } catch (e) {
      void e;
    }
  });

  it('calls backend PUT when Sync Now is requested', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    (global as any).fetch = mockFetch;

    render(<WeeklyPlanner />);

    // Enable backend via UI
    const input = await screen.findByPlaceholderText('https://api.example.com');
    fireEvent.change(input, { target: { value: 'https://api.test' } });
    const enableBtn = screen.getByText('Enable');
    fireEvent.click(enableBtn);

    // Click Sync Now
    const syncBtn = await screen.findByText('Sync Now');
    fireEvent.click(syncBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled();
    });
    const calledWith = mockFetch.mock.calls[0];
    expect(calledWith[0]).toContain('https://api.test/tasks');
    expect(calledWith[1].method).toBe('PUT');
    expect(typeof calledWith[1].body).toBe('string');
    expect(calledWith[1].headers['Content-Type']).toBe('application/json');
  });
});
