import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Lock } from 'lucide-react';
import { isServerFallbackTimestamp } from '../mockPhotoData';

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!value || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!value}
      aria-label={`Copy ${label}`}
      className="tap-target inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border-strong)',
        color: 'var(--color-text)',
      }}
    >
      {copied ? (
        <>
          <Check size={14} aria-hidden="true" style={{ color: 'var(--color-ok)' }} />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy size={14} aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function ProofCard({
  hashes,
  timestamp,
  invisibility,
  defaultExpanded = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isFallbackTs = isServerFallbackTimestamp(timestamp);

  return (
    <section
      aria-labelledby="proof-card-heading"
      data-testid="proof-card"
      className="safesnap-card overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="tap-target flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <span className="flex items-center gap-2.5">
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'var(--color-photo-teal-soft)',
              color: 'var(--color-photo-teal)',
            }}
          >
            <Lock size={17} aria-hidden="true" />
          </span>
          <span>
            <span
              id="proof-card-heading"
              className="block text-base font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              Provenance &amp; Hashes (Supporting Evidence)
            </span>
            <span
              className="block text-xs"
              style={{ color: 'var(--color-text-muted)' }}
            >
              SHA-256 hashes, invisibility scores, and timestamp — evidence, not legal proof
            </span>
          </span>
        </span>

        {expanded ? (
          <ChevronUp size={20} aria-hidden="true" />
        ) : (
          <ChevronDown size={20} aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div
          data-testid="proof-card-body"
          className="flex flex-col gap-4 border-t px-5 py-4"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div
                className="text-xs font-medium"
                style={{ color: 'var(--color-text-muted)' }}
              >
                PSNR (higher = closer to original)
              </div>
              <div data-testid="psnr-value" className="mt-0.5 text-lg font-bold">
                {Number(invisibility?.psnr ?? 0).toFixed(1)} dB
              </div>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div
                className="text-xs font-medium"
                style={{ color: 'var(--color-text-muted)' }}
              >
                SSIM (1.0 = identical structure)
              </div>
              <div data-testid="ssim-value" className="mt-0.5 text-lg font-bold">
                {Number(invisibility?.ssim ?? 0).toFixed(3)}
              </div>
            </div>
          </div>

          <dl className="m-0 flex flex-col gap-3">
            <div>
              <dt
                className="text-xs font-semibold"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Original SHA-256
              </dt>
              <dd className="mt-1 ml-0 flex flex-wrap items-center gap-2">
                <code
                  className="max-w-full flex-1 break-all rounded-lg border px-2.5 py-1.5 font-mono text-xs"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  {hashes?.original_sha256 || 'Unavailable'}
                </code>
                <CopyButton
                  value={hashes?.original_sha256}
                  label="Original SHA-256"
                />
              </dd>
            </div>

            <div>
              <dt
                className="text-xs font-semibold"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Protected SHA-256
              </dt>
              <dd className="mt-1 ml-0 flex flex-wrap items-center gap-2">
                <code
                  className="max-w-full flex-1 break-all rounded-lg border px-2.5 py-1.5 font-mono text-xs"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  {hashes?.protected_sha256 || 'Unavailable'}
                </code>
                <CopyButton
                  value={hashes?.protected_sha256}
                  label="Protected SHA-256"
                />
              </dd>
            </div>

            <div>
              <dt className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span style={{ color: 'var(--color-text-muted)' }}>Timestamp</span>
                {isFallbackTs && (
                  <span
                    data-testid="fallback-timestamp-label"
                    className="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-warn-soft)',
                      borderColor: 'var(--color-warn-border)',
                      color: 'var(--color-warn)',
                    }}
                  >
                    server timestamp (weak evidence)
                  </span>
                )}
              </dt>
              <dd className="mt-1 ml-0 flex flex-col gap-1">
                <span className="text-sm font-medium">
                  {timestamp?.time || 'Unavailable'}
                </span>
                <code
                  className="max-w-full break-all rounded-lg border px-2.5 py-1.5 font-mono text-xs"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  {timestamp?.signature || 'Unsigned'}
                </code>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
