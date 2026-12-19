import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SourceFinderPage } from './SourceFinderPage';
import { EvidencePage } from './EvidencePage';
import { MOCK_REPORT } from '../mockPhotoData';

describe('SourceFinderPage & EvidencePage', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:suspect-preview');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('renders empty state and displays sample Source Finder match', () => {
    render(<SourceFinderPage />);
    expect(screen.getByTestId('finder-empty-state')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view sample match/i }));
    expect(screen.getByTestId('finder-match-badge')).toHaveTextContent(/match found/i);
    expect(screen.getByTestId('finder-confidence')).toHaveTextContent('89.0%');
  });

  it('submits suspicious + original images to finderHandler and handles missing diff map', async () => {
    const finderHandler = vi.fn().mockResolvedValue({
      match: false,
      confidence: 0.14,
      phash_distance: 28,
      ssim: 0.112,
      inliers: 2,
      diff_map_url: '',
    });

    render(<SourceFinderPage finderHandler={finderHandler} />);
    const suspiciousInput = screen.getByTestId('finder-suspicious-input');
    const originalInput = screen.getByTestId('finder-original-input');
    const suspiciousFile = new File(['suspect'], 'edited.png', { type: 'image/png' });
    const originalFile = new File(['orig'], 'original.png', { type: 'image/png' });

    fireEvent.change(suspiciousInput, { target: { files: [suspiciousFile] } });
    fireEvent.change(originalInput, { target: { files: [originalFile] } });
    fireEvent.click(screen.getByRole('button', { name: /compare & find match/i }));

    await waitFor(() => {
      expect(screen.getByTestId('finder-match-badge')).toHaveTextContent(/no match found/i);
    });
    expect(finderHandler).toHaveBeenCalledWith(suspiciousFile, originalFile);
    expect(screen.getByTestId('finder-metrics')).toHaveTextContent('dist=28 · inliers=2');
    expect(screen.getByTestId('finder-ssim')).toHaveTextContent('0.112');
    expect(screen.getByTestId('finder-diff-empty')).toBeInTheDocument();
  });

  it('renders EvidencePage empty state without report and download button with report', () => {
    const { rerender } = render(<EvidencePage report={null} onOpenUpload={vi.fn()} />);
    expect(screen.getByTestId('evidence-empty-state')).toBeInTheDocument();

    rerender(<EvidencePage report={MOCK_REPORT} onOpenUpload={vi.fn()} />);
    expect(screen.getByRole('button', { name: /download evidence pdf/i })).toBeEnabled();
  });
});
