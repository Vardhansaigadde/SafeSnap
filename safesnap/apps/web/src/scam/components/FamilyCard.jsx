import { useEffect, useState } from 'react';
import { Check, Copy, HeartHandshake, PhoneCall, X } from 'lucide-react';
import { buildFamilyCardText, FAMILY_CARD_RULES } from '../mockScamData';

export function FamilyCard({ open = false, onClose }) {
  const [copied, setCopied] = useState(false);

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

  async function handleCopy() {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(buildFamilyCardText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="family-card-fullscreen-title"
      data-testid="family-card-modal"
      className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-8"
      style={{
        backgroundColor: 'var(--color-bg)',
        color: 'var(--color-text)',
      }}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: 'var(--color-scam-violet)' }}
            >
              <HeartHandshake size={24} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="family-card-fullscreen-title"
                className="m-0 text-2xl font-bold sm:text-3xl"
              >
                Family Safety Card
              </h2>
              <p
                className="m-0 text-sm sm:text-base"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Show this screen to a parent or trusted family member right now.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close family card"
            className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-base font-semibold"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-text)',
            }}
          >
            <X size={20} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <div className="safesnap-card p-6 sm:p-8">
          <ol className="m-0 list-decimal space-y-4 pl-6 text-lg font-semibold leading-relaxed sm:text-xl">
            {FAMILY_CARD_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </div>

        <div
          className="safesnap-card flex flex-col gap-4 p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--color-scam-violet-soft)',
            borderColor: 'var(--color-scam-violet-border)',
          }}
        >
          <div className="flex items-center gap-2.5 text-xl font-bold sm:text-2xl">
            <PhoneCall
              size={24}
              aria-hidden="true"
              style={{ color: 'var(--color-risk)' }}
            />
            <span>
              Call <strong style={{ color: 'var(--color-risk)' }}>1930</strong> (Cyber Crime Helpline)
            </span>
          </div>
          <p className="m-0 text-base sm:text-lg">
            Official portals: <strong>cybercrime.gov.in</strong> · Chakshu:{' '}
            <strong>sancharsaathi.gov.in/sfc</strong>
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-base font-semibold text-white"
              style={{ backgroundColor: 'var(--color-scam-violet)' }}
            >
              {copied ? (
                <>
                  <Check size={19} aria-hidden="true" />
                  <span>Copied Family Card</span>
                </>
              ) : (
                <>
                  <Copy size={19} aria-hidden="true" />
                  <span>Copy Card Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-5 py-3 text-base font-semibold"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <span>Back to Result</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
