import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CameraPage } from './CameraPage';

describe('CameraPage', () => {
  const originalMediaDevices = navigator.mediaDevices;

  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
  });

  it('shows starting loading state and disables capture until ready', () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(() => new Promise(() => {})) },
    });

    render(
      <CameraPage
        onSubmitFile={vi.fn()}
        onBackToUpload={vi.fn()}
        isSubmitting={false}
      />
    );

    expect(screen.getByText(/starting camera/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /capture photo/i })).toBeDisabled();
  });

  it('shows error state and retries camera when Retry Camera is clicked', async () => {
    const stopMock = vi.fn();
    const getUserMediaMock = vi
      .fn()
      .mockRejectedValueOnce({ name: 'NotAllowedError' })
      .mockResolvedValueOnce({ getTracks: () => [{ stop: stopMock }] });

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const { unmount } = render(
      <CameraPage
        onSubmitFile={vi.fn()}
        onBackToUpload={vi.fn()}
        isSubmitting={false}
      />
    );

    const retryBtn = await screen.findByRole('button', { name: /retry camera/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /capture photo/i })).toBeEnabled();
    });

    unmount();
    expect(stopMock).toHaveBeenCalled();
  });
});
