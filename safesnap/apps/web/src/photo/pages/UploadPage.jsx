import { useEffect, useId, useState } from 'react';
import {
  Camera,
  ImageDown,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { validateImageFile } from '../../shared/apiClient';
import { getMessages } from '../../shared/i18n';
import { ErrorState, LoadingState } from '../../shared/StateNotice';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadPage({
  language = 'en',
  report = null,
  onSubmitFile,
  onOpenCamera,
  onOpenEditLab,
  isSubmitting = false,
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
  const phoneCaptureId = useId();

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
    <div data-testid="photo-upload-page">
      <section
        className="safesnap-surface-elevated p-5 sm:p-7"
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
            JPG / PNG · max 10 MB
          </span>
        </div>

        <h1
          id="upload-hero-title"
          className="mt-2 mb-0 text-2xl font-bold sm:text-3xl"
          style={{ color: 'var(--color-text)' }}
        >
          {t.photo.uploadTitle}
        </h1>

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
                  ? selectedFile.name
                  : 'Drop JPG or PNG here, or click to upload'}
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
            </div>
          )}

          {isSubmitting && (
            <LoadingState
              title="Protecting photo…"
              description={jobStatusText || 'Processing photo…'}
              testId="upload-loading-state"
            />
          )}

          {displayedError && (
            <ErrorState
              title={
                isTimedOut
                  ? 'Upload timed out'
                  : errorCode
                  ? `API Error (${errorCode})`
                  : 'Could not protect photo'
              }
              description={displayedError}
              isTimeout={isTimedOut}
              onRetry={selectedFile ? () => onSubmitFile(selectedFile) : undefined}
              retryLabel="Retry Upload"
              testId="upload-error-state"
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {selectedFile && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>{isSubmitting ? 'Processing…' : t.photo.protectBtn}</span>
              </button>
            )}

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

            <input
              id={phoneCaptureId}
              data-testid="phone-camera-capture-input"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
              className="sr-only"
              disabled={isSubmitting}
            />
            <label
              htmlFor={phoneCaptureId}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-slate-50"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Camera size={16} aria-hidden="true" />
              <span>Take Photo (Mobile)</span>
            </label>
          </div>
        </form>

        {report && !isSubmitting && (
          <div
            data-testid="protect-side-by-side"
            className="mt-6 border-t pt-5"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-bold" style={{ color: 'var(--color-text)' }}>
                Original vs. Protected
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {report.images?.protected_url && (
                  <a
                    href={report.images.protected_url}
                    download={`safesnap-protected-${report.job_id}.png`}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white no-underline"
                    style={{ backgroundColor: 'var(--color-photo-teal)' }}
                  >
                    <ImageDown size={15} aria-hidden="true" />
                    <span>Download Protected PNG</span>
                  </a>
                )}
                {onOpenEditLab && (
                  <button
                    type="button"
                    onClick={onOpenEditLab}
                    className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-photo-teal-border)',
                      color: 'var(--color-photo-teal)',
                    }}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    <span>Test in Edit Lab</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <figure
                className="m-0 overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <img
                  src={report.images?.original_url}
                  alt="Original normalized photo"
                  className="block max-h-64 w-full object-contain"
                />
                <figcaption className="border-t px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--color-border)' }}>
                  Original
                </figcaption>
              </figure>

              <figure
                className="m-0 overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-photo-teal-border)',
                }}
              >
                <img
                  src={report.images?.protected_url}
                  alt="Protected photo with watermark and policy"
                  className="block max-h-64 w-full object-contain"
                />
                <figcaption
                  className="border-t px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-photo-teal-soft)',
                    borderColor: 'var(--color-photo-teal-border)',
                    color: 'var(--color-photo-teal)',
                  }}
                >
                  Protected PNG
                </figcaption>
              </figure>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
