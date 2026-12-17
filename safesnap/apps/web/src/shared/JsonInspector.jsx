import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Code2, Copy } from 'lucide-react';

export function JsonInspector({
  data,
  title = 'Inspect API JSON Payload',
  testId = 'json-inspector',
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const formatted = JSON.stringify(data, null, 2);

  async function handleCopy() {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <section
      data-testid={testId}
      className="safesnap-card overflow-hidden"
      aria-label={title}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="tap-target flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <span className="flex items-center gap-2.5">
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-brand-indigo)',
            }}
          >
            <Code2 size={16} aria-hidden="true" />
          </span>
          <span>
            <span
              className="block text-sm font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              {title}
            </span>
            <span
              className="block font-mono text-xs"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Live JSON contract payload
            </span>
          </span>
        </span>

        {open ? (
          <ChevronUp size={18} aria-hidden="true" />
        ) : (
          <ChevronDown size={18} aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          data-testid={`${testId}-body`}
          className="border-t bg-slate-950 p-4 text-slate-100"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-slate-400">
              application/json
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy JSON payload"
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check size={14} aria-hidden="true" className="text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
          <pre
            className="m-0 max-h-80 overflow-auto rounded-xl bg-slate-900/90 p-3.5 font-mono text-xs leading-relaxed text-emerald-300"
          >
            <code>{formatted}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
