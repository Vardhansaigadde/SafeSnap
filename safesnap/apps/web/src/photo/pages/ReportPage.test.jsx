import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MOCK_REPORT } from '../mockPhotoData';
import { ReportPage } from './ReportPage';

describe('ReportPage', () => {
  it('renders tracker, grade, slider, where-it-fails, side-by-side edits, test table, proof card, and downloads', async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:pdf-url');
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const okDownloader = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF'], { type: 'application/pdf' }),
      filename: 'evidence.pdf',
    });

    render(
      <ReportPage
        report={MOCK_REPORT}
        onProtectAnother={vi.fn()}
        evidenceDownloader={okDownloader}
      />
    );

    expect(screen.getByTestId('processing-tracker')).toBeInTheDocument();
    expect(screen.getByTestId('grade-badge')).toHaveTextContent('Partial');
    expect(screen.getByTestId('before-after-stage')).toBeInTheDocument();
    expect(screen.getByTestId('where-it-fails-box')).toBeInTheDocument();
    expect(screen.getByTestId('side-by-side-edits')).toBeInTheDocument();
    expect(screen.getByTestId('test-table-wrapper')).toBeInTheDocument();
    expect(screen.queryByTestId('robustness-chart')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /show metric curve/i }));
    expect(screen.getByTestId('robustness-chart')).toBeInTheDocument();
    expect(screen.getByTestId('proof-card')).toBeInTheDocument();
    expect(screen.getByTestId('policy-card')).toBeInTheDocument();
    expect(screen.getByTestId('robustness-table-card')).toBeInTheDocument();
    expect(screen.getByTestId('commercial-tests-card')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /download protected photo/i })
    ).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: /download evidence pdf/i }));
    await waitFor(() => {
      expect(okDownloader).toHaveBeenCalledWith(MOCK_REPORT.job_id);
    });

    clickSpy.mockRestore();
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('renders loading, timeout error, and empty states', () => {
    const { rerender } = render(
      <ReportPage report={null} isLoading onProtectAnother={vi.fn()} />
    );
    expect(screen.getByTestId('report-loading-state')).toBeInTheDocument();

    rerender(
      <ReportPage
        report={null}
        errorMessage="Timed out"
        isTimedOut
        onProtectAnother={vi.fn()}
      />
    );
    expect(screen.getByTestId('report-error-state')).toHaveTextContent(/timed out/i);

    rerender(<ReportPage report={null} onProtectAnother={vi.fn()} />);
    expect(screen.getByTestId('report-empty-state')).toBeInTheDocument();
  });
});
