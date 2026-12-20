import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { MOCK_REPORT } from './photo/mockPhotoData';

describe('Task 4 App real API integration', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('uploads photo, polls job, and displays Original and Protected side by side without DemoModeBanner', async () => {
    const uploadHandler = vi
      .fn()
      .mockResolvedValue({ job_id: 'live-77', status: 'queued' });
    const pollHandler = vi.fn().mockImplementation(async (_jobId, { onStatusUpdate }) => {
      onStatusUpdate?.({ job_id: 'live-77', status: 'running', report: null });
      return {
        job_id: 'live-77',
        status: 'done',
        report: {
          ...MOCK_REPORT,
          job_id: 'live-77',
          is_mock: false,
          grade: 'Strong',
        },
      };
    });

    render(
      <App
        initialTab="photo"
        initialPhotoView="upload"
        demoMode={false}
        apiUrl="http://127.0.0.1:8765"
        uploadHandler={uploadHandler}
        pollHandler={pollHandler}
      />
    );

    expect(screen.queryByTestId('demo-mode-banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /source finder/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^result$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^report$/i })).not.toBeInTheDocument();

    const input = document.querySelector('input[type="file"]');
    const file = new File(['img-bytes'], 'portrait.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /protect photo/i }));

    await waitFor(() => {
      expect(screen.getByTestId('protect-side-by-side')).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: /download protected png/i })).toBeInTheDocument();
    expect(screen.queryByTestId('demo-mode-banner')).not.toBeInTheDocument();
  });

  it('shows { error, message } error state with Retry and recovers when retried', async () => {
    const uploadHandler = vi
      .fn()
      .mockRejectedValueOnce({
        error: 'worker_timeout',
        message: 'Protection worker timed out.',
        isTimeout: true,
      })
      .mockResolvedValueOnce({ job_id: 'live-88', status: 'queued' });

    const pollHandler = vi.fn().mockResolvedValue({
      job_id: 'live-88',
      status: 'done',
      report: null,
    });

    render(
      <App
        initialTab="photo"
        initialPhotoView="upload"
        demoMode={false}
        uploadHandler={uploadHandler}
        pollHandler={pollHandler}
      />
    );

    const input = document.querySelector('input[type="file"]');
    const file = new File(['img-bytes'], 'portrait.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /protect photo/i }));

    expect(await screen.findByTestId('upload-error-state')).toHaveTextContent(
      /protection worker timed out/i
    );

    fireEvent.click(screen.getByRole('button', { name: /retry upload/i }));

    await waitFor(() => {
      expect(screen.getByTestId('protect-side-by-side')).toBeInTheDocument();
    });
    // Backend returned report: null -> mock metrics used -> DemoModeBanner is shown
    expect(screen.getByTestId('demo-mode-banner')).toBeInTheDocument();
  });

  it('renders HomeScreen interactive live preview switching between Photo and Scam previews', () => {
    render(<App initialTab="home" demoMode={false} />);

    const preview = screen.getByTestId('home-live-preview');
    expect(preview).toHaveTextContent(/exif stripped/i);

    fireEvent.click(screen.getByTestId('home-scenario-jpeg75'));
    expect(screen.getByTestId('home-scenario-outcome')).toHaveTextContent(
      /weakens/i
    );

    fireEvent.click(screen.getByTestId('home-exif-toggle'));
    expect(preview).toHaveTextContent(/exif kept/i);

    fireEvent.click(screen.getByRole('button', { name: /scam preview/i }));
    expect(preview).toHaveTextContent(/pay to delete/i);
    expect(preview).toHaveTextContent(/82 \/ 100/i);

    fireEvent.click(screen.getByTestId('home-scam-scenario-arrest'));
    expect(preview).toHaveTextContent(/88 \/ 100/i);

    fireEvent.click(screen.getByRole('button', { name: /stay on video call/i }));
    expect(screen.getByTestId('home-scam-explanation')).toHaveTextContent(
      /isolation tactic/i
    );

    fireEvent.click(screen.getByRole('button', { name: /protect a photo/i }));
    expect(screen.getByTestId('photo-upload-page')).toBeInTheDocument();
  });

  it('launches a direct Scam Check sample result from HomeScreen shortcut', () => {
    render(<App initialTab="home" demoMode={false} />);

    fireEvent.click(screen.getByRole('button', { name: /try blackmail case/i }));
    expect(screen.getByTestId('scam-result-page')).toBeInTheDocument();
    expect(screen.getByTestId('playbook-card-blackmail')).toBeInTheDocument();
  });
});
