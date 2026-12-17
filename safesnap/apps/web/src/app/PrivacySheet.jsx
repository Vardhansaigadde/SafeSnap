import { useEffect } from 'react';
import { Lock, X } from 'lucide-react';
import { getMessages } from '../shared/i18n';

export function PrivacySheet({ open, onClose, language = 'en' }) {
  const t = getMessages(language);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-sheet-title"
        data-testid="privacy-sheet"
        className="w-full max-w-lg rounded-t-2xl border p-5 sm:rounded-2xl sm:p-6"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--color-brand-indigo-soft)',
                color: 'var(--color-brand-indigo)',
              }}
            >
              <Lock size={19} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="privacy-sheet-title"
                className="m-0 text-lg font-bold"
                style={{ color: 'var(--color-text)' }}
              >
                {t.privacySheet.title}
              </h2>
              <p
                className="m-0 text-sm"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {t.privacySheet.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.privacySheet.closeLabel}
            className="tap-target inline-flex cursor-pointer items-center justify-center rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-text)',
            }}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <ul
          className="mt-4 mb-5 list-disc space-y-2 pl-5 text-sm"
          style={{ color: 'var(--color-text)' }}
        >
          {t.privacySheet.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="tap-target w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--color-brand-indigo)' }}
        >
          {t.privacySheet.closeLabel}
        </button>
      </section>
    </div>
  );
}
