import { useEffect, useId, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { validateImageFile } from '../../shared/apiClient';
import {
  HONEST_SCOPE_SUMMARY,
  KNOWN_LIMITS,
  UPLOAD_CONSENT_NOTE,
} from '../../shared/claims';
import { getMessages } from '../../shared/i18n';
import { ErrorState, LoadingState } from '../../shared/StateNotice';
import { ProcessingTracker } from '../components/ProcessingTracker';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadPage({
  language = 'en',
  onSubmitFile,
  onOpenCamera,
  onOpenSampleReport,
  isSubmitting = false,
  jobStatus = 'queued',
  jobStatusText = '',
  errorMessage = null,
  errorCode = null,
  isTimedOut = false,
}) {
  const t = getMessages(language);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputId = useId();

  useEffect(() => {
    return () => {
      if (previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileSelection(file) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setLocalError(validation.error);
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    setLocalError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleClearSelection() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setLocalError(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!selectedFile) {
      setLocalError('Please choose a JPG or PNG photo to protect.');
      return;
    }
    onSubmitFile(selectedFile);
  }

  const displayedError = localError || errorMessage;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12" data-testid="photo-upload-page">
      <section
        className="safesnap-surface-elevated p-5 sm:p-7 lg:col-span-8"
        aria-labelledby="upload-hero-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--color-photo-teal)' }}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Photo Protection</span>
          </span>
          <span
            className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            JPG or PNG · max 10 MB · 512–768 px
          </span>
        </div>

        <h1
          id="upload-hero-title"
          className="mt-2 mb-1.5 text-2xl font-bold sm:text-3xl"
          style={{ color: 'var(--color-text)' }}
        >
          {t.photo.uploadTitle}
        </h1>
        <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Strips GPS metadata, adds open-source edit protection, and seals provenance.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileSelection(e.dataTransfer?.files?.[0]);
            }}
            className="rounded-2xl border-2 border-dashed p-7 text-center transition-all hover:border-teal-600/60"
            style={{
              backgroundColor: isDragging
                ? 'var(--color-photo-teal-soft)'
                : 'var(--color-surface-tint)',
              borderColor: isDragging
                ? 'var(--color-photo-teal)'
                : 'var(--color-border-strong)',
            }}
          >
            <input
              id={inputId}
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
              className="sr-only"
              disabled={isSubmitting}
            />
            <label
              htmlFor={inputId}
              className="flex cursor-pointer flex-col items-center gap-2.5"
            >
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--color-photo-teal-soft)',
                  color: 'var(--color-photo-teal)',
                }}
              >
                <Upload size={22} aria-hidden="true" />
              </span>
              <span className="text-sm font-bold sm:text-base">
                {selectedFile
                  ? `Ready: ${selectedFile.name}`
                  : 'Drop JPG or PNG here, or click to upload'}
              </span>
              <span
                className="text-xs"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Auto-strips EXIF &amp; location tags
              </span>
            </label>
          </div>

          {previewUrl && selectedFile && (
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span style={{ color: 'var(--color-text-muted)' }}>
                  {selectedFile.name} · {formatBytes(selectedFile.size)}
                </span>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  disabled={isSubmitting}
                  className="tap-target inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-text)',
                  }}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
              <img
                src={previewUrl}
                alt="Selected preview"
                className="mx-auto max-h-64 w-full rounded-xl object-contain"
              />
              <div
                className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 font-mono text-[11px]"
                style={{
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-muted)',
                }}
              >
                <span
                  className="rounded-md px-2 py-0.5 font-semibold"
                  style={{
                    backgroundColor: 'var(--color-photo-teal-soft)',
                    color: 'var(--color-photo-teal)',
                  }}
                >
                  Pipeline: EXIF strip
                </span>
                <span>512–768 px PNG</span>
                <span>·</span>
                <span>SHA-256 + edit verification</span>
              </div>
            </div>
          )}

          {isSubmitting && (
            <div className="flex flex-col gap-3">
              <ProcessingTracker status={jobStatus} />
              <LoadingState
                title="Protecting photo…"
                description={jobStatusText || 'Uploading and polling protection job status…'}
                testId="upload-loading-state"
              />
            </div>
          )}

          {displayedError && (
            <ErrorState
              title={
                isTimedOut
                  ? 'Upload or job polling timed out'
                  : errorCode
                  ? `API Error (${errorCode})`
                  : 'Could not protect photo'
              }
              description={displayedError}
              isTimeout={isTimedOut}
              onRetry={selectedFile ? () => onSubmitFile(selectedFile) : undefined}
              retryLabel="Retry Upload"
              testId="upload-error-state"
              actions={
                onOpenSampleReport && (
                  <button
                    type="button"
                    onClick={onOpenSampleReport}
                    className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--color-photo-teal)' }}
                  >
                    <FileText size={16} aria-hidden="true" />
                    <span>{t.photo.sampleBtn}</span>
                  </button>
                )
              }
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={!selectedFile || isSubmitting}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
              style={{ backgroundColor: 'var(--color-photo-teal)' }}
            >
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{isSubmitting ? 'Processing…' : t.photo.protectBtn}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCamera}
              disabled={isSubmitting}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-slate-50"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Camera size={17} aria-hidden="true" />
              <span>{t.photo.cameraBtn}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSampleReport}
              disabled={isSubmitting}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-teal-50/60"
              style={{
                backgroundColor: 'var(--color-photo-teal-soft)',
                borderColor: 'var(--color-photo-teal-border)',
                color: 'var(--color-photo-teal)',
              }}
            >
              <FileText size={17} aria-hidden="true" />
              <span>{t.photo.sampleBtn}</span>
            </button>
          </div>
        </form>
      </section>

      <aside className="flex flex-col gap-4 lg:col-span-4" aria-label="SafeSnap Photo workflow and privacy">
        <section className="safesnap-card divide-y p-5" style={{ borderColor: 'var(--color-border)' }}>
          <div className="pb-4">
            <h2 className="mt-0 mb-3 text-sm font-bold" style={{ color: 'var(--color-photo-teal)' }}>
              Protection workflow
            </h2>
            <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm">
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  1
                </span>
                <div>
                  <div className="font-semibold">Strip and protect</div>
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Removes EXIF metadata and applies edit protection
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  2
                </span>
                <div>
                  <div className="font-semibold">Review honest results</div>
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Visual comparison and compression limits
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  3
                </span>
                <div>
                  <div className="font-semibold">Export Evidence Pack</div>
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    SHA-256 hash and 1930 reporting PDF
                  </div>
                </div>
              </li>
            </ol>
          </div>

          <div className="py-4">
            <h2 className="mt-0 mb-2.5 text-sm font-bold" style={{ color: 'var(--color-text)' }}>
              Included in every job
            </h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {[
                'Invisible DCT provenance watermark',
                'Original & protected SHA-256 hashes',
                'RFC 3161 or labelled server timestamp',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 size={14} aria-hidden="true" style={{ color: 'var(--color-photo-teal)' }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4">
            <div
              className="flex items-center gap-1.5 text-sm font-bold"
              style={{ color: 'var(--color-ok)' }}
            >
              <Lock size={14} aria-hidden="true" />
              <span>Privacy and scope</span>
            </div>
            <p className="mt-1.5 mb-0 text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              {UPLOAD_CONSENT_NOTE} Open-source tested only; heavy JPEG weakens effect.
            </p>
          </div>
        </section>
      </aside>
    </div>
  );
}
