import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BackendSettings from './BackendSettings';

describe('BackendSettings', () => {
  it('renders status and calls enableBackend with url', async () => {
    const mockEnable = vi.fn();
    render(<BackendSettings enableBackend={mockEnable} backendUrl={null} syncStatus="idle" lastSyncAt={null} />);

    const input = screen.getByPlaceholderText('https://api.example.com') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'https://api.test' } });
    const btn = screen.getByText('Enable');
    fireEvent.click(btn);
    expect(mockEnable).toHaveBeenCalledWith('https://api.test');
  });

  it('shows disable when backendUrl present and calls enableBackend(null)', () => {
    const mockEnable = vi.fn();
    render(<BackendSettings enableBackend={mockEnable} backendUrl={'https://api.test'} syncStatus="ok" lastSyncAt={123456} />);
    expect(screen.getByText('Disable')).toBeInTheDocument();
    const btn = screen.getByText('Disable');
    fireEvent.click(btn);
    expect(mockEnable).toHaveBeenCalledWith(null);
  });
});
