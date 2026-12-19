import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { isServerFallbackTimestamp, MOCK_REPORT } from '../mockPhotoData';
import { GradeBadge } from './GradeBadge';
import { ProcessingTracker } from './ProcessingTracker';
import { ProofCard } from './ProofCard';
import { RobustnessChart } from './RobustnessChart';
import { SideBySideEdits } from './SideBySideEdits';
import { TestTable } from './TestTable';
import { WhereItFailsBox } from './WhereItFailsBox';

describe('Task 2 Photo components', () => {
  it('renders GradeBadge variants', () => {
    const { rerender } = render(<GradeBadge grade="Strong" />);
    expect(screen.getByTestId('grade-badge')).toHaveTextContent('Strong');

    rerender(<GradeBadge grade="Partial" />);
    expect(screen.getByTestId('grade-badge')).toHaveTextContent('Partial');

    rerender(<GradeBadge grade="Weak" />);
    expect(screen.getByTestId('grade-badge')).toHaveTextContent('Weak');
  });

  it('renders WhereItFailsBox highlighting fail and partial conditions', () => {
    render(<WhereItFailsBox tests={MOCK_REPORT.tests} />);
    const box = screen.getByTestId('where-it-fails-box');
    expect(box).toHaveTextContent('jpeg75');
    expect(box).toHaveTextContent('resize');
    expect(box).toHaveTextContent(/closed models/i);
  });

  it('renders TestTable rows and empty state', () => {
    const { rerender } = render(<TestTable tests={MOCK_REPORT.tests} />);
    expect(screen.getByTestId('test-table-wrapper')).toBeInTheDocument();
    expect(screen.getAllByText('jpeg75').length).toBeGreaterThan(0);

    rerender(<TestTable tests={[]} />);
    expect(screen.getByTestId('report-tests-empty')).toBeInTheDocument();
  });

  it('renders SideBySideEdits comparison and empty state', () => {
    const { rerender } = render(
      <SideBySideEdits
        editedOriginalUrl={MOCK_REPORT.images.edited_original_url}
        editedProtectedUrl={MOCK_REPORT.images.edited_protected_url}
      />
    );
    expect(screen.getByTestId('side-by-side-edits')).toBeInTheDocument();
    expect(screen.getByText(/precomputed sample/i)).toBeInTheDocument();

    rerender(<SideBySideEdits editedOriginalUrl="" editedProtectedUrl="" />);
    expect(screen.getByTestId('side-by-side-empty')).toBeInTheDocument();
  });

  it('renders collapsible ProofCard and labels server fallback timestamps', () => {
    render(
      <ProofCard
        hashes={MOCK_REPORT.hashes}
        timestamp={MOCK_REPORT.timestamp}
        invisibility={MOCK_REPORT.invisibility}
      />
    );

    const toggle = screen.getByRole('button', {
      name: /provenance & hashes/i,
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('proof-card-body')).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('proof-card-body')).toBeInTheDocument();
    expect(screen.getByTestId('fallback-timestamp-label')).toHaveTextContent(
      'server timestamp (weak evidence)'
    );
    expect(screen.getByTestId('psnr-value')).toHaveTextContent('38.4 dB');
    expect(screen.getByTestId('ssim-value')).toHaveTextContent('0.962');
    expect(
      isServerFallbackTimestamp({
        time: '2026-12-17T09:10:00Z',
        signature: 'abc123',
        label: 'server timestamp (weak evidence)',
        authority: 'local-ed25519',
        is_rfc3161: false,
      })
    ).toBe(true);
    expect(
      isServerFallbackTimestamp({
        time: '2026-12-17T09:10:00Z',
        signature: 'tsa-token',
        label: 'rfc3161 timestamp',
        is_rfc3161: true,
      })
    ).toBe(false);
  });

  it('renders ProcessingTracker states', () => {
    render(<ProcessingTracker status="running" jobId="job-42" />);
    const tracker = screen.getByTestId('processing-tracker');
    expect(tracker).toHaveTextContent('job-42 · running');
    expect(tracker.querySelector('[data-step-state="active"]')).toHaveTextContent(
      'Apply Perturbation'
    );
  });

  it('renders interactive RobustnessChart condition selection and empty state', () => {
    const { rerender } = render(<RobustnessChart tests={MOCK_REPORT.tests} />);

    expect(screen.getByTestId('robustness-chart')).toBeInTheDocument();
    const readout = screen.getByTestId('robustness-selected-readout');
    expect(readout).toHaveTextContent('raw');

    fireEvent.click(screen.getByRole('button', { name: 'jpeg75' }));
    expect(readout).toHaveTextContent('jpeg75');
    expect(readout).toHaveTextContent(/fail/i);

    rerender(<RobustnessChart tests={[]} />);
    expect(screen.getByTestId('robustness-chart-empty')).toBeInTheDocument();
  });
});
