import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildMockScamAnalysis } from '../mockScamData';
import { CheckPage } from './CheckPage';
import { ResultPage } from './ResultPage';

describe('Task 3 & 4 Scam CheckPage & ResultPage', () => {
  it('submits real API analyze/ocr/transcribe calls and shows Result', async () => {
    const onResultReady = vi.fn();
    const analyzeApi = vi.fn().mockResolvedValue({
      flagged: true,
      pressure_score: 90,
      risk_level: 'critical',
      is_mock: false,
    });
    const ocrApi = vi
      .fn()
      .mockResolvedValue({ text: 'Your KYC expired today, click the link' });
    const transcribeApi = vi
      .fn()
      .mockResolvedValue({ text: 'Pay to delete your photo within 30 minutes' });

    render(
      <CheckPage
        onResultReady={onResultReady}
        analyzeApi={analyzeApi}
        ocrApi={ocrApi}
        transcribeApi={transcribeApi}
        useMockOnly={false}
      />
    );

    const fileInputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(fileInputs[0], {
      target: { files: [new File(['img'], 'chat.png', { type: 'image/png' })] },
    });
    await waitFor(() => {
      expect(screen.getByRole('textbox').value).toContain('KYC expired');
    });

    fireEvent.change(fileInputs[1], {
      target: { files: [new File(['aud'], 'call.mp3', { type: 'audio/mpeg' })] },
    });
    await waitFor(() => {
      expect(screen.getByRole('textbox').value).toContain('Pay to delete');
    });

    fireEvent.click(screen.getByLabelText(/have i already paid/i));
    fireEvent.click(screen.getByRole('button', { name: /check for scam signals/i }));

    await waitFor(() => {
      expect(onResultReady).toHaveBeenCalledTimes(1);
    });
    expect(analyzeApi).toHaveBeenCalledWith({
      text: 'Pay to delete your photo within 30 minutes',
      alreadyPaid: true,
    });
    expect(onResultReady.mock.calls[0][0].is_mock).toBe(false);
  });

  it('displays { error, message } API errors with Retry and Offline Sample fallback', async () => {
    const failingApi = vi
      .fn()
      .mockRejectedValueOnce({
        error: 'scam_engine_down',
        message: 'Scam engine is temporarily unavailable.',
        isTimeout: false,
      })
      .mockResolvedValueOnce({
        flagged: true,
        pressure_score: 75,
        risk_level: 'high',
      });

    const onResultReady = vi.fn();

    render(
      <CheckPage
        onResultReady={onResultReady}
        analyzeApi={failingApi}
        useMockOnly={false}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Pay registration fee now or police arrest' },
    });
    expect(screen.getByTestId('live-signal-preview')).toHaveTextContent(
      /urgency cue/i
    );
    expect(screen.getByTestId('live-signal-preview')).toHaveTextContent(
      /payment \/ otp cue/i
    );
    fireEvent.click(screen.getByRole('button', { name: /check for scam signals/i }));

    const errBox = await screen.findByTestId('scam-check-error');
    expect(errBox).toHaveTextContent('API Error (scam_engine_down)');
    expect(errBox).toHaveTextContent('Scam engine is temporarily unavailable.');

    fireEvent.click(screen.getByRole('button', { name: /retry analysis/i }));
    await waitFor(() => {
      expect(onResultReady).toHaveBeenCalledTimes(1);
    });
  });

  it('shows timeout state when API call times out', async () => {
    const timeoutApi = vi.fn().mockRejectedValue({
      error: 'timeout',
      isTimeout: true,
      message: 'The server took too long to respond.',
    });

    render(
      <CheckPage
        onResultReady={vi.fn()}
        analyzeApi={timeoutApi}
        useMockOnly={false}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Suspicious text' },
    });
    fireEvent.click(screen.getByRole('button', { name: /check for scam signals/i }));

    expect(await screen.findByTestId('scam-check-timeout')).toBeInTheDocument();
  });

  it('renders blackmail ResultPage with no links to photo pages and blue-grey no red flags state', () => {
    const res = buildMockScamAnalysis(
      'Pay to delete your photo within 30 minutes or I will leak your photos!'
    );

    const { rerender } = render(<ResultPage result={res} onCheckAnother={vi.fn()} />);
    const page = screen.getByTestId('scam-result-page');
    expect(screen.getByTestId('playbook-card-blackmail')).toBeInTheDocument();
    expect(page.textContent.toLowerCase()).not.toContain('evidence pdf');

    fireEvent.click(screen.getByRole('button', { name: /show family/i }));
    expect(screen.getByTestId('family-card-modal')).toBeInTheDocument();

    const clean = buildMockScamAnalysis('Team meeting moved to 4 PM tomorrow.');
    rerender(<ResultPage result={clean} onCheckAnother={vi.fn()} />);
    const noRedFlags = screen.getByTestId('scam-no-red-flags-state');
    expect(noRedFlags).toHaveTextContent(/does not prove the message is safe/i);
    expect(noRedFlags.style.backgroundColor).toBe('var(--color-info-soft)');
  });
});
