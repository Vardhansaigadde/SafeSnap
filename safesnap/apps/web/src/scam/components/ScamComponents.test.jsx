import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FamilyCard } from './FamilyCard';
import { HighlightedText } from './HighlightedText';
import { PlaybookCard } from './PlaybookCard';
import { PressureMeter } from './PressureMeter';
import { ReportRouteButtons } from './ReportRouteButtons';
import { buildMockScamAnalysis } from '../mockScamData';

describe('Task 3 Scam components', () => {
  it('renders accessible PressureMeter gauge with ARIA meter attributes', () => {
    render(<PressureMeter score={82} riskLevel="critical" />);
    const meter = screen.getByRole('meter', { name: /scam pressure gauge/i });
    expect(meter).toHaveAttribute('aria-valuenow', '82');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    expect(screen.getByTestId('pressure-score-badge')).toHaveTextContent(
      '82/100 · CRITICAL PRESSURE'
    );
  });

  it('toggles tap-for-explanation when a highlighted tactic phrase is clicked', () => {
    const res = buildMockScamAnalysis(
      'Pay to delete your photo within 30 minutes!'
    );

    render(<HighlightedText text={res.input_text} tactics={res.tactics} />);

    const phraseBtn = screen.getByRole('button', { name: /pay to delete/i });
    expect(phraseBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('tactic-explanation-box')).not.toBeInTheDocument();

    fireEvent.click(phraseBtn);
    expect(phraseBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('tactic-explanation-box')).toHaveTextContent(
      /extortion threat/i
    );

    fireEvent.click(screen.getByRole('button', { name: /close tactic explanation/i }));
    expect(screen.queryByTestId('tactic-explanation-box')).not.toBeInTheDocument();
  });

  it('renders PlaybookCard numbered actions changing when alreadyPaid is true', () => {
    const unpaid = buildMockScamAnalysis('Pay registration fee to confirm your slot', {
      alreadyPaid: false,
    });
    const paid = buildMockScamAnalysis('Pay registration fee to confirm your slot', {
      alreadyPaid: true,
    });

    const { rerender } = render(
      <PlaybookCard
        playbook={unpaid.matched_playbooks[0]}
        actions={unpaid.actions}
        alreadyPaid={false}
      />
    );
    expect(screen.getByTestId('playbook-numbered-actions')).toHaveTextContent(
      /do not pay any registration/i
    );

    rerender(
      <PlaybookCard
        playbook={paid.matched_playbooks[0]}
        actions={paid.actions}
        alreadyPaid
      />
    );
    expect(screen.getByTestId('playbook-numbered-actions')).toHaveTextContent(
      /call 1930 immediately/i
    );
  });

  it('opens full-screen FamilyCard and closes on Escape', () => {
    const onClose = vi.fn();
    render(<FamilyCard open onClose={onClose} />);
    expect(screen.getByTestId('family-card-modal')).toBeInTheDocument();
    expect(screen.getByText(/1930/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders ReportRouteButtons for Chakshu, 1930, and cybercrime.gov.in', () => {
    render(<ReportRouteButtons alreadyPaid />);
    const container = screen.getByTestId('report-route-buttons');
    expect(container).toHaveTextContent(/chakshu/i);
    expect(container).toHaveTextContent(/1930/i);
    expect(container).toHaveTextContent(/cybercrime\.gov\.in/i);
  });
});
