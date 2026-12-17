import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('renders DemoModeBanner only when demoMode flag is true', () => {
    const { rerender } = render(
      <AppShell activeTab="home" onSelectTab={vi.fn()} onLanguageChange={vi.fn()} demoMode>
        <div>Body</div>
      </AppShell>
    );
    expect(screen.getByTestId('demo-mode-banner')).toBeInTheDocument();

    rerender(
      <AppShell activeTab="home" onSelectTab={vi.fn()} onLanguageChange={vi.fn()} demoMode={false}>
        <div>Body</div>
      </AppShell>
    );
    expect(screen.queryByTestId('demo-mode-banner')).not.toBeInTheDocument();
  });

  it('opens and closes PrivacySheet from the privacy icon and on Escape', () => {
    render(
      <AppShell activeTab="home" onSelectTab={vi.fn()} onLanguageChange={vi.fn()}>
        <div>Body</div>
      </AppShell>
    );

    expect(screen.queryByTestId('privacy-sheet')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('privacy-trigger'));
    expect(screen.getByTestId('privacy-sheet')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('privacy-sheet')).not.toBeInTheDocument();
  });

  it('renders LimitsFooter and mobile bottom tabs', () => {
    render(
      <AppShell activeTab="photo" onSelectTab={vi.fn()} onLanguageChange={vi.fn()}>
        <div>Body</div>
      </AppShell>
    );

    expect(screen.getByTestId('limits-footer')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-bottom-tabs')).toBeInTheDocument();
    expect(screen.getByText('1930')).toBeInTheDocument();
  });
});
