import { useState } from 'react';
import { ImagePlus, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getMessages, SUPPORTED_LANGUAGES } from '../shared/i18n';
import { DemoModeBanner } from './DemoModeBanner';
import { LimitsFooter } from './LimitsFooter';
import { PrivacySheet } from './PrivacySheet';

export function AppShell({
  activeTab = 'home',
  onSelectTab,
  language = 'en',
  onLanguageChange,
  demoMode = false,
  apiUrl = '',
  children,
}) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const t = getMessages(language);

  const tabs = [
    {
      id: 'photo',
      label: t.tabs.photo,
      Icon: ImagePlus,
      activeColor: 'var(--color-photo-teal)',
      activeBorder: 'var(--color-photo-teal-border)',
    },
    {
      id: 'scam',
      label: t.tabs.scam,
      Icon: ShieldAlert,
      activeColor: 'var(--color-scam-violet)',
      activeBorder: 'var(--color-scam-violet-border)',
    },
  ];

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      <a href="#main-content" className="skip-link">
        {t.skipToMain}
      </a>

      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.88)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            aria-label={t.homeAriaLabel}
            className="tap-target inline-flex cursor-pointer items-center gap-2.5 rounded-xl px-1 text-left"
          >
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
              style={{
                background:
                  'linear-gradient(135deg, var(--color-brand-indigo), var(--color-brand-indigo-hover))',
              }}
            >
              <ShieldCheck size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="font-display block text-base font-bold leading-tight tracking-tight">
                {t.brandName}
              </span>
              <span
                className="hidden text-xs sm:block"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {t.brandTag}
              </span>
            </span>
          </button>

          <nav
            aria-label="Primary modules"
            className="hidden items-center gap-1 rounded-2xl border p-1 md:flex"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border)',
            }}
          >
            {tabs.map(({ id, label, Icon, activeColor, activeBorder }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all"
                  style={{
                    backgroundColor: isActive ? 'var(--color-surface)' : 'transparent',
                    color: isActive ? activeColor : 'var(--color-text-muted)',
                    border: isActive
                      ? `1px solid ${activeBorder}`
                      : '1px solid transparent',
                    boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex items-center rounded-xl border p-0.5"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              {SUPPORTED_LANGUAGES.map((lang) => {
                const selected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={selected}
                    title={lang.nativeName}
                    onClick={() => onLanguageChange(lang.code)}
                    className="tap-target inline-flex cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: selected
                        ? 'var(--color-surface)'
                        : 'transparent',
                      color: selected
                        ? 'var(--color-brand-indigo)'
                        : 'var(--color-text-muted)',
                      boxShadow: selected ? 'var(--shadow-xs)' : 'none',
                    }}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              aria-label={t.privacyButtonLabel}
              data-testid="privacy-trigger"
              className="tap-target inline-flex cursor-pointer items-center justify-center rounded-xl border p-2 transition-colors hover:bg-slate-50"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Lock size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <DemoModeBanner show={demoMode} apiUrl={apiUrl} language={language} />
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8"
      >
        {children}
      </main>

      <LimitsFooter language={language} />

      <nav
        aria-label="Mobile module tabs"
        data-testid="mobile-bottom-tabs"
        className="fixed right-0 bottom-0 left-0 z-30 border-t px-3 py-1.5 backdrop-blur-md md:hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
          {tabs.map(({ id, label, Icon, activeColor, activeBorder }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold"
                style={{
                  backgroundColor: isActive ? 'var(--color-surface)' : 'transparent',
                  color: isActive ? activeColor : 'var(--color-text-muted)',
                  border: isActive
                    ? `1px solid ${activeBorder}`
                    : '1px solid transparent',
                  boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                }}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <PrivacySheet
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        language={language}
      />
    </div>
  );
}
