import { useState } from 'react';
import { AlertTriangle, FileDown, ImageDown, Loader2 } from 'lucide-react';
import { downloadEvidencePdf } from '../../shared/apiClient';

export function EvidenceButton({
  jobId,
  label = 'Download Evidence PDF',
  downloader = downloadEvidencePdf,
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorText, setErrorText] = useState(null);

  async function handleClick() {
    if (!jobId) return;
    setIsDownloading(true);
    setErrorText(null);
    try {
      const { blob, filename } = await downloader(jobId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setErrorText(
        err?.message ||
          'Could not download Evidence PDF. Connect backend /api/photo/evidence to export.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={!jobId || isDownloading}
        className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        style={{ backgroundColor: 'var(--color-photo-teal)' }}
      >
        {isDownloading ? (
          <Loader2 size={17} aria-hidden="true" className="animate-spin" />
        ) : (
          <FileDown size={17} aria-hidden="true" />
        )}
        <span>{isDownloading ? 'Generating PDF…' : label}</span>
      </button>

      {errorText && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--color-risk-soft)',
            borderColor: 'var(--color-risk-border)',
            color: 'var(--color-risk)',
          }}
        >
          <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}
    </div>
  );
}

export function DownloadActions({
  jobId,
  protectedUrl,
  evidenceDownloader = downloadEvidencePdf,
}) {
  function handleDownloadProtected() {
    if (!protectedUrl) return;
    const anchor = document.createElement('a');
    anchor.href = protectedUrl;
    anchor.download = `safesnap-protected-${jobId || 'photo'}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
      <button
        type="button"
        onClick={handleDownloadProtected}
        disabled={!protectedUrl}
        className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-photo-teal-border)',
          color: 'var(--color-photo-teal)',
        }}
      >
        <ImageDown size={17} aria-hidden="true" />
        <span>Download Protected Photo</span>
      </button>

      <EvidenceButton jobId={jobId} downloader={evidenceDownloader} />
    </div>
  );
}
