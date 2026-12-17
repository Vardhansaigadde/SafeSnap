import { getMessages } from '../shared/i18n';

export function DemoModeBanner({ show = false, apiUrl = '', language = 'en' }) {
  if (!show) return null;

  const t = getMessages(language);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="demo-mode-banner"
      className="border-t px-4 py-2 text-xs sm:text-sm"
      style={{
        backgroundColor: 'var(--color-warn-soft)',
        borderColor: 'var(--color-warn-border)',
        color: 'var(--color-text)',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: 'var(--color-warn)' }}
            aria-hidden="true"
          />
          <span
            className="font-semibold"
            style={{ color: 'var(--color-warn)' }}
          >
            {t.demoBanner.badge}:
          </span>
          <span>{t.demoBanner.text}</span>
        </div>

        <span
          className="rounded-md border px-2 py-0.5 font-mono text-xs"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-warn-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          {t.demoBanner.apiLabel}: {apiUrl || t.demoBanner.localFallback}
        </span>
      </div>
    </div>
  );
}
