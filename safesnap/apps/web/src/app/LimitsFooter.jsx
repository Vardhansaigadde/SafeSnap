import { ExternalLink, Info, PhoneCall } from 'lucide-react';
import { getMessages } from '../shared/i18n';

export function LimitsFooter({ language = 'en' }) {
  const t = getMessages(language);

  return (
    <footer
      aria-labelledby="limits-footer-heading"
      data-testid="limits-footer"
      className="border-t px-4 py-4 pb-20 md:py-5"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2.5">
          <Info
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--color-info)' }}
          />
          <div>
            <h2
              id="limits-footer-heading"
              className="m-0 text-xs font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              {t.footer.heading}
            </h2>
            <p
              className="mt-0.5 mb-0 max-w-2xl text-xs leading-relaxed"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {t.footer.summary}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--color-risk-soft)',
              borderColor: 'var(--color-risk-border)',
              color: 'var(--color-risk)',
            }}
          >
            <PhoneCall size={13} aria-hidden="true" />
            <span className="tabular-nums">{t.footer.helplineNumber}</span>
          </span>

          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noreferrer"
            className="tap-target inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold no-underline transition-colors hover:bg-slate-50"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-brand-indigo)',
            }}
          >
            <span>{t.footer.cybercrimeLabel}</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>

          <a
            href="https://sancharsaathi.gov.in/sfc"
            target="_blank"
            rel="noreferrer"
            className="tap-target inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold no-underline transition-colors hover:bg-slate-50"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-brand-indigo)',
            }}
          >
            <span>{t.footer.chakshuLabel}</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
