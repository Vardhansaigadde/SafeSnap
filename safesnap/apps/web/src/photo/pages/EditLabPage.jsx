import { useEffect, useId, useState } from 'react';
import {
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  detectEditLabImage,
  generateEditLabImage,
  resolveApiAssetUrl,
  validateImageFile,
} from '../../shared/apiClient';
import { EmptyState, ErrorState, LoadingState } from '../../shared/StateNotice';

const QUICK_PROMPTS = [
  'change the background to a beach',
  'sunset golden studio backdrop',
  'green forest park background',
  'night neon city backdrop',
];

export function EditLabPage({
  apiUrl = '',
  report = null,
  detectHandler = detectEditLabImage,
  editHandler = generateEditLabImage,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [prompt, setPrompt] = useState('change the background to a beach');
  const [detectState, setDetectState] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editResult, setEditResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const inputId = useId();
  const promptId = useId();

  useEffect(() => {
    return () => {
      if (previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function runDetect(file) {
    setIsDetecting(true);
    setDetectState(null);
    setErrorMessage(null);
    setErrorCode(null);
    try {
      const res = apiUrl
        ? await detectHandler(file, { baseUrl: apiUrl })
        : await detectHandler(file);
      setDetectState(res);
    } catch (err) {
      setErrorCode(err?.error || null);
      setErrorMessage(err?.message || 'Could not detect protection status.');
    } finally {
      setIsDetecting(false);
    }
  }

  function handleSelectFile(file) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorCode('invalid_file');
      setErrorMessage(validation.error);
      setSelectedFile(null);
      setPreviewUrl(null);
      setDetectState(null);
      return;
    }

    setErrorMessage(null);
    setErrorCode(null);
    setEditResult(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    runDetect(file);
  }

  async function pickFromProtectSession(kind) {
    const rawUrl =
      kind === 'original'
        ? report?.images?.original_url
        : report?.images?.protected_url;
    if (!rawUrl || String(rawUrl).startsWith('data:image/svg+xml')) return;

    try {
      setErrorMessage(null);
      const resp = await fetch(rawUrl);
      if (!resp.ok) {
        throw new Error(`Could not load ${kind} photo from Protect session.`);
      }
      const blob = await resp.blob();
      const file = new File(
        [blob],
        `${report?.job_id || 'safesnap'}_${kind}.png`,
        { type: 'image/png' }
      );
      handleSelectFile(file);
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to load photo from Protect page.');
    }
  }

  async function handleGenerate(event) {
    event.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Please upload an image or pick one from the Protect page.');
      return;
    }
    if (!prompt.trim()) {
      setErrorCode('empty_prompt');
      setErrorMessage('Please enter an edit prompt first.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);
    setErrorCode(null);
    setEditResult(null);

    try {
      const res = apiUrl
        ? await editHandler(selectedFile, prompt.trim(), { baseUrl: apiUrl })
        : await editHandler(selectedFile, prompt.trim());
      setEditResult(res);
      if (res.status === 'protected') {
        setDetectState((prev) => ({
          ...(prev || {}),
          status: 'protected',
          method: res.method || prev?.method || 'watermark',
        }));
      }
    } catch (err) {
      setErrorCode(err?.error || null);
      setErrorMessage(err?.message || 'Edit Lab failed to process this image.');
    } finally {
      setIsGenerating(false);
    }
  }

  const canPickFromProtect =
    Boolean(report?.images?.original_url) &&
    Boolean(report?.images?.protected_url) &&
    !String(report.images.protected_url).startsWith('data:image/svg+xml');

  const statusLabel = isDetecting
    ? 'Checking…'
    : detectState?.status === 'protected'
    ? 'Protected'
    : detectState?.status === 'original'
    ? 'Original'
    : null;

  const isProtectedStatus = detectState?.status === 'protected';
  const resolvedResultUrl = editResult?.image
    ? resolveApiAssetUrl(editResult.image, apiUrl)
    : '';
  const isDemoEditedResult =
    Boolean(editResult?.is_mock) ||
    editResult?.edit_mode === 'mock' ||
    editResult?.edit_mode === 'mock-fallback' ||
    editResult?.label === 'Demo result';

  return (
    <div className="flex flex-col gap-5" data-testid="edit-lab-page">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Uploaded Image + Status Label + Prompt Box under it */}
        <section
          className="safesnap-surface-elevated p-5 sm:p-6 lg:col-span-6"
          aria-labelledby="editlab-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: 'var(--color-photo-teal)' }}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Edit Lab</span>
            </span>

            {canPickFromProtect && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => pickFromProtectSession('original')}
                  disabled={isGenerating}
                  className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-text)',
                  }}
                >
                  Pick Original
                </button>
                <button
                  type="button"
                  onClick={() => pickFromProtectSession('protected')}
                  disabled={isGenerating}
                  className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-photo-teal-soft)',
                    borderColor: 'var(--color-photo-teal-border)',
                    color: 'var(--color-photo-teal)',
                  }}
                >
                  Pick Protected
                </button>
              </div>
            )}
          </div>

          <h1
            id="editlab-heading"
            className="mt-2 mb-1 text-2xl font-bold"
            style={{ color: 'var(--color-text)' }}
          >
            Edit an image with a prompt
          </h1>
          <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Upload an image or pick one from the Protect page, enter a prompt, and click Generate.
          </p>

          <form onSubmit={handleGenerate} className="mt-4 flex flex-col gap-4">
            {!previewUrl ? (
              <div
                className="rounded-2xl border-2 border-dashed p-6 text-center"
                style={{
                  backgroundColor: 'var(--color-surface-tint)',
                  borderColor: 'var(--color-border-strong)',
                }}
              >
                <input
                  id={inputId}
                  data-testid="editlab-file-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => handleSelectFile(e.target.files?.[0])}
                  className="sr-only"
                  disabled={isGenerating}
                />
                <label
                  htmlFor={inputId}
                  className="flex cursor-pointer flex-col items-center gap-2"
                >
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--color-photo-teal-soft)',
                      color: 'var(--color-photo-teal)',
                    }}
                  >
                    <Upload size={20} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold">
                    Drop a JPG or PNG image here, or click to upload
                  </span>
                </label>
              </div>
            ) : (
              <div
                className="relative overflow-hidden rounded-2xl border p-3"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: isProtectedStatus
                    ? 'var(--color-risk-border)'
                    : 'var(--color-border)',
                }}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  {statusLabel ? (
                    <span
                      data-testid="editlab-image-label"
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: isProtectedStatus
                          ? 'var(--color-risk-soft)'
                          : 'var(--color-ok-soft)',
                        borderColor: isProtectedStatus
                          ? 'var(--color-risk-border)'
                          : 'var(--color-ok-border)',
                        color: isProtectedStatus
                          ? 'var(--color-risk)'
                          : 'var(--color-ok)',
                      }}
                    >
                      {isProtectedStatus ? (
                        <ShieldAlert size={13} aria-hidden="true" />
                      ) : (
                        <ShieldCheck size={13} aria-hidden="true" />
                      )}
                      <span>{statusLabel}</span>
                    </span>
                  ) : (
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                      {selectedFile?.name}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setDetectState(null);
                      setEditResult(null);
                      setErrorMessage(null);
                      setErrorCode(null);
                    }}
                    disabled={isGenerating}
                    className="tap-target inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border-strong)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <X size={13} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <img
                  src={previewUrl}
                  alt="Uploaded input for Edit Lab"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}

            <div>
              <label
                htmlFor={promptId}
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Edit prompt
              </label>
              <textarea
                id={promptId}
                data-testid="editlab-prompt-input"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
                placeholder="Describe the edit (e.g. change the background to a beach)"
                className="w-full rounded-xl border p-3 text-sm"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setPrompt(item)}
                    className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor:
                        prompt === item ? 'var(--color-photo-teal-soft)' : 'var(--color-surface)',
                      borderColor:
                        prompt === item ? 'var(--color-photo-teal)' : 'var(--color-border)',
                      color: prompt === item ? 'var(--color-photo-teal)' : 'var(--color-text-muted)',
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedFile || isGenerating || isDetecting}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: 'var(--color-photo-teal)' }}
            >
              <Sparkles size={17} aria-hidden="true" />
              <span>{isGenerating ? 'Generating…' : 'Generate'}</span>
            </button>
          </form>
        </section>

        {/* Right: Result Panel */}
        <section
          className="safesnap-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-6"
          aria-labelledby="editlab-result-heading"
        >
          <div>
            <h2
              id="editlab-result-heading"
              className="mt-0 mb-3 text-lg font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              Result
            </h2>

            {errorMessage && (
              <ErrorState
                title={errorCode ? `Edit Lab error (${errorCode})` : 'Edit Lab error'}
                description={errorMessage}
                testId="editlab-error-state"
              />
            )}

            {isGenerating ? (
              <LoadingState
                title="Running Edit Lab…"
                description="Checking protection registry before running image editor."
                testId="editlab-loading-state"
              />
            ) : !editResult && !errorMessage ? (
              <EmptyState
                title="No edit generated yet"
                description="Upload a photo on the left, enter an edit prompt, and click Generate."
                testId="editlab-empty-state"
              />
            ) : editResult?.status === 'protected' ? (
              <div
                role="alert"
                data-testid="editlab-protected-notice"
                className="rounded-2xl border p-5"
                style={{
                  backgroundColor: 'var(--color-risk-soft)',
                  borderColor: 'var(--color-risk-border)',
                  color: 'var(--color-text)',
                }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: 'var(--color-risk)' }}
                  >
                    <ShieldBan size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--color-risk)' }}>
                      {editResult.message ||
                        'Editing restricted. This photo is protected by its owner.'}
                    </div>
                    {editResult.method && (
                      <div className="mt-1.5 font-mono text-xs" style={{ color: 'var(--color-text-muted)' }}>
                        Detected via {editResult.method}
                        {editResult.policy_id ? ` · ${editResult.policy_id}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : editResult?.status === 'edited' && resolvedResultUrl ? (
              <div data-testid="editlab-edited-result" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--color-ok-soft)',
                      borderColor: 'var(--color-ok-border)',
                      color: 'var(--color-ok)',
                    }}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Original · Edited</span>
                  </span>

                  {isDemoEditedResult && (
                    <span
                      data-testid="editlab-demo-result-badge"
                      className="rounded-full border px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--color-warn-soft)',
                        borderColor: 'var(--color-warn-border)',
                        color: 'var(--color-warn)',
                      }}
                    >
                      Demo result
                    </span>
                  )}
                </div>

                <div
                  className="overflow-hidden rounded-2xl border p-2"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <img
                    data-testid="editlab-output-image"
                    src={resolvedResultUrl}
                    alt="Edited result"
                    className="mx-auto max-h-80 w-full rounded-xl object-contain"
                  />
                </div>
              </div>
            ) : null}
          </div>

          <p
            data-testid="editlab-cooperating-note"
            className="mt-4 mb-0 border-t pt-3 text-xs"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            Demo of a cooperating editor. Other tools do not check this.
          </p>
        </section>
      </div>
    </div>
  );
}
