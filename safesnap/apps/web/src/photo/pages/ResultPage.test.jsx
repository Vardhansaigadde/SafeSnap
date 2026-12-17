import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MOCK_REPORT } from '../mockPhotoData';
import { ResultPage } from './ResultPage';

describe('ResultPage', () => {
  it('renders protected result summary, slider, side-by-side edits, failure box, and downloads', () => {
    render(<ResultPage report={MOCK_REPORT} onOpenReport={vi.fn()} />);

    expect(screen.getByTestId('photo-result-page')).toBeInTheDocument();
    expect(screen.getByTestId('grade-badge')).toHaveTextContent('Partial');
    expect(screen.getByTestId('before-after-stage')).toBeInTheDocument();
    expect(screen.getByTestId('side-by-side-edits')).toBeInTheDocument();
    expect(screen.getByTestId('where-it-fails-box')).toBeInTheDocument();
    expect(screen.getByTestId('proof-card')).toBeInTheDocument();
  });

  it('renders loading, error/timeout, and empty states', () => {
    const { rerender } = render(<ResultPage report={null} isLoading />);
    expect(screen.getByTestId('result-loading-state')).toBeInTheDocument();

    rerender(<ResultPage report={null} errorMessage="Timed out" isTimedOut />);
    expect(screen.getByTestId('result-error-state')).toHaveTextContent(/timed out/i);

    rerender(<ResultPage report={null} />);
    expect(screen.getByTestId('result-empty-state')).toBeInTheDocument();
  });
});
