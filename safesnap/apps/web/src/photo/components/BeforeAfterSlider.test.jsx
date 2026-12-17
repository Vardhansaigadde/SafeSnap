import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BeforeAfterSlider } from './BeforeAfterSlider';

describe('BeforeAfterSlider', () => {
  it('updates clip-path on range change and keyboard arrow keys', () => {
    render(
      <BeforeAfterSlider
        beforeSrc="data:image/png;base64,orig"
        afterSrc="data:image/png;base64,prot"
      />
    );

    const range = screen.getByRole('slider', {
      name: /before and after comparison slider/i,
    });
    const stage = screen.getByTestId('before-after-stage');
    const overlay = screen.getByTestId('before-after-overlay');

    expect(overlay).toHaveStyle({ clipPath: 'inset(0 50% 0 0)' });

    fireEvent.change(range, { target: { value: '75' } });
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 25% 0 0)' });

    fireEvent.keyDown(stage, { key: 'ArrowLeft', shiftKey: true });
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 35% 0 0)' });

    fireEvent.keyDown(stage, { key: 'End' });
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 0% 0 0)' });

    fireEvent.keyDown(stage, { key: 'Home' });
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 100% 0 0)' });
  });

  it('toggles Show difference overlay when diffMapSrc is provided', () => {
    render(
      <BeforeAfterSlider
        beforeSrc="data:image/png;base64,orig"
        afterSrc="data:image/png;base64,prot"
        diffMapSrc="data:image/png;base64,diff"
      />
    );

    const toggle = screen.getByRole('button', { name: /show difference/i });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: /hide difference/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByAltText('Difference Map')).toBeInTheDocument();
  });

  it('supports 25%, 50%, and 75% quick-split preset buttons', () => {
    render(
      <BeforeAfterSlider
        beforeSrc="data:image/png;base64,orig"
        afterSrc="data:image/png;base64,prot"
      />
    );

    const overlay = screen.getByTestId('before-after-overlay');
    const btn25 = screen.getByRole('button', { name: '25%' });
    const btn75 = screen.getByRole('button', { name: '75%' });

    fireEvent.click(btn25);
    expect(btn25).toHaveAttribute('aria-pressed', 'true');
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 75% 0 0)' });

    fireEvent.click(btn75);
    expect(btn75).toHaveAttribute('aria-pressed', 'true');
    expect(overlay).toHaveStyle({ clipPath: 'inset(0 25% 0 0)' });
  });

  it('renders empty state when comparison images are missing', () => {
    render(<BeforeAfterSlider beforeSrc="" afterSrc="" />);
    expect(screen.getByTestId('before-after-empty')).toBeInTheDocument();
  });
});
